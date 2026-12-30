package webui

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"testing/fstest"

	"github.com/gin-gonic/gin"
)

func TestRegisterSPAWithFS(t *testing.T) {
	gin.SetMode(gin.TestMode)

	mockFS := fstest.MapFS{
		"index.html":            &fstest.MapFile{Data: []byte("<!doctype html><div id='root'>CMS</div>")},
		"assets/app-abc123.js":  &fstest.MapFile{Data: []byte("console.log('cms');")},
		"favicon.svg":           &fstest.MapFile{Data: []byte("<svg></svg>")},
	}

	r := gin.New()
	r.GET("/api/health", func(c *gin.Context) { c.JSON(http.StatusOK, gin.H{"status": "ok"}) })
	RegisterSPAWithFS(r, mockFS)

	t.Run("serves hashed asset with immutable cache", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/assets/app-abc123.js", nil)
		rec := httptest.NewRecorder()
		r.ServeHTTP(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("got %d want 200", rec.Code)
		}
		if !strings.Contains(rec.Header().Get("Cache-Control"), "immutable") {
			t.Fatalf("expected immutable Cache-Control, got %q", rec.Header().Get("Cache-Control"))
		}
	})

	t.Run("falls back to index.html for SPA client route", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/klien", nil)
		rec := httptest.NewRecorder()
		r.ServeHTTP(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("got %d want 200", rec.Code)
		}
		if !strings.Contains(rec.Body.String(), "CMS") {
			t.Fatalf("expected index.html body, got %q", rec.Body.String())
		}
		if rec.Header().Get("Cache-Control") != "no-cache" {
			t.Fatalf("expected no-cache on index.html, got %q", rec.Header().Get("Cache-Control"))
		}
	})

	t.Run("returns 404 for missing file under /assets/", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/assets/missing.webp", nil)
		rec := httptest.NewRecorder()
		r.ServeHTTP(rec, req)
		if rec.Code != http.StatusNotFound {
			t.Fatalf("got %d want 404", rec.Code)
		}
	})

	t.Run("returns JSON 404 for unknown /api routes", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/api/v1/does-not-exist", nil)
		rec := httptest.NewRecorder()
		r.ServeHTTP(rec, req)
		if rec.Code != http.StatusNotFound {
			t.Fatalf("got %d want 404", rec.Code)
		}
		if !strings.Contains(rec.Header().Get("Content-Type"), "application/json") {
			t.Fatalf("expected JSON content-type, got %q", rec.Header().Get("Content-Type"))
		}
	})
}
