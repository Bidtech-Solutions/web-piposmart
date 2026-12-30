package router

import (
	"github.com/gin-gonic/gin"

	"github.com/bidtech-solutions/web-piposmart/backend/internal/config"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/handlers"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/middleware"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/models"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/webui"
)

// New wires all API routes and the embedded CMS Vite SPA.
// Both /api/* and the CMS frontend are served from the same origin (cms.piposmart.com).
func New(cfg *config.Config, h *handlers.Handler) *gin.Engine {
	if cfg.IsProduction() {
		gin.SetMode(gin.ReleaseMode)
	}
	r := gin.New()
	r.Use(gin.Logger(), gin.Recovery(), middleware.SecurityHeaders(), middleware.CORS(cfg.CORSOrigins))
	r.MaxMultipartMemory = 12 << 20
	// Trust Traefik / Cloudflare headers for client IP.
	_ = r.SetTrustedProxies([]string{"10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"})
	r.RemoteIPHeaders = []string{"CF-Connecting-IP", "X-Forwarded-For", "X-Real-IP"}

	api := r.Group("/api")
	api.GET("/health", h.Health)

	sameOrigin := middleware.RequireSameOrigin(cfg.TrustedCMSOrigins())

	v1 := api.Group("/v1")
	{
		v1.POST("/auth/login", sameOrigin, h.Login)
		v1.GET("/posts", h.ListPublishedPosts)
		v1.GET("/posts/:slug", h.GetPublishedPost)
		v1.POST("/posts/:slug/view", h.TrackPostView)
		v1.GET("/posts/:slug/comments", h.ListPostComments)
		v1.POST("/posts/:slug/comments", h.CreatePostComment)
		v1.GET("/media/*key", h.ServeMedia)
		v1.GET("/devices", h.ListPublicDevices)
		v1.POST("/inquiries", h.CreateInquiry)
	}

	authed := v1.Group("", middleware.RequireAuth(h.JWT, h.DB, cfg.SessionCookieName()), sameOrigin)
	authed.GET("/auth/me", h.Me)
	authed.PUT("/auth/me", h.UpdateMe)
	authed.POST("/auth/logout", h.Logout)

	admin := authed.Group("/admin", middleware.RequireRole(models.RoleMaster, models.RoleAdmin, models.RoleMedia, models.RoleEditor))
	{
		admin.GET("/stats", h.AdminStats)

		admin.GET("/posts", h.AdminListPosts)
		admin.GET("/posts/:id", h.AdminGetPost)
		admin.POST("/posts", h.CreatePost)
		admin.PUT("/posts/:id", h.UpdatePost)
		admin.DELETE("/posts/:id", h.DeletePost)

		media := admin.Group("/media", middleware.RequireAnyPermission(models.PermMedia))
		{
			media.GET("", h.AdminListMedia)
			media.POST("", h.UploadMedia)
			media.DELETE("/:id", h.DeleteMedia)
		}

		inquiries := admin.Group("/inquiries", middleware.RequireAnyPermission(models.PermPesan))
		{
			inquiries.GET("", h.AdminListInquiries)
			inquiries.DELETE("/:id", h.DeleteInquiry)
		}

		comments := admin.Group("/comments", middleware.RequireAnyPermission(models.PermKomentar))
		{
			comments.GET("", h.AdminListComments)
			comments.PUT("/:id", h.AdminUpdateComment)
			comments.DELETE("/:id", h.DeleteComment)
		}

		devices := admin.Group("/devices", middleware.RequireAnyPermission(models.PermPerangkat))
		{
			devices.GET("", h.AdminListDevices)
			devices.POST("", h.CreateDevice)
			devices.PUT("/:id", h.UpdateDevice)
			devices.DELETE("/:id", h.DeleteDevice)
		}

		users := admin.Group("/users", middleware.RequireRole(models.RoleMaster))
		{
			users.GET("", h.AdminListUsers)
			users.POST("", h.AdminCreateUser)
			users.PUT("/:id", h.AdminUpdateUser)
			users.DELETE("/:id", h.AdminDeleteUser)
		}

		h.RegisterContent(v1, admin)
	}

	webui.RegisterSPA(r)
	return r
}
