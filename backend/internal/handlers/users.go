package handlers

import (
	"errors"
	"net/http"
	"net/mail"
	"strings"
	"unicode/utf8"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/bidtech-solutions/web-piposmart/backend/internal/auth"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/middleware"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/models"
)

type createUserRequest struct {
	Name        string    `json:"name" binding:"required"`
	Email       string    `json:"email" binding:"required"`
	Password    string    `json:"password" binding:"required"`
	Role        string    `json:"role" binding:"required"`
	Active      *bool     `json:"active"`
	Permissions *[]string `json:"permissions"`
}

type updateUserRequest struct {
	Name           *string   `json:"name"`
	Email          *string   `json:"email"`
	Password       *string   `json:"password"`
	Role           *string   `json:"role"`
	Active         *bool     `json:"active"`
	Permissions    *[]string `json:"permissions"`
	RevokeSessions bool      `json:"revoke_sessions"`
}

func normalizeUserName(raw string) (string, string) {
	name := strings.TrimSpace(raw)
	if name == "" || utf8.RuneCountInString(name) > 120 {
		return "", "nama wajib diisi (maksimal 120 karakter)"
	}
	return name, ""
}

func normalizeUserEmail(raw string) (string, string) {
	email := strings.ToLower(strings.TrimSpace(raw))
	if email == "" || len(email) > 191 {
		return "", "email tidak valid"
	}
	addr, err := mail.ParseAddress(email)
	if err != nil || addr.Address != email || !strings.Contains(email, ".") {
		return "", "email tidak valid"
	}
	return email, ""
}

func validateUserRole(raw string) (string, string) {
	role := strings.ToLower(strings.TrimSpace(raw))
	if !models.AssignableRole(role) {
		return "", "role harus master, admin, atau media"
	}
	return role, ""
}

func validateUserPassword(pw string) string {
	if utf8.RuneCountInString(pw) < 8 {
		return "kata sandi minimal 8 karakter"
	}
	return ""
}

func resolveEncodedPermissions(role string, requested *[]string) string {
	if role == models.RoleMaster {
		return models.EncodePermissions(models.AllPermissions)
	}
	if requested == nil {
		return models.EncodePermissions(models.DefaultPermissions(role))
	}
	return models.EncodePermissions(*requested)
}

func (h *Handler) countOtherActiveMasters(excludeID uint) (int64, error) {
	var count int64
	err := h.DB.Model(&models.User{}).
		Where("role = ? AND active = ? AND id <> ?", models.RoleMaster, true, excludeID).
		Count(&count).Error
	return count, err
}

// AdminListUsers — master: GET /api/v1/admin/users
func (h *Handler) AdminListUsers(c *gin.Context) {
	var users []models.User
	if err := h.DB.Order("CASE role WHEN 'master' THEN 0 WHEN 'admin' THEN 1 ELSE 2 END, id ASC").Find(&users).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "database error")
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": users, "total": len(users)})
}

// AdminCreateUser — master: POST /api/v1/admin/users
func (h *Handler) AdminCreateUser(c *gin.Context) {
	var req createUserRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		respondError(c, http.StatusBadRequest, err.Error())
		return
	}

	name, msg := normalizeUserName(req.Name)
	if msg != "" {
		respondError(c, http.StatusBadRequest, msg)
		return
	}
	email, msg := normalizeUserEmail(req.Email)
	if msg != "" {
		respondError(c, http.StatusBadRequest, msg)
		return
	}
	if msg := validateUserPassword(req.Password); msg != "" {
		respondError(c, http.StatusBadRequest, msg)
		return
	}
	role, msg := validateUserRole(req.Role)
	if msg != "" {
		respondError(c, http.StatusBadRequest, msg)
		return
	}

	var count int64
	if err := h.DB.Model(&models.User{}).Where("email = ?", email).Count(&count).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "database error")
		return
	}
	if count > 0 {
		respondError(c, http.StatusConflict, "email sudah terdaftar")
		return
	}

	hash, err := auth.HashPassword(req.Password)
	if err != nil {
		respondError(c, http.StatusInternalServerError, "gagal memproses kata sandi")
		return
	}

	active := true
	if req.Active != nil {
		active = *req.Active
	}

	user := models.User{
		Name:         name,
		Email:        email,
		PasswordHash: hash,
		Role:         role,
		Active:       active,
		Permissions:  resolveEncodedPermissions(role, req.Permissions),
		TokenVersion: 1,
	}
	if err := h.DB.Create(&user).Error; err != nil {
		respondError(c, http.StatusConflict, "gagal membuat akun")
		return
	}
	user.PopulatePermissions()
	c.JSON(http.StatusCreated, user)
}

// AdminUpdateUser — master: PUT /api/v1/admin/users/:id
func (h *Handler) AdminUpdateUser(c *gin.Context) {
	var user models.User
	if err := h.DB.First(&user, c.Param("id")).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			respondError(c, http.StatusNotFound, "akun tidak ditemukan")
			return
		}
		respondError(c, http.StatusInternalServerError, "database error")
		return
	}

	var req updateUserRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		respondError(c, http.StatusBadRequest, err.Error())
		return
	}

	actorID := c.GetUint(middleware.CtxUserID)
	wasActiveMaster := user.Role == models.RoleMaster && user.Active
	securityChanged := req.RevokeSessions

	if req.Name != nil {
		name, msg := normalizeUserName(*req.Name)
		if msg != "" {
			respondError(c, http.StatusBadRequest, msg)
			return
		}
		user.Name = name
	}

	if req.Email != nil {
		email, msg := normalizeUserEmail(*req.Email)
		if msg != "" {
			respondError(c, http.StatusBadRequest, msg)
			return
		}
		if email != user.Email {
			var count int64
			if err := h.DB.Model(&models.User{}).Where("email = ? AND id <> ?", email, user.ID).Count(&count).Error; err != nil {
				respondError(c, http.StatusInternalServerError, "database error")
				return
			}
			if count > 0 {
				respondError(c, http.StatusConflict, "email sudah digunakan akun lain")
				return
			}
			user.Email = email
		}
	}

	nextRole := user.Role
	if req.Role != nil {
		role, msg := validateUserRole(*req.Role)
		if msg != "" {
			respondError(c, http.StatusBadRequest, msg)
			return
		}
		if user.ID == actorID && role != models.RoleMaster {
			respondError(c, http.StatusBadRequest, "tidak dapat menurunkan role akun Master Anda sendiri")
			return
		}
		if role != user.Role {
			securityChanged = true
			nextRole = role
			user.Role = role
			// Re-seed default permissions on role change when caller did not send explicit permissions.
			if req.Permissions == nil {
				user.Permissions = models.EncodePermissions(models.DefaultPermissions(role))
			}
		}
	}

	nextActive := user.Active
	if req.Active != nil {
		if user.ID == actorID && !*req.Active {
			respondError(c, http.StatusBadRequest, "tidak dapat mencabut akses akun Anda sendiri")
			return
		}
		if *req.Active != user.Active {
			securityChanged = true
			nextActive = *req.Active
			user.Active = *req.Active
		}
	}

	if wasActiveMaster && (nextRole != models.RoleMaster || !nextActive) {
		others, err := h.countOtherActiveMasters(user.ID)
		if err != nil {
			respondError(c, http.StatusInternalServerError, "database error")
			return
		}
		if others == 0 {
			respondError(c, http.StatusBadRequest, "minimal harus ada 1 akun Master yang aktif")
			return
		}
	}

	if req.Permissions != nil {
		encoded := resolveEncodedPermissions(nextRole, req.Permissions)
		if encoded != user.Permissions {
			securityChanged = true
			user.Permissions = encoded
		}
	} else if nextRole == models.RoleMaster {
		user.Permissions = models.EncodePermissions(models.AllPermissions)
	}

	if req.Password != nil && strings.TrimSpace(*req.Password) != "" {
		if msg := validateUserPassword(*req.Password); msg != "" {
			respondError(c, http.StatusBadRequest, msg)
			return
		}
		hash, err := auth.HashPassword(*req.Password)
		if err != nil {
			respondError(c, http.StatusInternalServerError, "gagal memproses kata sandi")
			return
		}
		user.PasswordHash = hash
		securityChanged = true
	}

	if securityChanged {
		if user.TokenVersion == 0 {
			user.TokenVersion = 1
		}
		user.TokenVersion++
	}

	if err := h.DB.Save(&user).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "gagal memperbarui akun")
		return
	}
	user.PopulatePermissions()
	c.JSON(http.StatusOK, user)
}

// AdminDeleteUser — master: DELETE /api/v1/admin/users/:id
func (h *Handler) AdminDeleteUser(c *gin.Context) {
	var user models.User
	if err := h.DB.First(&user, c.Param("id")).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			respondError(c, http.StatusNotFound, "akun tidak ditemukan")
			return
		}
		respondError(c, http.StatusInternalServerError, "database error")
		return
	}

	if user.ID == c.GetUint(middleware.CtxUserID) {
		respondError(c, http.StatusBadRequest, "tidak dapat menghapus akun Anda sendiri")
		return
	}

	if user.Role == models.RoleMaster && user.Active {
		others, err := h.countOtherActiveMasters(user.ID)
		if err != nil {
			respondError(c, http.StatusInternalServerError, "database error")
			return
		}
		if others == 0 {
			respondError(c, http.StatusBadRequest, "minimal harus ada 1 akun Master yang aktif")
			return
		}
	}

	if err := h.DB.Delete(&user).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "gagal menghapus akun")
		return
	}
	c.Status(http.StatusNoContent)
}
