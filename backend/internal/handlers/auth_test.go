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
