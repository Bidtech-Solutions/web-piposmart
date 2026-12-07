package models

import (
	"time"

	"gorm.io/gorm"
)

// Base replaces gorm.Model so JSON field names stay snake_case.
type Base struct {
	ID        uint           `gorm:"primaryKey" json:"id"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"`
}

const (
	RoleAdmin  = "admin"
	RoleEditor = "editor"
)

type User struct {
	Base
	Name         string `gorm:"size:120;not null" json:"name"`
	Email        string `gorm:"size:191;uniqueIndex;not null" json:"email"`
	PasswordHash string `gorm:"size:255;not null" json:"-"`
	Role         string `gorm:"size:20;not null;default:editor" json:"role"`
}

const (
	PostStatusDraft     = "draft"
	PostStatusPublished = "published"
)

// Post is a blog article (replacement for WordPress "Artikel").
type Post struct {
	Base
	Slug        string     `gorm:"size:191;uniqueIndex:idx_post_slug_locale;not null" json:"slug"`
	Locale      string     `gorm:"size:5;uniqueIndex:idx_post_slug_locale;not null;default:id" json:"locale"`
	Title       string     `gorm:"size:255;not null" json:"title"`
	Excerpt     string     `gorm:"type:text" json:"excerpt"`
	Content     string     `gorm:"type:text" json:"content"`
	CoverURL    string     `gorm:"size:500" json:"cover_url"`
	Status      string     `gorm:"size:20;not null;default:draft;index" json:"status"`
	PublishedAt *time.Time `gorm:"index" json:"published_at"`
	AuthorID    uint       `json:"author_id"`
	Author      *User      `json:"author,omitempty"`
}

// Media is a file stored in RustFS (S3-compatible).
type Media struct {
	Base
	Key         string `gorm:"size:500;uniqueIndex;not null" json:"key"`
	FileName    string `gorm:"size:255" json:"file_name"`
	ContentType string `gorm:"size:100" json:"content_type"`
	Size        int64  `json:"size"`
	URL         string `gorm:"size:500" json:"url"`
	UploadedBy  uint   `json:"uploaded_by"`
}

// All lists models for AutoMigrate.
func All() []any {
	return []any{&User{}, &Post{}, &Media{}}
}
