package middleware

import (
	"net/http"
	"slices"
	"strings"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/bidtech-solutions/web-piposmart/backend/internal/auth"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/models"
)

const (
	CtxUserID         = "user_id"
	CtxRole           = "role"
	CtxPermissions    = "permissions"
	SessionCookieProd = "__Host-pipo_cms_session"
	SessionCookieDev  = "pipo_cms_session"
)

// SessionCookieName returns the cookie name matching the runtime environment.
func SessionCookieName(isProduction bool) string {
	if isProduction {
		return SessionCookieProd
	}
	return SessionCookieDev
}

// SecurityHeaders attaches baseline security headers to CMS responses.
func SecurityHeaders() gin.HandlerFunc {
	return func(c *gin.Context) {
		h := c.Writer.Header()
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("Referrer-Policy", "no-referrer")
		h.Set("X-Frame-Options", "DENY")
		if !strings.HasPrefix(c.Request.URL.Path, "/api/") {
			h.Set("X-Robots-Tag", "noindex, nofollow")
		}
		c.Next()
	}
}

// RequireSameOrigin enforces CSRF protection on state-changing requests by
// verifying that the Origin header matches one of the trusted CMS origins.
func RequireSameOrigin(allowedOrigins []string) gin.HandlerFunc {
	allowed := make(map[string]struct{}, len(allowedOrigins))
	for _, o := range allowedOrigins {
		norm := strings.ToLower(strings.TrimRight(strings.TrimSpace(o), "/"))
		if norm != "" && norm != "*" {
			allowed[norm] = struct{}{}
		}
	}
	return func(c *gin.Context) {
		switch c.Request.Method {
		case http.MethodGet, http.MethodHead, http.MethodOptions:
			c.Next()
			return
		}
		origin := strings.ToLower(strings.TrimRight(strings.TrimSpace(c.GetHeader("Origin")), "/"))
		if origin == "" {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "missing origin header"})
			return
		}
		if _, ok := allowed[origin]; !ok {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "invalid request origin"})
			return
		}
		c.Next()
	}
}

// CORS allows the configured origins. In production the frontend and API share
// one domain (web.piposmart.com/api), so CORS mostly matters for local dev.
func CORS(origins []string) gin.HandlerFunc {
	return func(c *gin.Context) {
		origin := c.GetHeader("Origin")
		if origin != "" && (slices.Contains(origins, "*") || slices.Contains(origins, origin)) {
			h := c.Writer.Header()
			h.Set("Access-Control-Allow-Origin", origin)
			h.Set("Vary", "Origin")
			h.Set("Access-Control-Allow-Credentials", "true")
			h.Set("Access-Control-Allow-Headers", "Authorization, Content-Type")
			h.Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		}
		if c.Request.Method == http.MethodOptions {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}
		c.Next()
	}
}

// RequireAuth validates the HttpOnly session cookie JWT and verifies the user's
// live token_version and role in PostgreSQL so logout/revocation takes effect immediately.
func RequireAuth(jwtm *auth.JWTManager, db *gorm.DB, cookieName string) gin.HandlerFunc {
	if cookieName == "" {
		cookieName = SessionCookieDev
	}
	return func(c *gin.Context) {
		token, err := c.Cookie(cookieName)
		if err != nil || strings.TrimSpace(token) == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "missing session cookie"})
			return
		}
		claims, err := jwtm.Parse(token)
		if err != nil {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "invalid or expired token"})
			return
		}
		role := claims.Role
		perms := models.DefaultPermissions(role)
		if db != nil {
			var user models.User
			if err := db.Select("id", "role", "active", "permissions", "token_version").First(&user, claims.UserID).Error; err != nil {
				c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "invalid or expired token"})
				return
			}
			if !user.Active {
				c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "account access has been revoked"})
				return
			}
			expectedVersion := user.TokenVersion
			if expectedVersion == 0 {
				expectedVersion = 1
			}
			if claims.TokenVersion != expectedVersion {
				c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "session has been revoked"})
				return
			}
			role = user.Role
			perms = user.EffectivePermissions()
		}
		c.Set(CtxUserID, claims.UserID)
		c.Set(CtxRole, role)
		c.Set(CtxPermissions, perms)
		c.Next()
	}
}

// HasPermission reports whether the authenticated user holds perm.
// Master users always have all permissions.
func HasPermission(c *gin.Context, perm string) bool {
	if c.GetString(CtxRole) == models.RoleMaster {
		return true
	}
	raw, ok := c.Get(CtxPermissions)
	if !ok {
		return false
	}
	perms, ok := raw.([]string)
	if !ok {
		return false
	}
	return slices.Contains(perms, perm)
}

// RequireRole must run after RequireAuth.
func RequireRole(roles ...string) gin.HandlerFunc {
	return func(c *gin.Context) {
		if !slices.Contains(roles, c.GetString(CtxRole)) {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "forbidden"})
			return
		}
		c.Next()
	}
}

// RequireAnyPermission allows master or any user holding at least one listed permission.
func RequireAnyPermission(perms ...string) gin.HandlerFunc {
	return func(c *gin.Context) {
		if c.GetString(CtxRole) == models.RoleMaster {
			c.Next()
			return
		}
		for _, p := range perms {
			if HasPermission(c, p) {
				c.Next()
				return
			}
		}
		c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "forbidden"})
	}
}
