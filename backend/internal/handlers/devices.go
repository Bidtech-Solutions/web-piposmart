package handlers

import (
	"errors"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/bidtech-solutions/web-piposmart/backend/internal/models"
)

type deviceRequest struct {
	Name        string `json:"name" binding:"required"`
	Category    string `json:"category"`
	Price       int64  `json:"price"`
	Description string `json:"description"`
	ImageURL    string `json:"image_url"`
	SortOrder   int    `json:"sort_order"`
	Active      *bool  `json:"active"`
}

func normalizeDevice(req deviceRequest) (models.Device, error) {
	name := strings.TrimSpace(req.Name)
	if name == "" {
		return models.Device{}, errors.New("nama perangkat wajib diisi")
	}
	if len(name) > 160 {
		return models.Device{}, errors.New("nama perangkat maksimal 160 karakter")
	}
	if req.Price < 0 {
		return models.Device{}, errors.New("harga perangkat tidak boleh negatif")
	}
	category := strings.TrimSpace(req.Category)
	if len(category) > 80 {
		return models.Device{}, errors.New("kategori perangkat maksimal 80 karakter")
	}
	imageURL := strings.TrimSpace(req.ImageURL)
	if imageURL != "" && !isSafeURL(imageURL, false) {
		return models.Device{}, errors.New("URL gambar perangkat tidak valid")
	}
	active := true
	if req.Active != nil {
		active = *req.Active
	}
	return models.Device{
		Name:        name,
		Category:    category,
		Price:       req.Price,
		Description: strings.TrimSpace(req.Description),
		ImageURL:    imageURL,
		SortOrder:   req.SortOrder,
		Active:      active,
	}, nil
}

// ListPublicDevices — public: GET /api/v1/devices
func (h *Handler) ListPublicDevices(c *gin.Context) {
	var devices []models.Device
	if err := h.DB.Where("active = ?", true).Order("sort_order ASC, id ASC").Find(&devices).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "database error")
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": devices, "total": len(devices)})
}

// AdminListDevices — auth: GET /api/v1/admin/devices?q=&active=
func (h *Handler) AdminListDevices(c *gin.Context) {
	q := h.DB.Model(&models.Device{})
	if search := strings.TrimSpace(c.Query("q")); search != "" {
		like := "%" + strings.ToLower(search) + "%"
		q = q.Where("LOWER(name) LIKE ? OR LOWER(category) LIKE ?", like, like)
	}
	switch strings.ToLower(strings.TrimSpace(c.Query("active"))) {
	case "true":
		q = q.Where("active = ?", true)
	case "false":
		q = q.Where("active = ?", false)
	}

	var devices []models.Device
	if err := q.Order("sort_order ASC, id ASC").Find(&devices).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "database error")
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": devices, "total": len(devices)})
}

// CreateDevice — auth: POST /api/v1/admin/devices
func (h *Handler) CreateDevice(c *gin.Context) {
	var req deviceRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		respondError(c, http.StatusBadRequest, err.Error())
		return
	}
	dev, err := normalizeDevice(req)
	if err != nil {
		respondError(c, http.StatusBadRequest, err.Error())
		return
	}
	if err := h.DB.Create(&dev).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "database error")
		return
	}
	c.JSON(http.StatusCreated, dev)
}

// UpdateDevice — auth: PUT /api/v1/admin/devices/:id
func (h *Handler) UpdateDevice(c *gin.Context) {
	var existing models.Device
	if err := h.DB.First(&existing, c.Param("id")).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			respondError(c, http.StatusNotFound, "device not found")
			return
		}
		respondError(c, http.StatusInternalServerError, "database error")
		return
	}
	var req deviceRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		respondError(c, http.StatusBadRequest, err.Error())
		return
	}
	next, err := normalizeDevice(req)
	if err != nil {
		respondError(c, http.StatusBadRequest, err.Error())
		return
	}
	existing.Name = next.Name
	existing.Category = next.Category
	existing.Price = next.Price
	existing.Description = next.Description
	existing.ImageURL = next.ImageURL
	existing.SortOrder = next.SortOrder
	existing.Active = next.Active
	if err := h.DB.Save(&existing).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "database error")
		return
	}
	c.JSON(http.StatusOK, existing)
}

// DeleteDevice — auth: DELETE /api/v1/admin/devices/:id
func (h *Handler) DeleteDevice(c *gin.Context) {
	if err := h.DB.Delete(&models.Device{}, c.Param("id")).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "database error")
		return
	}
	c.Status(http.StatusNoContent)
}
