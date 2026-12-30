package handlers

import (
	"errors"
	"math"
	"net/http"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/bidtech-solutions/web-piposmart/backend/internal/auth"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/middleware"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/models"
)

type loginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

type updateMeRequest struct {
	Name            *string `json:"name"`
	CurrentPassword string  `json:"current_password"`
	NewPassword     string  `json:"new_password"`
}

func (h *Handler) setSessionCookie(c *gin.Context, token string) {
	http.SetCookie(c.Writer, &http.Cookie{
		Name:     middleware.SessionCookieName(h.IsProduction),
		Value:    token,
		Path:     "/",
		MaxAge:   int(h.JWT.TTL().Seconds()),
		HttpOnly: true,
		Secure:   h.IsProduction,
		SameSite: http.SameSiteStrictMode,
	})
}

func (h *Handler) clearSessionCookie(c *gin.Context) {
	http.SetCookie(c.Writer, &http.Cookie{
		Name:     middleware.SessionCookieName(h.IsProduction),
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		HttpOnly: true,
		Secure:   h.IsProduction,
		SameSite: http.SameSiteStrictMode,
	})
}

func (h *Handler) Login(c *gin.Context) {
	var req loginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		respondError(c, http.StatusBadRequest, "email and password are required")
		return
	}

	email := strings.ToLower(strings.TrimSpace(req.Email))
	ip := c.ClientIP()
	pairKey := ip + "|" + email

	if h.IPLimiter != nil {
		if ok, retry := h.IPLimiter.Allow(ip); !ok {
			secs := int(math.Ceil(retry.Seconds()))
			c.Header("Retry-After", strconv.Itoa(secs))
			c.AbortWithStatusJSON(http.StatusTooManyRequests, gin.H{
				"error":       "too many login attempts, please try again later",
				"retry_after": secs,
			})
			return
		}
	}
	if h.LoginLimiter != nil {
		if ok, retry := h.LoginLimiter.Allow(pairKey); !ok {
			secs := int(math.Ceil(retry.Seconds()))
			c.Header("Retry-After", strconv.Itoa(secs))
			c.AbortWithStatusJSON(http.StatusTooManyRequests, gin.H{
				"error":       "too many login attempts, please try again later",
				"retry_after": secs,
			})
			return
		}
	}

	var user models.User
	err := h.DB.Where("email = ?", email).First(&user).Error
	if err != nil {
		// Equalize timing even when the email does not exist.
		auth.CheckPassword(auth.DummyPasswordHash(), req.Password)
		if h.LoginLimiter != nil {
			h.LoginLimiter.RecordFailure(pairKey)
		}
		if h.IPLimiter != nil {
			h.IPLimiter.RecordFailure(ip)
		}
		respondError(c, http.StatusUnauthorized, "invalid email or password")
		return
	}

	if !auth.CheckPassword(user.PasswordHash, req.Password) {
		if h.LoginLimiter != nil {
			h.LoginLimiter.RecordFailure(pairKey)
		}
		if h.IPLimiter != nil {
			h.IPLimiter.RecordFailure(ip)
		}
		respondError(c, http.StatusUnauthorized, "invalid email or password")
		return
	}

	if !user.Active {
		respondError(c, http.StatusForbidden, "hak akses akun Anda telah dicabut")
		return
	}

	if h.LoginLimiter != nil {
		h.LoginLimiter.Reset(pairKey)
	}
	if h.IPLimiter != nil {
		h.IPLimiter.Reset(ip)
	}

	version := user.TokenVersion
	if version == 0 {
		version = 1
	}
	token, err := h.JWT.Generate(user.ID, user.Role, version)
	if err != nil {
		respondError(c, http.StatusInternalServerError, "could not create token")
		return
	}
	user.PopulatePermissions()
	h.setSessionCookie(c, token)
	c.JSON(http.StatusOK, gin.H{
		"expires_in": int(h.JWT.TTL().Seconds()),
		"user":       user,
	})
}

// Logout revokes all active JWTs for the signed-in user by incrementing token_version
// and clears the HttpOnly session cookie.
func (h *Handler) Logout(c *gin.Context) {
	uid := c.GetUint(middleware.CtxUserID)
	if err := h.DB.Model(&models.User{}).Where("id = ?", uid).
		UpdateColumn("token_version", gorm.Expr("token_version + 1")).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "could not revoke session")
		return
	}
	h.clearSessionCookie(c)
	c.Status(http.StatusNoContent)
}

func (h *Handler) Me(c *gin.Context) {
	var user models.User
	if err := h.DB.First(&user, c.GetUint(middleware.CtxUserID)).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			respondError(c, http.StatusNotFound, "user not found")
			return
		}
		respondError(c, http.StatusInternalServerError, "database error")
		return
	}
	user.PopulatePermissions()
	c.JSON(http.StatusOK, user)
}

func normalizeProfileUpdate(req updateMeRequest, currentName string) (name string, wantsPassword bool, errMsg string) {
	name = currentName
	if req.Name != nil {
		var msg string
		name, msg = normalizeUserName(*req.Name)
		if msg != "" {
			return "", false, msg
		}
	}
	newPw := strings.TrimSpace(req.NewPassword)
	if newPw != "" {
		if strings.TrimSpace(req.CurrentPassword) == "" {
			return "", false, "kata sandi saat ini wajib diisi"
		}
		if msg := validateUserPassword(req.NewPassword); msg != "" {
			return "", false, msg
		}
		wantsPassword = true
	}
	return name, wantsPassword, ""
}

// UpdateMe allows any authenticated role (master, admin, media) to update their own name and password.
func (h *Handler) UpdateMe(c *gin.Context) {
	var user models.User
	if err := h.DB.First(&user, c.GetUint(middleware.CtxUserID)).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			respondError(c, http.StatusNotFound, "user not found")
			return
		}
		respondError(c, http.StatusInternalServerError, "database error")
		return
	}

	var req updateMeRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		respondError(c, http.StatusBadRequest, err.Error())
		return
	}

	nextName, wantsPassword, msg := normalizeProfileUpdate(req, user.Name)
	if msg != "" {
		respondError(c, http.StatusBadRequest, msg)
		return
	}
	user.Name = nextName

	var nextToken string
	if wantsPassword {
		if !auth.CheckPassword(user.PasswordHash, req.CurrentPassword) {
			respondError(c, http.StatusBadRequest, "kata sandi saat ini tidak sesuai")
			return
		}
		hash, err := auth.HashPassword(req.NewPassword)
		if err != nil {
			respondError(c, http.StatusInternalServerError, "gagal memproses kata sandi")
			return
		}
		user.PasswordHash = hash
		if user.TokenVersion == 0 {
			user.TokenVersion = 1
		}
		user.TokenVersion++
		tok, err := h.JWT.Generate(user.ID, user.Role, user.TokenVersion)
		if err != nil {
			respondError(c, http.StatusInternalServerError, "gagal memperbarui sesi")
			return
		}
		nextToken = tok
	}

	if err := h.DB.Save(&user).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "gagal menyimpan profil")
		return
	}
	user.PopulatePermissions()

	resp := gin.H{"user": user}
	if nextToken != "" {
		h.setSessionCookie(c, nextToken)
		resp["expires_in"] = int(h.JWT.TTL().Seconds())
	}
	c.JSON(http.StatusOK, resp)
}
