package handlers

import (
	"bytes"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"

	"github.com/bidtech-solutions/web-piposmart/backend/internal/auth"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/models"
)

func TestNormalizeComment(t *testing.T) {
	t.Run("accepts valid comment and prepends https to website", func(t *testing.T) {
		c, errMsg := normalizeComment("basic-platinum", commentRequest{
			AuthorName:    "  Siti Aminah  ",
			AuthorEmail:   " SITI@Laundry.ID ",
			AuthorWebsite: "laundryku.id",
			Content:       "  Artikel sangat membantu!  ",
		})
		if errMsg != "" {
			t.Fatalf("expected no error, got %q", errMsg)
		}
		if c.Status != models.CommentStatusApproved {
			t.Fatalf("expected approved status, got %q", c.Status)
		}
		if c.AuthorEmail != "siti@laundry.id" || c.AuthorWebsite != "https://laundryku.id" {
			t.Fatalf("unexpected normalized comment: %+v", c)
		}
	})

	t.Run("rejects unsafe website scheme", func(t *testing.T) {
		if _, errMsg := normalizeComment("basic-platinum", commentRequest{
			AuthorName:    "Siti",
			AuthorEmail:   "siti@laundry.id",
			AuthorWebsite: "javascript:alert(1)",
			Content:       "Halo",
		}); errMsg == "" {
			t.Fatal("expected error for javascript: website URL")
		}
	})

	t.Run("rejects empty or oversized content", func(t *testing.T) {
		if _, errMsg := normalizeComment("basic-platinum", commentRequest{
			AuthorName:  "Siti",
			AuthorEmail: "siti@laundry.id",
			Content:     "   ",
		}); errMsg == "" {
			t.Fatal("expected error for empty content")
		}
		if _, errMsg := normalizeComment("basic-platinum", commentRequest{
			AuthorName:  "Siti",
			AuthorEmail: "siti@laundry.id",
			Content:     strings.Repeat("a", 3001),
		}); errMsg == "" {
			t.Fatal("expected error for oversized content")
		}
	})
}

func TestCreatePostCommentRateLimited(t *testing.T) {
	gin.SetMode(gin.TestMode)
	limiter := auth.NewLoginLimiter(1, 10*time.Minute)
	limiter.RecordFailure("198.51.100.5")
	h := &Handler{CommentLimiter: limiter}

	req := httptest.NewRequest(http.MethodPost, "/api/v1/posts/basic-platinum/comments", bytes.NewBufferString(`{"author_name":"A","author_email":"a@b.com","content":"hi"}`))
	req.Header.Set("Content-Type", "application/json")
	req.RemoteAddr = "198.51.100.5:1234"
	w := httptest.NewRecorder()
	c, _ := gin.CreateTestContext(w)
	c.Params = gin.Params{{Key: "slug", Value: "basic-platinum"}}
	c.Request = req

	h.CreatePostComment(c)

	if w.Code != http.StatusTooManyRequests {
		t.Fatalf("expected 429, got %d", w.Code)
	}
}
