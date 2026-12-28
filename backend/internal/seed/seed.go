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
	var masterCount int64
	if err := db.Model(&models.User{}).Where("role = ?", models.RoleMaster).Count(&masterCount).Error; err != nil {
		return err
	}

	if cfg.AdminEmail == "" || cfg.AdminPassword == "" {
		slog.Info("ADMIN_EMAIL/ADMIN_PASSWORD not set, skipping admin seed")
	} else {
		email := strings.ToLower(strings.TrimSpace(cfg.AdminEmail))

		var existing models.User
		err := db.Where("email = ?", email).First(&existing).Error
		if err == nil {
			if masterCount == 0 {
				if err := db.Model(&existing).Updates(map[string]any{
					"role":   models.RoleMaster,
					"active": true,
				}).Error; err != nil {
					return err
				}
				masterCount = 1
				slog.Info("promoted existing admin user to master", "email", email)
			}
		} else if !errors.Is(err, gorm.ErrRecordNotFound) {
			return err
		} else {
			hash, err := auth.HashPassword(cfg.AdminPassword)
			if err != nil {
				return err
			}
			user := models.User{
				Name:         cfg.AdminName,
				Email:        email,
				PasswordHash: hash,
				Role:         models.RoleMaster,
				Active:       true,
			}
			if err := db.Create(&user).Error; err != nil {
				return err
			}
			masterCount = 1
			slog.Info("master user created", "email", email)
		}
	}

	if masterCount == 0 {
		var firstAdmin models.User
		err := db.Where("role = ?", models.RoleAdmin).Order("id ASC").First(&firstAdmin).Error
		if err == nil {
			if err := db.Model(&firstAdmin).Updates(map[string]any{
				"role":   models.RoleMaster,
				"active": true,
			}).Error; err != nil {
				return err
			}
			slog.Info("promoted earliest admin user to master", "email", firstAdmin.Email)
		} else if !errors.Is(err, gorm.ErrRecordNotFound) {
			return err
		}
	}

	return nil
}
