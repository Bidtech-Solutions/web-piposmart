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
	c.JSON(http.StatusOK, gin.H{
		"token":      token,
		"expires_in": int(h.JWT.TTL().Seconds()),
		"user":       user,
	})
}

// Logout revokes all active JWTs for the signed-in user by incrementing token_version.
func (h *Handler) Logout(c *gin.Context) {
	uid := c.GetUint(middleware.CtxUserID)
	if err := h.DB.Model(&models.User{}).Where("id = ?", uid).
		UpdateColumn("token_version", gorm.Expr("token_version + 1")).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "could not revoke session")
		return
	}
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
	c.JSON(http.StatusOK, user)
}
