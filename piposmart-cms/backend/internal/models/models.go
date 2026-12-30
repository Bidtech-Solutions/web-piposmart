package models

import (
	"encoding/json"
	"slices"
	"strings"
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
	RoleMaster = "master"
	RoleAdmin  = "admin"
	RoleMedia  = "media"
	RoleEditor = "editor" // legacy alias treated identically to media
)

const (
	PermArtikel   = "artikel"
	PermPromo     = "promo"
	PermMedia     = "media"
	PermKomentar  = "komentar"
	PermMitra     = "mitra"
	PermPaket     = "paket"
	PermPelanggan = "pelanggan"
	PermPerangkat = "perangkat"
	PermPesan     = "pesan"
)

var AllPermissions = []string{
	PermArtikel,
	PermPromo,
	PermMedia,
	PermKomentar,
	PermMitra,
	PermPaket,
	PermPelanggan,
	PermPerangkat,
	PermPesan,
}

var MediaDefaultPermissions = []string{
	PermArtikel,
	PermPromo,
	PermMedia,
	PermKomentar,
}

func ValidRole(role string) bool {
	return role == RoleMaster || role == RoleAdmin || role == RoleMedia || role == RoleEditor
}

func AssignableRole(role string) bool {
	return role == RoleMaster || role == RoleAdmin || role == RoleMedia
}

func DefaultPermissions(role string) []string {
	switch role {
	case RoleMaster, RoleAdmin:
		return slices.Clone(AllPermissions)
	case RoleMedia, RoleEditor:
		return slices.Clone(MediaDefaultPermissions)
	default:
		return []string{}
	}
}

func NormalizePermissions(perms []string) []string {
	allowed := make(map[string]struct{}, len(perms))
	for _, p := range perms {
		clean := strings.TrimSpace(strings.ToLower(p))
		if clean != "" {
			allowed[clean] = struct{}{}
		}
	}
	out := make([]string, 0, len(allowed))
	for _, canonical := range AllPermissions {
		if _, ok := allowed[canonical]; ok {
			out = append(out, canonical)
		}
	}
	return out
}

func ParsePermissions(role, raw string) []string {
	if role == RoleMaster {
		return slices.Clone(AllPermissions)
	}
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return DefaultPermissions(role)
	}
	var decoded []string
	if err := json.Unmarshal([]byte(trimmed), &decoded); err == nil {
		return NormalizePermissions(decoded)
	}
	return NormalizePermissions(strings.Split(trimmed, ","))
}

func EncodePermissions(perms []string) string {
	normalized := NormalizePermissions(perms)
	b, err := json.Marshal(normalized)
	if err != nil {
		return "[]"
	}
	return string(b)
}

type User struct {
	Base
	Name            string   `gorm:"size:120;not null" json:"name"`
	Email           string   `gorm:"size:191;uniqueIndex;not null" json:"email"`
	PasswordHash    string   `gorm:"size:255;not null" json:"-"`
	Role            string   `gorm:"size:20;not null;default:media" json:"role"`
	Active          bool     `gorm:"not null;default:true" json:"active"`
	Permissions     string   `gorm:"type:text;not null;default:''" json:"-"`
	PermissionsList []string `gorm:"-" json:"permissions"`
	TokenVersion    uint     `gorm:"not null;default:1" json:"-"`
}

func (u *User) PopulatePermissions() {
	u.PermissionsList = ParsePermissions(u.Role, u.Permissions)
}

func (u *User) AfterFind(_ *gorm.DB) error {
	u.PopulatePermissions()
	return nil
}

func (u *User) EffectivePermissions() []string {
	return ParsePermissions(u.Role, u.Permissions)
}

func (u *User) HasPermission(perm string) bool {
	if u.Role == RoleMaster {
		return true
	}
	return slices.Contains(u.EffectivePermissions(), perm)
}

const (
	PostStatusDraft     = "draft"
	PostStatusPublished = "published"
)

const (
	PostTypeArticle = "article"
	PostTypePromo   = "promo"
)

// Post is a blog article (replacement for WordPress "Artikel").
type Post struct {
	Base
	Slug          string     `gorm:"size:191;uniqueIndex:idx_post_slug_locale;not null" json:"slug"`
	Locale        string     `gorm:"size:5;uniqueIndex:idx_post_slug_locale;not null;default:id" json:"locale"`
	Title         string     `gorm:"size:255;not null" json:"title"`
	Type          string     `gorm:"size:10;not null;default:article;index" json:"type"`
	Category      string     `gorm:"size:80;index" json:"category"`
	Excerpt       string     `gorm:"type:text" json:"excerpt"`
	Content       string     `gorm:"type:text" json:"content"`
	CoverURL      string     `gorm:"size:500" json:"cover_url"`
	Status        string     `gorm:"size:20;not null;default:draft;index" json:"status"`
	Views         uint       `gorm:"not null;default:0" json:"views"`
	FeaturedPromo bool       `gorm:"not null;default:false;index" json:"featured_promo"`
	PromoOrder    int        `gorm:"not null;default:0" json:"promo_order"`
	PublishedAt   *time.Time `gorm:"index" json:"published_at"`
	AuthorID      uint       `json:"author_id"`
	Author        *User      `json:"author,omitempty"`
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

// Partner adalah logo mitra di beranda dan halaman Kemitraan.
type Partner struct {
	Base
	Name      string `gorm:"size:160;not null" json:"name"`
	LogoURL   string `gorm:"size:500;not null" json:"logo_url"`
	SortOrder int    `gorm:"not null;default:0;index" json:"sort_order"`
	Active    bool   `gorm:"not null;index" json:"active"`
}

// Plan adalah paket langganan di beranda dan /harga. Bullets: satu poin per baris.
type Plan struct {
	Base
	Name        string `gorm:"size:80;not null" json:"name"`
	Featured    bool   `gorm:"not null" json:"featured"`
	Price       string `gorm:"size:40;not null" json:"price"`
	StrikePrice string `gorm:"size:40" json:"strike_price"`
	Subtitle    string `gorm:"size:200" json:"subtitle"`
	Period      string `gorm:"size:40" json:"period"`
	MonthlyEq   string `gorm:"size:120" json:"monthly_eq"`
	Bullets  string `gorm:"type:text" json:"bullets"`
	CtaLabel string `gorm:"size:60" json:"cta_label"`
	// Kolom _en dipertahankan di database sementara (belum di-drop tanpa migrasi
	// terversi), namun tidak lagi diekspos di API maupun dipakai di form CMS.
	SubtitleEn  string `gorm:"size:200" json:"-"`
	PeriodEn    string `gorm:"size:40" json:"-"`
	MonthlyEqEn string `gorm:"size:120" json:"-"`
	BulletsEn   string `gorm:"type:text" json:"-"`
	CtaLabelEn  string `gorm:"size:60" json:"-"`
	WaURL       string `gorm:"size:500" json:"wa_url"`
	SortOrder   int    `gorm:"not null;default:0;index" json:"sort_order"`
	Active      bool   `gorm:"not null;index" json:"active"`
}

// Customer adalah pelanggan yang fotonya ditampilkan di beranda (wajib sudah memberi izin).
type Customer struct {
	Base
	Name      string `gorm:"size:160;not null" json:"name"`
	City      string `gorm:"size:120" json:"city"`
	Story     string `gorm:"type:text" json:"story"`
	PhotoURL  string `gorm:"size:500;not null" json:"photo_url"`
	Consent   bool   `gorm:"not null" json:"consent"`
	SortOrder int    `gorm:"not null;default:0;index" json:"sort_order"`
	Active    bool   `gorm:"not null;index" json:"active"`
}

// All lists models for AutoMigrate.
func All() []any {
	return []any{&User{}, &Post{}, &Media{}, &ContactInquiry{}, &Comment{}, &Device{}, &Partner{}, &Plan{}, &Customer{}}
}
