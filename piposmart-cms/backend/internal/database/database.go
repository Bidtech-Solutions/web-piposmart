package database

import (
	"fmt"
	"log/slog"
	"time"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"

	"github.com/bidtech-solutions/web-piposmart/backend/internal/config"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/models"
)

// Connect opens the PostgreSQL connection, retrying while the DB container starts.
func Connect(cfg *config.Config) (*gorm.DB, error) {
	logLevel := logger.Warn
	if !cfg.IsProduction() {
		logLevel = logger.Info
	}

	var (
		db  *gorm.DB
		err error
	)
	for attempt := 1; attempt <= 10; attempt++ {
		db, err = gorm.Open(postgres.Open(cfg.DSN()), &gorm.Config{
			Logger: logger.Default.LogMode(logLevel),
		})
		if err == nil {
			break
		}
		slog.Warn("database not ready, retrying", "attempt", attempt, "err", err)
		time.Sleep(3 * time.Second)
	}
	if err != nil {
		return nil, fmt.Errorf("connect database: %w", err)
	}

	sqlDB, err := db.DB()
	if err != nil {
		return nil, err
	}
	sqlDB.SetMaxOpenConns(20)
	sqlDB.SetMaxIdleConns(5)
	sqlDB.SetConnMaxLifetime(30 * time.Minute)

	return db, nil
}

// Migrate runs GORM AutoMigrate for all models.
// Switch to versioned migrations (e.g. golang-migrate) when the schema needs data changes.
func Migrate(db *gorm.DB) error {
	// Kolom posts.type baru: tulisan promo lama ditandai sekali saja, saat kolomnya pertama dibuat.
	m := db.Migrator()
	backfill := m.HasTable(&models.Post{}) && !m.HasColumn(&models.Post{}, "type")
	if err := db.AutoMigrate(models.All()...); err != nil {
		return err
	}
	if !backfill {
		return nil
	}
	return db.Model(&models.Post{}).
		Where("featured_promo = ? OR LOWER(category) = ?", true, "promo").
		UpdateColumn("type", models.PostTypePromo).Error
}
