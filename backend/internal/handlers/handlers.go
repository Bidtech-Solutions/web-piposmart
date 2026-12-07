package handlers

import (
	"context"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/bidtech-solutions/web-piposmart/backend/internal/auth"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/storage"
)

// Handler bundles shared dependencies for all HTTP handlers.
type Handler struct {
	DB      *gorm.DB
	JWT     *auth.JWTManager
	Storage *storage.Storage
}

func New(db *gorm.DB, jwtm *auth.JWTManager, st *storage.Storage) *Handler {
	return &Handler{DB: db, JWT: jwtm, Storage: st}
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

func respondError(c *gin.Context, code int, msg string) {
	c.AbortWithStatusJSON(code, gin.H{"error": msg})
}
