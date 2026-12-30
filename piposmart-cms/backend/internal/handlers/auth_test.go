package handlers

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gin-gonic/gin"

	"github.com/bidtech-solutions/web-piposmart/backend/internal/auth"
)

func TestLoginRateLimited(t *testing.T) {
	gin.SetMode(gin.TestMode)
	limiter := auth.NewLoginLimiter(2, 15*time.Minute)
	h := &Handler{LoginLimiter: limiter}

	// Simulate two prior failures for this IP+email.
	limiter.RecordFailure("192.0.2.1|admin@piposmart.local")
	limiter.RecordFailure("192.0.2.1|admin@piposmart.local")

	body := bytes.NewBufferString(`{"email":"admin@piposmart.local","password":"wrong"}`)
	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", body)
	req.Header.Set("Content-Type", "application/json")
	req.RemoteAddr = "192.0.2.1:12345"
	w := httptest.NewRecorder()
	c, _ := gin.CreateTestContext(w)
	c.Request = req

	h.Login(c)

	if w.Code != http.StatusTooManyRequests {
		t.Fatalf("expected 429, got %d (body: %s)", w.Code, w.Body.String())
	}
	if w.Header().Get("Retry-After") == "" {
		t.Fatalf("expected Retry-After header to be set")
	}
	var resp map[string]any
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("invalid json response: %v", err)
	}
	if resp["error"] == nil || resp["retry_after"] == nil {
		t.Fatalf("expected error and retry_after fields, got %v", resp)
	}
}

func TestSessionCookieAttributes(t *testing.T) {
	gin.SetMode(gin.TestMode)
	jwtm := auth.NewJWTManager("test-secret-123456789012345678901234", time.Hour)

	t.Run("production cookie uses __Host- prefix, Secure, HttpOnly, SameSite=Strict", func(t *testing.T) {
		h := &Handler{JWT: jwtm, IsProduction: true}
		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)
		h.setSessionCookie(c, "jwt-token-val")

		cookies := w.Result().Cookies()
		if len(cookies) != 1 {
			t.Fatalf("expected 1 cookie, got %d", len(cookies))
		}
		ck := cookies[0]
		if ck.Name != "__Host-pipo_cms_session" {
			t.Fatalf("unexpected cookie name: %q", ck.Name)
		}
		if !ck.HttpOnly || !ck.Secure || ck.SameSite != http.SameSiteStrictMode || ck.Path != "/" {
			t.Fatalf("unexpected cookie flags: %+v", ck)
		}
	})

	t.Run("clearSessionCookie expires cookie", func(t *testing.T) {
		h := &Handler{JWT: jwtm, IsProduction: false}
		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)
		h.clearSessionCookie(c)

		cookies := w.Result().Cookies()
		if len(cookies) != 1 || cookies[0].Name != "pipo_cms_session" || cookies[0].MaxAge != -1 {
			t.Fatalf("expected expired dev cookie, got %+v", cookies)
		}
	})
}
