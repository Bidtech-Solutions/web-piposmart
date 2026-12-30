package handlers

import (
	"errors"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/bidtech-solutions/web-piposmart/backend/internal/middleware"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/models"
)

type postRequest struct {
	Slug          string     `json:"slug" binding:"required"`
	Locale        string     `json:"locale" binding:"omitempty,oneof=id en"`
	Title         string     `json:"title" binding:"required"`
	Type          string     `json:"type" binding:"omitempty,oneof=article promo"`
	Category      string     `json:"category" binding:"max=80"`
	Excerpt       string     `json:"excerpt"`
	Content       string     `json:"content"`
	CoverURL      string     `json:"cover_url"`
	Status        string     `json:"status" binding:"omitempty,oneof=draft published"`
	FeaturedPromo *bool      `json:"featured_promo"`
	PromoOrder    *int       `json:"promo_order"`
	PublishedAt   *time.Time `json:"published_at"`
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

// postType membaca ?type=article|promo; nilai lain diabaikan.
func postType(c *gin.Context) string {
	switch kind := c.Query("type"); kind {
	case models.PostTypeArticle, models.PostTypePromo:
		return kind
	}
	return ""
}

// ListPublishedPosts — public: GET /api/v1/posts?locale=id&page=1&limit=10&featured_promo=true
func (h *Handler) ListPublishedPosts(c *gin.Context) {
	page, limit := pagination(c)
	q := h.DB.Model(&models.Post{}).
		Where("status = ? AND locale = ?", models.PostStatusPublished, c.DefaultQuery("locale", "id"))

	orderBy := "published_at DESC"
	if kind := postType(c); kind != "" {
		q = q.Where("type = ?", kind)
	}
	if strings.EqualFold(c.Query("featured_promo"), "true") {
		q = q.Where("featured_promo = ?", true)
		orderBy = "promo_order ASC, published_at DESC"
	}

	var total int64
	q.Count(&total)

	var posts []models.Post
	if err := q.Order(orderBy).Offset((page - 1) * limit).Limit(limit).Find(&posts).Error; err != nil {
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

// TrackPostView — public: POST /api/v1/posts/:slug/view?locale=id
func (h *Handler) TrackPostView(c *gin.Context) {
	slug := strings.TrimSpace(c.Param("slug"))
	locale := c.DefaultQuery("locale", "id")
	if slug == "" {
		c.Status(http.StatusNoContent)
		return
	}
	_ = h.DB.Model(&models.Post{}).
		Where("slug = ? AND locale = ? AND status = ?", slug, locale, models.PostStatusPublished).
		UpdateColumn("views", gorm.Expr("views + 1")).Error
	c.Status(http.StatusNoContent)
}

func permForPostType(postKind string) string {
	if postKind == models.PostTypePromo {
		return models.PermPromo
	}
	return models.PermArtikel
}

// AdminListPosts — auth: GET /api/v1/admin/posts?q=&status=&locale=&category=&page=1&limit=10
func (h *Handler) AdminListPosts(c *gin.Context) {
	page, limit := pagination(c)
	q := h.DB.Model(&models.Post{})

	canArticle := middleware.HasPermission(c, models.PermArtikel)
	canPromo := middleware.HasPermission(c, models.PermPromo)

	if kind := postType(c); kind != "" {
		if !middleware.HasPermission(c, permForPostType(kind)) {
			respondError(c, http.StatusForbidden, "forbidden")
			return
		}
		q = q.Where("type = ?", kind)
	} else {
		if !canArticle && !canPromo {
			respondError(c, http.StatusForbidden, "forbidden")
			return
		}
		if canArticle && !canPromo {
			q = q.Where("type = ?", models.PostTypeArticle)
		} else if !canArticle && canPromo {
			q = q.Where("type = ?", models.PostTypePromo)
		}
	}
	if status := strings.TrimSpace(c.Query("status")); status != "" {
		q = q.Where("status = ?", status)
	}
	if locale := strings.TrimSpace(c.Query("locale")); locale != "" {
		q = q.Where("locale = ?", locale)
	}
	if category := strings.TrimSpace(c.Query("category")); category != "" {
		q = q.Where("category = ?", category)
	}
	if strings.EqualFold(c.Query("featured_promo"), "true") {
		q = q.Where("featured_promo = ?", true)
	}
	if search := strings.TrimSpace(c.Query("q")); search != "" {
		like := "%" + strings.ToLower(search) + "%"
		q = q.Where("LOWER(title) LIKE ? OR LOWER(slug) LIKE ?", like, like)
	}

	var total int64
	q.Count(&total)

	var posts []models.Post
	if err := q.Order("updated_at DESC").Offset((page - 1) * limit).Limit(limit).Find(&posts).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "database error")
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": posts, "page": page, "limit": limit, "total": total})
}

// AdminGetPost — auth: GET /api/v1/admin/posts/:id
func (h *Handler) AdminGetPost(c *gin.Context) {
	var post models.Post
	err := h.DB.Preload("Author").First(&post, c.Param("id")).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		respondError(c, http.StatusNotFound, "post not found")
		return
	} else if err != nil {
		respondError(c, http.StatusInternalServerError, "database error")
		return
	}
	if !middleware.HasPermission(c, permForPostType(post.Type)) {
		respondError(c, http.StatusForbidden, "forbidden")
		return
	}
	c.JSON(http.StatusOK, post)
}

func applyPost(p *models.Post, req postRequest) {
	p.Slug = strings.TrimSpace(req.Slug)
	p.Title = strings.TrimSpace(req.Title)
	p.Category = strings.TrimSpace(req.Category)
	p.Excerpt = strings.TrimSpace(req.Excerpt)
	p.Content = sanitizeArticleHTML(req.Content)
	p.CoverURL = strings.TrimSpace(req.CoverURL)
	if req.Type != "" {
		p.Type = req.Type
	}
	if req.Locale != "" {
		p.Locale = req.Locale
	}
	if req.Status != "" {
		p.Status = req.Status
	}
	if req.FeaturedPromo != nil {
		p.FeaturedPromo = *req.FeaturedPromo
	}
	if req.PromoOrder != nil {
		p.PromoOrder = *req.PromoOrder
	}
	if req.PublishedAt != nil {
		t := *req.PublishedAt
		p.PublishedAt = &t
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
	post := models.Post{Type: models.PostTypeArticle, Locale: "id", Status: models.PostStatusDraft, AuthorID: c.GetUint(middleware.CtxUserID)}
	applyPost(&post, req)
	if !middleware.HasPermission(c, permForPostType(post.Type)) {
		respondError(c, http.StatusForbidden, "forbidden")
		return
	}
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
	if !middleware.HasPermission(c, permForPostType(post.Type)) {
		respondError(c, http.StatusForbidden, "forbidden")
		return
	}
	var req postRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		respondError(c, http.StatusBadRequest, err.Error())
		return
	}
	applyPost(&post, req)
	if !middleware.HasPermission(c, permForPostType(post.Type)) {
		respondError(c, http.StatusForbidden, "forbidden")
		return
	}
	if err := h.DB.Save(&post).Error; err != nil {
		respondError(c, http.StatusConflict, "could not update post")
		return
	}
	c.JSON(http.StatusOK, post)
}

func (h *Handler) DeletePost(c *gin.Context) {
	var post models.Post
	if err := h.DB.First(&post, c.Param("id")).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			respondError(c, http.StatusNotFound, "post not found")
			return
		}
		respondError(c, http.StatusInternalServerError, "database error")
		return
	}
	if !middleware.HasPermission(c, permForPostType(post.Type)) {
		respondError(c, http.StatusForbidden, "forbidden")
		return
	}
	if err := h.DB.Delete(&post).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "database error")
		return
	}
	c.Status(http.StatusNoContent)
}
