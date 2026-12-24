package router

import (
	"github.com/gin-gonic/gin"

	"github.com/bidtech-solutions/web-piposmart/backend/internal/config"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/handlers"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/middleware"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/models"
)

// New wires all routes. Every route lives under /api because Traefik sends
// web.piposmart.com/api/* to this service and everything else to Next.js.
func New(cfg *config.Config, h *handlers.Handler) *gin.Engine {
	if cfg.IsProduction() {
		gin.SetMode(gin.ReleaseMode)
	}
	r := gin.New()
	r.Use(gin.Logger(), gin.Recovery(), middleware.CORS(cfg.CORSOrigins))
	r.MaxMultipartMemory = 12 << 20
	// Trust Traefik / Cloudflare headers for client IP.
	_ = r.SetTrustedProxies([]string{"10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"})
	r.RemoteIPHeaders = []string{"CF-Connecting-IP", "X-Forwarded-For", "X-Real-IP"}

	api := r.Group("/api")
	api.GET("/health", h.Health)

	v1 := api.Group("/v1")
	{
		v1.POST("/auth/login", h.Login)
		v1.GET("/posts", h.ListPublishedPosts)
		v1.GET("/posts/:slug", h.GetPublishedPost)
		v1.POST("/posts/:slug/view", h.TrackPostView)
		v1.GET("/posts/:slug/comments", h.ListPostComments)
		v1.POST("/posts/:slug/comments", h.CreatePostComment)
		v1.GET("/media/*key", h.ServeMedia)
		v1.GET("/devices", h.ListPublicDevices)
		v1.POST("/inquiries", h.CreateInquiry)
	}

	authed := v1.Group("", middleware.RequireAuth(h.JWT, h.DB))
	authed.GET("/auth/me", h.Me)
	authed.POST("/auth/logout", h.Logout)

	admin := authed.Group("/admin", middleware.RequireRole(models.RoleAdmin, models.RoleEditor))
	{
		admin.GET("/stats", h.AdminStats)

		admin.GET("/posts", h.AdminListPosts)
		admin.GET("/posts/:id", h.AdminGetPost)
		admin.POST("/posts", h.CreatePost)
		admin.PUT("/posts/:id", h.UpdatePost)
		admin.DELETE("/posts/:id", h.DeletePost)

		admin.GET("/media", h.AdminListMedia)
		admin.POST("/media", h.UploadMedia)
		admin.DELETE("/media/:id", middleware.RequireRole(models.RoleAdmin), h.DeleteMedia)

		admin.GET("/inquiries", h.AdminListInquiries)
		admin.DELETE("/inquiries/:id", middleware.RequireRole(models.RoleAdmin), h.DeleteInquiry)

		admin.GET("/comments", h.AdminListComments)
		admin.PUT("/comments/:id", h.AdminUpdateComment)
		admin.DELETE("/comments/:id", middleware.RequireRole(models.RoleAdmin), h.DeleteComment)

		admin.GET("/devices", h.AdminListDevices)
		admin.POST("/devices", h.CreateDevice)
		admin.PUT("/devices/:id", h.UpdateDevice)
		admin.DELETE("/devices/:id", h.DeleteDevice)

		h.RegisterContent(v1, admin)
	}

	return r
}
