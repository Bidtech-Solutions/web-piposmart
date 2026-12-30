package handlers

import (
	"context"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/bidtech-solutions/web-piposmart/backend/internal/auth"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/models"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/storage"
)

// Handler bundles shared dependencies for all HTTP handlers.
type Handler struct {
	DB             *gorm.DB
	JWT            *auth.JWTManager
	Storage        *storage.Storage
	IsProduction   bool
	LoginLimiter   *auth.LoginLimiter
	IPLimiter      *auth.LoginLimiter
	CommentLimiter *auth.LoginLimiter
}

func New(db *gorm.DB, jwtm *auth.JWTManager, st *storage.Storage, isProduction bool) *Handler {
	return &Handler{
		DB:             db,
		JWT:            jwtm,
		Storage:        st,
		IsProduction:   isProduction,
		LoginLimiter:   auth.NewLoginLimiter(5, 15*time.Minute),
		IPLimiter:      auth.NewLoginLimiter(20, 15*time.Minute),
		CommentLimiter: auth.NewLoginLimiter(6, 10*time.Minute),
	}
}

// Health is used by Docker healthcheck and uptime monitors.
func (h *Handler) Health(c *gin.Context) {
	ctx, cancel := context.WithTimeout(c.Request.Context(), 2*time.Second)
	defer cancel()

	status := gin.H{"status": "ok", "database": "ok", "storage": "ok"}
	code := http.StatusOK

	if sqlDB, err := h.DB.DB(); err != nil || sqlDB.PingContext(ctx) != nil {
		status["database"], status["status"], code = "down", "degraded", http.StatusServiceUnavailable
	}
	if err := h.Storage.Ping(ctx); err != nil {
		// Storage issues should not mark the container unhealthy; report only.
		status["storage"] = "down"
	}
	c.JSON(code, status)
}

type categoryStat struct {
	Category string `json:"category"`
	Count    int64  `json:"count"`
}

// AdminStats — auth: GET /api/v1/admin/stats
func (h *Handler) AdminStats(c *gin.Context) {
	var publishedPosts, draftPosts, mediaCount, inquiryCount, commentsCount, hiddenComments, pendingComments, devicesCount, featuredPromos int64
	h.DB.Model(&models.Post{}).Where("status = ?", models.PostStatusPublished).Count(&publishedPosts)
	h.DB.Model(&models.Post{}).Where("status = ?", models.PostStatusDraft).Count(&draftPosts)
	h.DB.Model(&models.Post{}).Where("status = ? AND featured_promo = ?", models.PostStatusPublished, true).Count(&featuredPromos)
	h.DB.Model(&models.Media{}).Count(&mediaCount)
	h.DB.Model(&models.ContactInquiry{}).Count(&inquiryCount)
	h.DB.Model(&models.Comment{}).Where("status = ?", models.CommentStatusApproved).Count(&commentsCount)
	h.DB.Model(&models.Comment{}).Where("status IN ?", []string{models.CommentStatusHidden, models.CommentStatusPending}).Count(&hiddenComments)
	h.DB.Model(&models.Comment{}).Where("status = ?", models.CommentStatusPending).Count(&pendingComments)
	h.DB.Model(&models.Device{}).Count(&devicesCount)

	var categories []categoryStat
	h.DB.Model(&models.Post{}).
		Select("COALESCE(NULLIF(category, ''), 'Lainnya') AS category, COUNT(*) AS count").
		Group("COALESCE(NULLIF(category, ''), 'Lainnya')").
		Order("count DESC").
		Scan(&categories)

	c.JSON(http.StatusOK, gin.H{
		"published_posts":  publishedPosts,
		"draft_posts":      draftPosts,
		"featured_promos":  featuredPromos,
		"media_count":      mediaCount,
		"inquiry_count":    inquiryCount,
		"comments_count":   commentsCount,
		"hidden_comments":  hiddenComments,
		"pending_comments": pendingComments,
		"devices_count":    devicesCount,
		"category_counts":  categories,
	})
}

func respondError(c *gin.Context, code int, msg string) {
	c.AbortWithStatusJSON(code, gin.H{"error": msg})
}
