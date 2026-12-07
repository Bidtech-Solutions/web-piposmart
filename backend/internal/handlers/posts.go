package handlers

import (
	"errors"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/bidtech-solutions/web-piposmart/backend/internal/middleware"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/models"
)

type postRequest struct {
	Slug     string `json:"slug" binding:"required"`
	Locale   string `json:"locale" binding:"omitempty,oneof=id en"`
	Title    string `json:"title" binding:"required"`
	Excerpt  string `json:"excerpt"`
	Content  string `json:"content"`
	CoverURL string `json:"cover_url"`
	Status   string `json:"status" binding:"omitempty,oneof=draft published"`
}

func pagination(c *gin.Context) (page, limit int) {
	page, _ = strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ = strconv.Atoi(c.DefaultQuery("limit", "10"))
	if page < 1 {
		page = 1
	}
	if limit < 1 || limit > 100 {
		limit = 10
	}
	return
}

// ListPublishedPosts — public: GET /api/v1/posts?locale=id&page=1&limit=10
func (h *Handler) ListPublishedPosts(c *gin.Context) {
	page, limit := pagination(c)
	q := h.DB.Model(&models.Post{}).
		Where("status = ? AND locale = ?", models.PostStatusPublished, c.DefaultQuery("locale", "id"))

	var total int64
	q.Count(&total)

	var posts []models.Post
	if err := q.Order("published_at DESC").Offset((page - 1) * limit).Limit(limit).Find(&posts).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "database error")
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": posts, "page": page, "limit": limit, "total": total})
}

// GetPublishedPost — public: GET /api/v1/posts/:slug?locale=id
func (h *Handler) GetPublishedPost(c *gin.Context) {
	var post models.Post
	err := h.DB.Preload("Author").
		Where("slug = ? AND locale = ? AND status = ?", c.Param("slug"), c.DefaultQuery("locale", "id"), models.PostStatusPublished).
		First(&post).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		respondError(c, http.StatusNotFound, "post not found")
		return
	} else if err != nil {
		respondError(c, http.StatusInternalServerError, "database error")
		return
	}
	c.JSON(http.StatusOK, post)
}

// AdminListPosts — auth: GET /api/v1/admin/posts (all statuses)
func (h *Handler) AdminListPosts(c *gin.Context) {
	page, limit := pagination(c)
	var total int64
	h.DB.Model(&models.Post{}).Count(&total)

	var posts []models.Post
	if err := h.DB.Order("updated_at DESC").Offset((page - 1) * limit).Limit(limit).Find(&posts).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "database error")
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": posts, "page": page, "limit": limit, "total": total})
}

func applyPost(p *models.Post, req postRequest) {
	p.Slug, p.Title, p.Excerpt, p.Content, p.CoverURL = req.Slug, req.Title, req.Excerpt, req.Content, req.CoverURL
	if req.Locale != "" {
		p.Locale = req.Locale
	}
	if req.Status != "" {
		p.Status = req.Status
	}
	if p.Status == models.PostStatusPublished && p.PublishedAt == nil {
		now := time.Now()
		p.PublishedAt = &now
	}
}

func (h *Handler) CreatePost(c *gin.Context) {
	var req postRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		respondError(c, http.StatusBadRequest, err.Error())
		return
	}
	post := models.Post{Locale: "id", Status: models.PostStatusDraft, AuthorID: c.GetUint(middleware.CtxUserID)}
	applyPost(&post, req)
	if err := h.DB.Create(&post).Error; err != nil {
		respondError(c, http.StatusConflict, "could not create post (slug may already exist)")
		return
	}
	c.JSON(http.StatusCreated, post)
}

func (h *Handler) UpdatePost(c *gin.Context) {
	var post models.Post
	if err := h.DB.First(&post, c.Param("id")).Error; err != nil {
		respondError(c, http.StatusNotFound, "post not found")
		return
	}
	var req postRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		respondError(c, http.StatusBadRequest, err.Error())
		return
	}
	applyPost(&post, req)
	if err := h.DB.Save(&post).Error; err != nil {
		respondError(c, http.StatusConflict, "could not update post")
		return
	}
	c.JSON(http.StatusOK, post)
}

func (h *Handler) DeletePost(c *gin.Context) {
	if err := h.DB.Delete(&models.Post{}, c.Param("id")).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "database error")
		return
	}
	c.Status(http.StatusNoContent)
}
