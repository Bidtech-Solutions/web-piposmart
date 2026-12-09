package handlers

import (
	"net/http"
	"net/mail"
	"strings"
	"unicode/utf8"

	"github.com/gin-gonic/gin"

	"github.com/bidtech-solutions/web-piposmart/backend/internal/models"
)

type inquiryRequest struct {
	Source  string `json:"source"`
	Name    string `json:"name"`
	Email   string `json:"email"`
	Message string `json:"message"`
}

func normalizeInquiry(req inquiryRequest) (models.ContactInquiry, string) {
	source := strings.TrimSpace(strings.ToLower(req.Source))
	if source == "" {
		source = models.InquirySourcePartnership
	}
	switch source {
	case models.InquirySourcePartnership, models.InquirySourceContact, models.InquirySourceTrial:
	default:
		return models.ContactInquiry{}, "invalid inquiry source"
	}

	name := strings.TrimSpace(req.Name)
	if utf8.RuneCountInString(name) > 120 {
		return models.ContactInquiry{}, "name must be 120 characters or fewer"
	}

	email := strings.TrimSpace(strings.ToLower(req.Email))
	if email == "" || len(email) > 191 {
		return models.ContactInquiry{}, "valid email is required"
	}
	addr, err := mail.ParseAddress(email)
	if err != nil || addr.Address != email || !strings.Contains(email, ".") {
		return models.ContactInquiry{}, "valid email is required"
	}

	message := strings.TrimSpace(req.Message)
	if utf8.RuneCountInString(message) > 5000 {
		return models.ContactInquiry{}, "message must be 5000 characters or fewer"
	}

	return models.ContactInquiry{
		Source:  source,
		Name:    name,
		Email:   email,
		Message: message,
	}, ""
}

// CreateInquiry — public: POST /api/v1/inquiries
func (h *Handler) CreateInquiry(c *gin.Context) {
	var req inquiryRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		respondError(c, http.StatusBadRequest, "invalid request body")
		return
	}
	inquiry, validationErr := normalizeInquiry(req)
	if validationErr != "" {
		respondError(c, http.StatusBadRequest, validationErr)
		return
	}
	if err := h.DB.Create(&inquiry).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "could not save inquiry")
		return
	}
	c.JSON(http.StatusCreated, inquiry)
}

// AdminListInquiries — auth: GET /api/v1/admin/inquiries?source=partnership&page=1&limit=10
func (h *Handler) AdminListInquiries(c *gin.Context) {
	page, limit := pagination(c)
	q := h.DB.Model(&models.ContactInquiry{})
	if src := strings.TrimSpace(c.Query("source")); src != "" {
		q = q.Where("source = ?", src)
	}

	var total int64
	q.Count(&total)

	var inquiries []models.ContactInquiry
	if err := q.Order("created_at DESC").Offset((page - 1) * limit).Limit(limit).Find(&inquiries).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "database error")
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": inquiries, "page": page, "limit": limit, "total": total})
}

// DeleteInquiry — auth (admin): DELETE /api/v1/admin/inquiries/:id
func (h *Handler) DeleteInquiry(c *gin.Context) {
	if err := h.DB.Delete(&models.ContactInquiry{}, c.Param("id")).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "database error")
		return
	}
	c.Status(http.StatusNoContent)
}
