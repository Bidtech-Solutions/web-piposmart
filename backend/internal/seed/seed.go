package seed

import (
	"errors"
	"log/slog"
	"strings"

	"gorm.io/gorm"

	"github.com/bidtech-solutions/web-piposmart/backend/internal/auth"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/config"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/models"
)

// Admin creates the first admin user from ADMIN_EMAIL / ADMIN_PASSWORD if it
// does not exist yet. It never overwrites an existing user's password.
func Admin(db *gorm.DB, cfg *config.Config) error {
	if cfg.AdminEmail == "" || cfg.AdminPassword == "" {
		slog.Info("ADMIN_EMAIL/ADMIN_PASSWORD not set, skipping admin seed")
		return nil
	}
	email := strings.ToLower(strings.TrimSpace(cfg.AdminEmail))

	var existing models.User
	err := db.Where("email = ?", email).First(&existing).Error
	if err == nil {
		return nil
	}
	if !errors.Is(err, gorm.ErrRecordNotFound) {
		return err
	}

	hash, err := auth.HashPassword(cfg.AdminPassword)
	if err != nil {
		return err
	}
	if err := db.Create(&models.User{Name: cfg.AdminName, Email: email, PasswordHash: hash, Role: models.RoleAdmin}).Error; err != nil {
		return err
	}
	slog.Info("admin user created", "email", email)
	return nil
}
