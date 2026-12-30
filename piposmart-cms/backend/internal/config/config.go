package config

import (
	"fmt"
	"os"
	"strconv"
	"strings"
	"time"
)

// Config holds all runtime configuration, read from environment variables.
type Config struct {
	AppEnv string
	Port   string

	DBHost     string
	DBPort     string
	DBUser     string
	DBPassword string
	DBName     string
	DBSSLMode  string

	JWTSecret string
	JWTTTL    time.Duration

	CMSDomain   string
	CORSOrigins []string

	S3Endpoint  string
	S3AccessKey string
	S3SecretKey string
	S3Bucket    string
	S3UseSSL    bool
	S3Region    string

	AdminName     string
	AdminEmail    string
	AdminPassword string
}

func Load() (*Config, error) {
	ttl, err := time.ParseDuration(getEnv("JWT_TTL", "24h"))
	if err != nil {
		return nil, fmt.Errorf("invalid JWT_TTL: %w", err)
	}

	cfg := &Config{
		AppEnv: getEnv("APP_ENV", "development"),
		Port:   getEnv("PORT", "8080"),

		DBHost:     getEnv("DB_HOST", "localhost"),
		DBPort:     getEnv("DB_PORT", "5432"),
		DBUser:     getEnv("DB_USER", "piposmart"),
		DBPassword: getEnv("DB_PASSWORD", ""),
		DBName:     getEnv("DB_NAME", "piposmart"),
		DBSSLMode:  getEnv("DB_SSLMODE", "disable"),

		JWTSecret: getEnv("JWT_SECRET", ""),
		JWTTTL:    ttl,

		CMSDomain:   getEnv("CMS_DOMAIN", defaultCMSDomain(getEnv("APP_ENV", "development"))),
		CORSOrigins: splitCSV(getEnv("CORS_ORIGINS", "http://localhost:5173,http://localhost:3000")),

		S3Endpoint:  getEnv("S3_ENDPOINT", "localhost:9000"),
		S3AccessKey: getEnv("S3_ACCESS_KEY", ""),
		S3SecretKey: getEnv("S3_SECRET_KEY", ""),
		S3Bucket:    getEnv("S3_BUCKET", "piposmart"),
		S3UseSSL:    getBool("S3_USE_SSL", false),
		S3Region:    getEnv("S3_REGION", "us-east-1"),

		AdminName:     getEnv("ADMIN_NAME", "Administrator"),
		AdminEmail:    getEnv("ADMIN_EMAIL", ""),
		AdminPassword: getEnv("ADMIN_PASSWORD", ""),
	}

	if cfg.JWTSecret == "" {
		return nil, fmt.Errorf("JWT_SECRET is required")
	}
	if cfg.IsProduction() && len(cfg.JWTSecret) < 32 {
		return nil, fmt.Errorf("JWT_SECRET must be at least 32 characters in production")
	}
	return cfg, nil
}

func (c *Config) IsProduction() bool { return c.AppEnv == "production" }

// SessionCookieName returns the HttpOnly session cookie name.
// Production uses the __Host- prefix (requires Secure=true and Path=/).
func (c *Config) SessionCookieName() string {
	if c.IsProduction() {
		return "__Host-pipo_cms_session"
	}
	return "pipo_cms_session"
}

// TrustedCMSOrigins returns normalized origins allowed for CSRF-protected
// state-changing requests to the CMS API. Wildcard "*" is never included.
func (c *Config) TrustedCMSOrigins() []string {
	seen := make(map[string]struct{})
	add := func(raw string) {
		o := strings.TrimRight(strings.TrimSpace(raw), "/")
		if o == "" || o == "*" {
			return
		}
		if _, ok := seen[o]; ok {
			return
		}
		seen[o] = struct{}{}
	}

	if d := strings.TrimSpace(c.CMSDomain); d != "" {
		if strings.HasPrefix(d, "http://") || strings.HasPrefix(d, "https://") {
			add(d)
		} else if c.IsProduction() {
			add("https://" + d)
		} else {
			add("http://" + d)
			add("https://" + d)
		}
	}
	for _, o := range c.CORSOrigins {
		add(o)
	}
	if !c.IsProduction() {
		add("http://localhost:5173")
		add("http://127.0.0.1:5173")
		add("http://localhost:" + c.Port)
		add("http://127.0.0.1:" + c.Port)
	}

	out := make([]string, 0, len(seen))
	for o := range seen {
		out = append(out, o)
	}
	return out
}

func defaultCMSDomain(appEnv string) string {
	if appEnv == "production" {
		return "cms.piposmart.com"
	}
	return "localhost:5173"
}

func (c *Config) DSN() string {
	return fmt.Sprintf("host=%s port=%s user=%s password=%s dbname=%s sslmode=%s TimeZone=Asia/Jakarta",
		c.DBHost, c.DBPort, c.DBUser, c.DBPassword, c.DBName, c.DBSSLMode)
}

func getEnv(key, fallback string) string {
	if v, ok := os.LookupEnv(key); ok && v != "" {
		return v
	}
	return fallback
}

func getBool(key string, fallback bool) bool {
	v, err := strconv.ParseBool(getEnv(key, strconv.FormatBool(fallback)))
	if err != nil {
		return fallback
	}
	return v
}

func splitCSV(s string) []string {
	var out []string
	for _, p := range strings.Split(s, ",") {
		if p = strings.TrimSpace(p); p != "" {
			out = append(out, p)
		}
	}
	return out
}
