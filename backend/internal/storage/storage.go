package storage

import (
	"context"
	"fmt"
	"io"
	"log/slog"
	"time"

	"github.com/minio/minio-go/v7"
	"github.com/minio/minio-go/v7/pkg/credentials"

	"github.com/bidtech-solutions/web-piposmart/backend/internal/config"
)

// Storage wraps an S3-compatible client pointed at RustFS.
type Storage struct {
	client *minio.Client
	bucket string
}

func New(cfg *config.Config) (*Storage, error) {
	client, err := minio.New(cfg.S3Endpoint, &minio.Options{
		Creds:  credentials.NewStaticV4(cfg.S3AccessKey, cfg.S3SecretKey, ""),
		Secure: cfg.S3UseSSL,
		Region: cfg.S3Region,
	})
	if err != nil {
		return nil, fmt.Errorf("init s3 client: %w", err)
	}
	return &Storage{client: client, bucket: cfg.S3Bucket}, nil
}

// EnsureBucket creates the bucket if missing, retrying while RustFS starts.
func (s *Storage) EnsureBucket(ctx context.Context) error {
	var lastErr error
	for attempt := 1; attempt <= 10; attempt++ {
		exists, err := s.client.BucketExists(ctx, s.bucket)
		if err == nil {
			if exists {
				return nil
			}
			if err = s.client.MakeBucket(ctx, s.bucket, minio.MakeBucketOptions{}); err == nil {
				slog.Info("bucket created", "bucket", s.bucket)
				return nil
			}
		}
		lastErr = err
		slog.Warn("storage not ready, retrying", "attempt", attempt, "err", err)
		time.Sleep(3 * time.Second)
	}
	return fmt.Errorf("ensure bucket %q: %w", s.bucket, lastErr)
}

func (s *Storage) Put(ctx context.Context, key string, r io.Reader, size int64, contentType string) error {
	_, err := s.client.PutObject(ctx, s.bucket, key, r, size, minio.PutObjectOptions{ContentType: contentType})
	return err
}

// Get returns the object stream and its metadata. Caller must close the reader.
func (s *Storage) Get(ctx context.Context, key string) (*minio.Object, minio.ObjectInfo, error) {
	obj, err := s.client.GetObject(ctx, s.bucket, key, minio.GetObjectOptions{})
	if err != nil {
		return nil, minio.ObjectInfo{}, err
	}
	info, err := obj.Stat()
	if err != nil {
		obj.Close()
		return nil, minio.ObjectInfo{}, err
	}
	return obj, info, nil
}

func (s *Storage) Delete(ctx context.Context, key string) error {
	return s.client.RemoveObject(ctx, s.bucket, key, minio.RemoveObjectOptions{})
}

func (s *Storage) Ping(ctx context.Context) error {
	_, err := s.client.BucketExists(ctx, s.bucket)
	return err
}
