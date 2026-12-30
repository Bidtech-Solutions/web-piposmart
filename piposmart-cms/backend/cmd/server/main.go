package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/bidtech-solutions/web-piposmart/backend/internal/auth"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/config"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/database"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/handlers"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/router"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/seed"
	"github.com/bidtech-solutions/web-piposmart/backend/internal/storage"
)

func main() {
	slog.SetDefault(slog.New(slog.NewJSONHandler(os.Stdout, nil)))

	cfg, err := config.Load()
	if err != nil {
		fatal("load config", err)
	}

	db, err := database.Connect(cfg)
	if err != nil {
		fatal("database", err)
	}
	if err := database.Migrate(db); err != nil {
		fatal("migrate", err)
	}
	if err := seed.Admin(db, cfg); err != nil {
		fatal("seed admin", err)
	}
	if err := seed.Content(db); err != nil {
		// Data awal bukan syarat situs berjalan.
		slog.Error("seed content", "err", err)
	}

	st, err := storage.New(cfg)
	if err != nil {
		fatal("storage", err)
	}
	ctx, cancel := context.WithTimeout(context.Background(), 45*time.Second)
	if err := st.EnsureBucket(ctx); err != nil {
		// Do not crash the site if storage is temporarily down; uploads will fail until it recovers.
		slog.Error("storage bucket not ready", "err", err)
	}
	cancel()

	h := handlers.New(db, auth.NewJWTManager(cfg.JWTSecret, cfg.JWTTTL), st, cfg.IsProduction())
	srv := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           router.New(cfg, h),
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       60 * time.Second,
		WriteTimeout:      60 * time.Second,
		IdleTimeout:       120 * time.Second,
	}

	go func() {
		slog.Info("server listening", "addr", srv.Addr, "env", cfg.AppEnv)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			fatal("listen", err)
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	shutdownCtx, stop := context.WithTimeout(context.Background(), 15*time.Second)
	defer stop()
	_ = srv.Shutdown(shutdownCtx)
	slog.Info("server stopped")
}

func fatal(msg string, err error) {
	slog.Error(msg, "err", err)
	os.Exit(1)
}
