package handlers

import (
	"math"
	"net/http"
	"net/mail"
	"net/url"
	"strconv"
	"strings"
	"unicode/utf8"

	"github.com/gin-gonic/gin"

	"github.com/bidtech-solutions/web-piposmart/backend/internal/models"
)

type commentRequest struct {
	ParentID      *uint  `json:"parent_id"`
	AuthorName    string `json:"author_name"`
	AuthorEmail   string `json:"author_email"`
	AuthorWebsite string `json:"author_website"`
	Content       string `json:"content"`
}

type adminCommentStatusRequest struct {
	Status string `json:"status" binding:"required,oneof=approved hidden pending"`
}

// adminCommentView exposes author_email only on authenticated admin endpoints.
type adminCommentView struct {
	ID            uint   `json:"id"`
	CreatedAt     any    `json:"created_at"`
	PostSlug      string `json:"post_slug"`
	ParentID      *uint  `json:"parent_id"`
	AuthorName    string `json:"author_name"`
	AuthorEmail   string `json:"author_email"`
	AuthorWebsite string `json:"author_website"`
	Content       string `json:"content"`
	Status        string `json:"status"`
}

func normalizeComment(slug string, req commentRequest) (models.Comment, string) {
	cleanSlug := strings.TrimSpace(slug)
	if cleanSlug == "" || len(cleanSlug) > 191 || strings.ContainsAny(cleanSlug, "/\\") {
		return models.Comment{}, "invalid article slug"
	}

	name := strings.TrimSpace(req.AuthorName)
	if name == "" || utf8.RuneCountInString(name) > 120 {
		return models.Comment{}, "name is required (max 120 characters)"
	}

	email := strings.TrimSpace(strings.ToLower(req.AuthorEmail))
	if email == "" || len(email) > 191 {
		return models.Comment{}, "valid email is required"
	}
	addr, err := mail.ParseAddress(email)
	if err != nil || addr.Address != email || !strings.Contains(email, ".") {
		return models.Comment{}, "valid email is required"
	}

	website := strings.TrimSpace(req.AuthorWebsite)
	if website != "" {
		if len(website) > 300 {
			return models.Comment{}, "website URL is too long"
		}
		if !strings.Contains(website, ":") {
			website = "https://" + website
		}
		parsed, err := url.Parse(website)
		if err != nil || parsed == nil {
			return models.Comment{}, "website must be a valid http or https URL"
		}
		scheme := strings.ToLower(parsed.Scheme)
		if (scheme != "http" && scheme != "https") || parsed.Host == "" || !strings.Contains(parsed.Host, ".") {
			return models.Comment{}, "website must be a valid http or https URL"
		}
		website = parsed.String()
	}

	content := strings.TrimSpace(req.Content)
	if content == "" || utf8.RuneCountInString(content) > 3000 {
		return models.Comment{}, "message is required (max 3000 characters)"
	}

	return models.Comment{
		PostSlug:      cleanSlug,
		ParentID:      req.ParentID,
		AuthorName:    name,
		AuthorEmail:   email,
		AuthorWebsite: website,
		Content:       content,
		Status:        models.CommentStatusApproved,
	}, ""
}

// ListPostComments — public: GET /api/v1/posts/:slug/comments
func (h *Handler) ListPostComments(c *gin.Context) {
	slug := strings.TrimSpace(c.Param("slug"))
	var comments []models.Comment
	if err := h.DB.
		Where("post_slug = ? AND status = ?", slug, models.CommentStatusApproved).
		Order("created_at DESC").
		Limit(200).
		Find(&comments).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "database error")
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": comments, "total": len(comments)})
}

// CreatePostComment — public: POST /api/v1/posts/:slug/comments
func (h *Handler) CreatePostComment(c *gin.Context) {
	ip := c.ClientIP()
	if h.CommentLimiter != nil {
		if ok, retry := h.CommentLimiter.Allow(ip); !ok {
			secs := int(math.Ceil(retry.Seconds()))
			c.Header("Retry-After", strconv.Itoa(secs))
			c.AbortWithStatusJSON(http.StatusTooManyRequests, gin.H{
				"error":       "too many comments submitted, please try again later",
				"retry_after": secs,
			})
			return
		}
	}

	var req commentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		respondError(c, http.StatusBadRequest, "invalid request body")
		return
	}

	comment, validationErr := normalizeComment(c.Param("slug"), req)
	if validationErr != "" {
		respondError(c, http.StatusBadRequest, validationErr)
		return
	}

	// Ensure parent_id, if supplied, belongs to the same article and is approved.
	if comment.ParentID != nil {
		var parent models.Comment
		if err := h.DB.Where("id = ? AND post_slug = ? AND status = ?", *comment.ParentID, comment.PostSlug, models.CommentStatusApproved).
			First(&parent).Error; err != nil {
			respondError(c, http.StatusBadRequest, "parent comment not found")
			return
		}
	}

	if err := h.DB.Create(&comment).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "could not save comment")
		return
	}
	if h.CommentLimiter != nil {
		h.CommentLimiter.RecordFailure(ip)
	}
	c.JSON(http.StatusCreated, comment)
}

// AdminListComments — auth: GET /api/v1/admin/comments?status=&page=1&limit=20
func (h *Handler) AdminListComments(c *gin.Context) {
	page, limit := pagination(c)
	q := h.DB.Model(&models.Comment{})
	if status := strings.TrimSpace(c.Query("status")); status != "" {
		if status == models.CommentStatusHidden {
			q = q.Where("status IN ?", []string{models.CommentStatusHidden, models.CommentStatusPending})
		} else {
			q = q.Where("status = ?", status)
		}
	}

	var total int64
	q.Count(&total)

	var rows []models.Comment
	if err := q.Order("created_at DESC").Offset((page - 1) * limit).Limit(limit).Find(&rows).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "database error")
		return
	}

	views := make([]adminCommentView, 0, len(rows))
	for _, r := range rows {
		views = append(views, adminCommentView{
			ID:            r.ID,
			CreatedAt:     r.CreatedAt,
			PostSlug:      r.PostSlug,
			ParentID:      r.ParentID,
			AuthorName:    r.AuthorName,
			AuthorEmail:   r.AuthorEmail,
			AuthorWebsite: r.AuthorWebsite,
			Content:       r.Content,
			Status:        r.Status,
		})
	}
	c.JSON(http.StatusOK, gin.H{"data": views, "page": page, "limit": limit, "total": total})
}

// AdminUpdateComment — auth: PUT /api/v1/admin/comments/:id
func (h *Handler) AdminUpdateComment(c *gin.Context) {
	var comment models.Comment
	if err := h.DB.First(&comment, c.Param("id")).Error; err != nil {
		respondError(c, http.StatusNotFound, "comment not found")
		return
	}
	var req adminCommentStatusRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		respondError(c, http.StatusBadRequest, "status must be approved or hidden")
		return
	}
	comment.Status = req.Status
	if err := h.DB.Save(&comment).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "could not update comment")
		return
	}
	c.JSON(http.StatusOK, comment)
}

// DeleteComment — auth (admin): DELETE /api/v1/admin/comments/:id
func (h *Handler) DeleteComment(c *gin.Context) {
	if err := h.DB.Delete(&models.Comment{}, c.Param("id")).Error; err != nil {
		respondError(c, http.StatusInternalServerError, "database error")
		return
	}
	c.Status(http.StatusNoContent)
}
