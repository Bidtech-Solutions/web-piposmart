package handlers

// Konten beranda yang dikelola dari dashboard: mitra partner, paket langganan, dan pelanggan.

import (
	"errors"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/bidtech-solutions/web-piposmart/backend/internal/middleware"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/models"
)

func required(value, label string, max int) (string, error) {
	v := strings.TrimSpace(value)
	if v == "" {
		return "", errors.New(label + " wajib diisi")
	}
	if len([]rune(v)) > max {
		return "", errors.New(label + " terlalu panjang")
	}
	return v, nil
}

func imageURL(value, label string) (string, error) {
	v := strings.TrimSpace(value)
	if v == "" {
		return "", errors.New(label + " wajib diisi")
	}
	if !isSafeURL(v, false) {
		return "", errors.New("URL " + label + " tidak valid")
	}
	return v, nil
}

func normalizePartner(p *models.Partner) (err error) {
	if p.Name, err = required(p.Name, "nama mitra", 160); err != nil {
		return err
	}
	p.LogoURL, err = imageURL(p.LogoURL, "logo")
	return err
}

func normalizePlan(p *models.Plan) (err error) {
	if p.Name, err = required(p.Name, "nama paket", 80); err != nil {
		return err
	}
	if p.Price, err = required(p.Price, "harga", 40); err != nil {
		return err
	}
	p.WaURL = strings.TrimSpace(p.WaURL)
	if p.WaURL != "" && !isSafeURL(p.WaURL, false) {
		return errors.New("tautan WhatsApp tidak valid")
	}
	return nil
}

func normalizeCustomer(c *models.Customer) (err error) {
	if c.Name, err = required(c.Name, "nama laundry", 160); err != nil {
		return err
	}
	c.City = strings.TrimSpace(c.City)
	c.Story = strings.TrimSpace(c.Story)
	if c.PhotoURL, err = imageURL(c.PhotoURL, "foto"); err != nil {
		return err
	}
	if c.Active && !c.Consent {
		return errors.New("foto hanya boleh ditampilkan bila pelanggan sudah memberi izin")
	}
	return nil
}

func listContent[T any](h *Handler, activeOnly bool) gin.HandlerFunc {
	return func(c *gin.Context) {
		rows := []T{}
		q := h.DB.Order("sort_order ASC, id ASC")
		if activeOnly {
			q = q.Where("active = ?", true)
		}
		if err := q.Find(&rows).Error; err != nil {
			respondError(c, http.StatusInternalServerError, "database error")
			return
		}
		c.JSON(http.StatusOK, gin.H{"data": rows, "total": len(rows)})
	}
}

// saveContent membuat (id kosong) atau mengganti seluruh isi satu baris.
func saveContent[T any](h *Handler, normalize func(*T) error, base func(*T) *models.Base) gin.HandlerFunc {
	return func(c *gin.Context) {
		var next T
		if err := c.ShouldBindJSON(&next); err != nil {
			respondError(c, http.StatusBadRequest, err.Error())
			return
		}
		*base(&next) = models.Base{}
		if err := normalize(&next); err != nil {
			respondError(c, http.StatusBadRequest, err.Error())
			return
		}
		status := http.StatusCreated
		if id := c.Param("id"); id != "" {
			var existing T
			if err := h.DB.First(&existing, "id = ?", id).Error; err != nil {
				if errors.Is(err, gorm.ErrRecordNotFound) {
					respondError(c, http.StatusNotFound, "data tidak ditemukan")
					return
				}
				respondError(c, http.StatusInternalServerError, "database error")
				return
			}
			*base(&next) = *base(&existing)
			status = http.StatusOK
		}
		if err := h.DB.Save(&next).Error; err != nil {
			respondError(c, http.StatusInternalServerError, "database error")
			return
		}
		c.JSON(status, next)
	}
}

func deleteContent[T any](h *Handler) gin.HandlerFunc {
	return func(c *gin.Context) {
		var row T
		if err := h.DB.Delete(&row, "id = ?", c.Param("id")).Error; err != nil {
			respondError(c, http.StatusInternalServerError, "database error")
			return
		}
		c.Status(http.StatusNoContent)
	}
}

// RegisterContent memasang route publik dan admin untuk mitra, paket, dan pelanggan.
func (h *Handler) RegisterContent(public, admin *gin.RouterGroup) {
	register(h, public, admin, "partners", models.PermMitra, normalizePartner, func(p *models.Partner) *models.Base { return &p.Base })
	register(h, public, admin, "plans", models.PermPaket, normalizePlan, func(p *models.Plan) *models.Base { return &p.Base })
	register(h, public, admin, "customers", models.PermPelanggan, normalizeCustomer, func(p *models.Customer) *models.Base { return &p.Base })
}

func register[T any](h *Handler, public, admin *gin.RouterGroup, path, perm string, normalize func(*T) error, base func(*T) *models.Base) {
	public.GET("/"+path, listContent[T](h, true))
	guarded := admin.Group("", middleware.RequireAnyPermission(perm))
	guarded.GET("/"+path, listContent[T](h, false))
	guarded.POST("/"+path, saveContent(h, normalize, base))
	guarded.PUT("/"+path+"/:id", saveContent(h, normalize, base))
	guarded.DELETE("/"+path+"/:id", deleteContent[T](h))
}
