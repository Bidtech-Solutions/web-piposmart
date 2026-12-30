package webui

import (
	"embed"
	"io/fs"
	"mime"
	"net/http"
	"path"
	"strings"

	"github.com/gin-gonic/gin"
)

//go:embed all:dist
var embeddedDist embed.FS

// RegisterSPA mounts the embedded Vite SPA bundle onto r.NoRoute.
// Requests under /api/* still return JSON 404.
func RegisterSPA(r *gin.Engine) {
	sub, err := fs.Sub(embeddedDist, "dist")
	if err != nil {
		return
	}
	RegisterSPAWithFS(r, sub)
}

// RegisterSPAWithFS mounts an arbitrary fs.FS containing a Vite dist directory.
// Exported for unit testing without requiring a prebuilt dist bundle.
func RegisterSPAWithFS(r *gin.Engine, dist fs.FS) {
	r.NoRoute(func(c *gin.Context) {
		reqPath := c.Request.URL.Path
		if reqPath == "/api" || strings.HasPrefix(reqPath, "/api/") {
			c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
			return
		}
		if c.Request.Method != http.MethodGet && c.Request.Method != http.MethodHead {
			c.Status(http.StatusNotFound)
			return
		}

		clean := strings.TrimPrefix(path.Clean("/"+reqPath), "/")
		if clean != "" && clean != "." {
			if data, ok := readStaticFile(dist, clean); ok {
				writeAsset(c, clean, data)
				return
			}
			// Never serve index.html for missing static asset files under /assets/.
			if strings.HasPrefix(clean, "assets/") {
				c.Status(http.StatusNotFound)
				return
			}
		}

		indexHTML, ok := readStaticFile(dist, "index.html")
		if !ok {
			c.Data(http.StatusServiceUnavailable, "text/plain; charset=utf-8",
				[]byte("CMS frontend belum dibuild. Jalankan Vite dev server di piposmart-cms/frontend (npm run dev).\n"))
			return
		}
		c.Header("Cache-Control", "no-cache")
		c.Data(http.StatusOK, "text/html; charset=utf-8", indexHTML)
	})
}

func readStaticFile(dist fs.FS, name string) ([]byte, bool) {
	info, err := fs.Stat(dist, name)
	if err != nil || info.IsDir() {
		return nil, false
	}
	data, err := fs.ReadFile(dist, name)
	if err != nil {
		return nil, false
	}
	return data, true
}

func writeAsset(c *gin.Context, clean string, data []byte) {
	if strings.HasPrefix(clean, "assets/") {
		c.Header("Cache-Control", "public, max-age=31536000, immutable")
	} else {
		c.Header("Cache-Control", "no-cache")
	}
	ct := mime.TypeByExtension(path.Ext(clean))
	if ct == "" {
		ct = http.DetectContentType(data)
	}
	c.Data(http.StatusOK, ct, data)
}
