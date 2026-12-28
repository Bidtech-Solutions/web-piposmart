package handlers

import (
	"slices"
	"testing"

	"github.com/bidtech-solutions/web-piposmart/backend/internal/models"
)

func TestUserValidationHelpers(t *testing.T) {
	if name, msg := normalizeUserName("  Sinta Media  "); msg != "" || name != "Sinta Media" {
		t.Fatalf("expected valid name, got name=%q msg=%q", name, msg)
	}
	if _, msg := normalizeUserName("   "); msg == "" {
		t.Fatal("expected error for blank name")
	}

	if email, msg := normalizeUserEmail("  MEDIA@Piposmart.COM "); msg != "" || email != "media@piposmart.com" {
		t.Fatalf("expected normalized email, got email=%q msg=%q", email, msg)
	}
	if _, msg := normalizeUserEmail("bukan-email"); msg == "" {
		t.Fatal("expected error for invalid email")
	}

	for _, r := range []string{"master", "admin", "media"} {
		if got, msg := validateUserRole(r); msg != "" || got != r {
			t.Fatalf("expected role %q to be valid, got %q (%q)", r, got, msg)
		}
	}
	if _, msg := validateUserRole("editor"); msg == "" {
		t.Fatal("expected legacy role editor not to be assignable directly")
	}

	if msg := validateUserPassword("1234567"); msg == "" {
		t.Fatal("expected short password rejection")
	}
	if msg := validateUserPassword("rahasia123"); msg != "" {
		t.Fatalf("expected valid password, got %q", msg)
	}
}

func TestPermissionsPresetsAndEncoding(t *testing.T) {
	mediaDefault := models.DefaultPermissions(models.RoleMedia)
	wantMedia := []string{models.PermArtikel, models.PermPromo, models.PermMedia, models.PermKomentar}
	if !slices.Equal(mediaDefault, wantMedia) {
		t.Fatalf("unexpected media defaults: got %v want %v", mediaDefault, wantMedia)
	}

	adminDefault := models.DefaultPermissions(models.RoleAdmin)
	if !slices.Equal(adminDefault, models.AllPermissions) {
		t.Fatalf("unexpected admin defaults: got %v want %v", adminDefault, models.AllPermissions)
	}

	// Empty string uses role default; explicit "[]" stays empty (revoked all).
	if got := models.ParsePermissions(models.RoleMedia, ""); !slices.Equal(got, wantMedia) {
		t.Fatalf("expected media fallback defaults on empty raw, got %v", got)
	}
	if got := models.ParsePermissions(models.RoleMedia, "[]"); len(got) != 0 {
		t.Fatalf("expected explicit empty array to keep 0 permissions, got %v", got)
	}

	// Master always retains all permissions regardless of stored string.
	if got := models.ParsePermissions(models.RoleMaster, "[]"); !slices.Equal(got, models.AllPermissions) {
		t.Fatalf("expected master to keep all permissions, got %v", got)
	}

	// resolveEncodedPermissions encodes empty slice explicitly as "[]".
	empty := []string{}
	if encoded := resolveEncodedPermissions(models.RoleMedia, &empty); encoded != "[]" {
		t.Fatalf("expected explicit empty json array, got %q", encoded)
	}

	// Check User.HasPermission behavior.
	mediaUser := models.User{Role: models.RoleMedia, Permissions: `["artikel","promo","komentar"]`}
	if !mediaUser.HasPermission(models.PermKomentar) || !mediaUser.HasPermission(models.PermPromo) {
		t.Fatal("expected media user to have komentar and promo")
	}
	if mediaUser.HasPermission(models.PermMedia) || mediaUser.HasPermission(models.PermMitra) {
		t.Fatal("expected media user not to have revoked media or mitra permissions")
	}
}

func TestPermForPostType(t *testing.T) {
	if permForPostType(models.PostTypePromo) != models.PermPromo {
		t.Fatal("expected promo type to map to PermPromo")
	}
	if permForPostType(models.PostTypeArticle) != models.PermArtikel {
		t.Fatal("expected article type to map to PermArtikel")
	}
	if permForPostType("") != models.PermArtikel {
		t.Fatal("expected empty post type to map to PermArtikel")
	}
}

func TestNormalizeProfileUpdate(t *testing.T) {
	name := "  Admin Baru  "
	gotName, wantsPw, msg := normalizeProfileUpdate(updateMeRequest{Name: &name}, "Lama")
	if msg != "" || wantsPw || gotName != "Admin Baru" {
		t.Fatalf("unexpected name-only update result: name=%q wantsPw=%v msg=%q", gotName, wantsPw, msg)
	}

	if _, _, msg := normalizeProfileUpdate(updateMeRequest{NewPassword: "password123"}, "Lama"); msg == "" {
		t.Fatal("expected error when current_password is missing")
	}

	if _, _, msg := normalizeProfileUpdate(updateMeRequest{CurrentPassword: "old", NewPassword: "short"}, "Lama"); msg == "" {
		t.Fatal("expected error when new_password is too short")
	}

	gotName, wantsPw, msg = normalizeProfileUpdate(updateMeRequest{
		CurrentPassword: "oldpassword",
		NewPassword:     "newpassword123",
	}, "Lama")
	if msg != "" || !wantsPw || gotName != "Lama" {
		t.Fatalf("expected valid password update, got name=%q wantsPw=%v msg=%q", gotName, wantsPw, msg)
	}
}
