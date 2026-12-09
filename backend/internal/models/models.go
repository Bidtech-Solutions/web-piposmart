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
	TokenVersion uint   `gorm:"not null;default:1" json:"-"`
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
	Category    string     `gorm:"size:80;index" json:"category"`
	Excerpt     string     `gorm:"type:text" json:"excerpt"`
	Content     string     `gorm:"type:text" json:"content"`
	CoverURL    string     `gorm:"size:500" json:"cover_url"`
	Status        string     `gorm:"size:20;not null;default:draft;index" json:"status"`
	Views         uint       `gorm:"not null;default:0" json:"views"`
	FeaturedPromo bool       `gorm:"not null;default:false;index" json:"featured_promo"`
	PromoOrder    int        `gorm:"not null;default:0" json:"promo_order"`
	PublishedAt   *time.Time `gorm:"index" json:"published_at"`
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

const (
	InquirySourcePartnership = "partnership"
	InquirySourceContact     = "contact"
	InquirySourceTrial       = "trial"
)

// ContactInquiry stores submissions from public contact and partnership forms.
type ContactInquiry struct {
	Base
	Source  string `gorm:"size:64;not null;default:partnership;index" json:"source"`
	Name    string `gorm:"size:120" json:"name"`
	Email   string `gorm:"size:191;not null;index" json:"email"`
	Message string `gorm:"type:text" json:"message"`
}

const (
	CommentStatusPending  = "pending"
	CommentStatusApproved = "approved"
	CommentStatusHidden   = "hidden"
)

// Comment stores reader replies on public articles (by slug so both DB and built-in articles work).
type Comment struct {
	Base
	PostSlug      string `gorm:"size:191;not null;index" json:"post_slug"`
	ParentID      *uint  `gorm:"index" json:"parent_id"`
	AuthorName    string `gorm:"size:120;not null" json:"author_name"`
	AuthorEmail   string `gorm:"size:191;not null" json:"-"`
	AuthorWebsite string `gorm:"size:300" json:"author_website"`
	Content       string `gorm:"type:text;not null" json:"content"`
	Status        string `gorm:"size:20;not null;default:approved;index" json:"status"`
}

// Device stores POS hardware and thermal supplies shown on /harga and managed in /admin/perangkat.
type Device struct {
	Base
	Name        string `gorm:"size:160;not null" json:"name"`
	Category    string `gorm:"size:80;index" json:"category"`
	Price       int64  `gorm:"not null;default:0" json:"price"`
	Description string `gorm:"type:text" json:"description"`
	ImageURL    string `gorm:"size:500" json:"image_url"`
	SortOrder   int    `gorm:"not null;default:0;index" json:"sort_order"`
	Active      bool   `gorm:"not null;default:true;index" json:"active"`
}

// All lists models for AutoMigrate.
func All() []any {
	return []any{&User{}, &Post{}, &Media{}, &ContactInquiry{}, &Comment{}, &Device{}}
}
