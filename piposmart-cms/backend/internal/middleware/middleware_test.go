package middleware

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gin-gonic/gin"

	"github.com/bidtech-solutions/web-piposmart/backend/internal/auth"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/models"
)

func init() {
	gin.SetMode(gin.TestMode)
}

func TestRequireAnyPermission(t *testing.T) {
	r := gin.New()
	r.Use(func(c *gin.Context) {
		c.Set(CtxRole, c.GetHeader("X-Test-Role"))
		if c.GetHeader("X-Test-Perms") == "media-default" {
			c.Set(CtxPermissions, models.DefaultPermissions(models.RoleMedia))
		} else if c.GetHeader("X-Test-Perms") == "no-komentar" {
			c.Set(CtxPermissions, []string{models.PermArtikel, models.PermPromo, models.PermMedia})
		}
		c.Next()
	})
	r.GET("/komentar", RequireAnyPermission(models.PermKomentar), func(c *gin.Context) {
		c.Status(http.StatusOK)
	})
	r.GET("/mitra", RequireAnyPermission(models.PermMitra), func(c *gin.Context) {
		c.Status(http.StatusOK)
	})
	r.GET("/users", RequireRole(models.RoleMaster), func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	cases := []struct {
		name string
		role string
		perm string
		path string
		want int
	}{
		{"media can access komentar", models.RoleMedia, "media-default", "/komentar", http.StatusOK},
		{"media cannot access mitra", models.RoleMedia, "media-default", "/mitra", http.StatusForbidden},
		{"media revoked komentar gets 403", models.RoleMedia, "no-komentar", "/komentar", http.StatusForbidden},
		{"admin cannot access users", models.RoleAdmin, "media-default", "/users", http.StatusForbidden},
		{"master bypasses permission checks", models.RoleMaster, "no-komentar", "/mitra", http.StatusOK},
		{"master accesses users", models.RoleMaster, "", "/users", http.StatusOK},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodGet, tc.path, nil)
			req.Header.Set("X-Test-Role", tc.role)
			req.Header.Set("X-Test-Perms", tc.perm)
			rec := httptest.NewRecorder()
			r.ServeHTTP(rec, req)
			if rec.Code != tc.want {
				t.Fatalf("got status %d want %d", rec.Code, tc.want)
			}
		})
	}
}

func TestRequireAuthPopulatesDefaultPermissionsWithoutDB(t *testing.T) {
	jwtm := auth.NewJWTManager("test-secret-1234567890", time.Hour)
	token, err := jwtm.Generate(7, models.RoleMedia, 1)
	if err != nil {
		t.Fatalf("generate jwt: %v", err)
	}

	r := gin.New()
	r.Use(RequireAuth(jwtm, nil, SessionCookieDev))
	r.GET("/promo", RequireAnyPermission(models.PermPromo), func(c *gin.Context) {
		c.Status(http.StatusOK)
	})
	r.GET("/paket", RequireAnyPermission(models.PermPaket), func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	// Bearer header alone must be rejected (auth is cookie-only).
	reqBearer := httptest.NewRequest(http.MethodGet, "/promo", nil)
	reqBearer.Header.Set("Authorization", "Bearer "+token)
	recBearer := httptest.NewRecorder()
	r.ServeHTTP(recBearer, reqBearer)
	if recBearer.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 when using Bearer header instead of cookie, got %d", recBearer.Code)
	}

	reqPromo := httptest.NewRequest(http.MethodGet, "/promo", nil)
	reqPromo.AddCookie(&http.Cookie{Name: SessionCookieDev, Value: token})
	recPromo := httptest.NewRecorder()
	r.ServeHTTP(recPromo, reqPromo)
	if recPromo.Code != http.StatusOK {
		t.Fatalf("expected 200 for promo, got %d", recPromo.Code)
	}

	reqPaket := httptest.NewRequest(http.MethodGet, "/paket", nil)
	reqPaket.AddCookie(&http.Cookie{Name: SessionCookieDev, Value: token})
	recPaket := httptest.NewRecorder()
	r.ServeHTTP(recPaket, reqPaket)
	if recPaket.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for paket, got %d", recPaket.Code)
	}
}

func TestRequireSameOrigin(t *testing.T) {
	r := gin.New()
	r.Use(RequireSameOrigin([]string{"https://cms.piposmart.com", "*"}))
	r.GET("/items", func(c *gin.Context) { c.Status(http.StatusOK) })
	r.POST("/items", func(c *gin.Context) { c.Status(http.StatusCreated) })

	// GET passes without Origin.
	reqGet := httptest.NewRequest(http.MethodGet, "/items", nil)
	recGet := httptest.NewRecorder()
	r.ServeHTTP(recGet, reqGet)
	if recGet.Code != http.StatusOK {
		t.Fatalf("expected 200 for GET, got %d", recGet.Code)
	}

	// POST without Origin is rejected.
	reqNoOrigin := httptest.NewRequest(http.MethodPost, "/items", nil)
	recNoOrigin := httptest.NewRecorder()
	r.ServeHTTP(recNoOrigin, reqNoOrigin)
	if recNoOrigin.Code != http.StatusForbidden {
		t.Fatalf("expected 403 without Origin, got %d", recNoOrigin.Code)
	}

	// POST from foreign Origin is rejected (wildcard "*" must be ignored).
	reqEvil := httptest.NewRequest(http.MethodPost, "/items", nil)
	reqEvil.Header.Set("Origin", "https://evil.example")
	recEvil := httptest.NewRecorder()
	r.ServeHTTP(recEvil, reqEvil)
	if recEvil.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for foreign Origin, got %d", recEvil.Code)
	}

	// POST from trusted Origin succeeds.
	reqOK := httptest.NewRequest(http.MethodPost, "/items", nil)
	reqOK.Header.Set("Origin", "https://cms.piposmart.com")
	recOK := httptest.NewRecorder()
	r.ServeHTTP(recOK, reqOK)
	if recOK.Code != http.StatusCreated {
		t.Fatalf("expected 201 for trusted Origin, got %d", recOK.Code)
	}
}
