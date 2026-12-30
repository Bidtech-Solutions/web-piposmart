package handlers

import (
	"fmt"
	"io"
	"net/http"
	"path"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"

	"github.com/bidtech-solutions/web-piposmart/backend/internal/middleware"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/models"
)

const maxUploadSize = 10 << 20 // 10 MB

var allowedTypes = map[string]bool{
	"image/jpeg": true, "image/png": true, "image/webp": true, "image/gif": true,
	"image/svg+xml": true, "application/pdf": true,
}

// UploadMedia — auth: POST /api/v1/admin/media (multipart field "file")
func (h *Handler) UploadMedia(c *gin.Context) {
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, maxUploadSize+1024)
	fh, err := c.FormFile("file")
	if err != nil {
		respondError(c, http.StatusBadRequest, "file is required (max 10 MB)")
		return
	}
	if fh.Size > maxUploadSize {
		respondError(c, http.StatusRequestEntityTooLarge, "file too large (max 10 MB)")
		return
	}

	f, err := fh.Open()
	if err != nil {
		respondError(c, http.StatusBadRequest, "cannot read file")
		return
	}
	defer f.Close()

	// Detect type from content, not from the client header.
	head := make([]byte, 512)
	n, _ := io.ReadFull(f, head)
	contentType := http.DetectContentType(head[:n])
	ext := strings.ToLower(path.Ext(fh.Filename))
	if ext == ".svg" {
		contentType = "image/svg+xml"
	}
	if !allowedTypes[contentType] {
		respondError(c, http.StatusUnsupportedMediaType, "file type not allowed: "+contentType)
		return
	}
	if _, err := f.Seek(0, io.SeekStart); err != nil {
		respondError(c, http.StatusInternalServerError, "cannot read file")
		return
	}

	key := fmt.Sprintf("uploads/%s/%s%s", time.Now().Format("2006/01"), uuid.NewString(), ext)
	if err := h.Storage.Put(c.Request.Context(), key, f, fh.Size, contentType); err != nil {
		respondError(c, http.StatusBadGateway, "upload to storage failed")
		return
	}

	m := models.Media{
		Key: key, FileName: fh.Filename, ContentType: contentType, Size: fh.Size,
		URL: "/api/v1/media/" + key, UploadedBy: c.GetUint(middleware.CtxUserID),
	}
	if err := h.DB.Create(&m).Error; err != nil {
		_ = h.Storage.Delete(c.Request.Context(), key)
		respondError(c, http.StatusInternalServerError, "database error")
		return
	}
	c.JSON(http.StatusCreated, m)
}

// ServeMedia — public: GET /api/v1/media/*key
// Streams the object from RustFS so the bucket can stay private.
// Cloudflare caches the response thanks to the long Cache-Control.
func (h *Handler) ServeMedia(c *gin.Context) {
	key := strings.TrimPrefix(c.Param("key"), "/")
	if key == "" || strings.Contains(key, "..") {
		respondError(c, http.StatusBadRequest, "invalid key")
		return
	}
	obj, info, err := h.Storage.Get(c.Request.Context(), key)
	if err != nil {
		respondError(c, http.StatusNotFound, "not found")
		return
	}
	defer obj.Close()

	c.Header("Cache-Control", "public, max-age=31536000, immutable")
	c.Header("ETag", info.ETag)
	c.Header("X-Content-Type-Options", "nosniff")
	if info.ContentType == "image/svg+xml" {
		c.Header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'")
	}
	c.DataFromReader(http.StatusOK, info.Size, info.ContentType, obj, nil)
}

// AdminListMedia — auth: GET /api/v1/admin/media?q=&page=1&limit=10
func (h *Handler) AdminListMedia(c *gin.Context) {
	page, limit := pagination(c)
	q := h.DB.Model(&models.Media{})
	if search := strings.TrimSpace(c.Query("q")); search != "" {
		like := "%" + strings.ToLower(search) + "%"
		q = q.Where("LOWER(file_name) LIKE ?", like)
	}
	var total int64
	q.Count(&total)
	var items []models.Media
	q.Order("created_at DESC").Offset((page - 1) * limit).Limit(limit).Find(&items)
	c.JSON(http.StatusOK, gin.H{"data": items, "page": page, "limit": limit, "total": total})
}

// DeleteMedia — admin: DELETE /api/v1/admin/media/:id
func (h *Handler) DeleteMedia(c *gin.Context) {
	var m models.Media
	if err := h.DB.First(&m, c.Param("id")).Error; err != nil {
		respondError(c, http.StatusNotFound, "media not found")
		return
	}
	if err := h.Storage.Delete(c.Request.Context(), m.Key); err != nil {
		respondError(c, http.StatusBadGateway, "delete from storage failed")
		return
	}
	h.DB.Unscoped().Delete(&m)
	c.Status(http.StatusNoContent)
}
