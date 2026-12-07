package auth

import (
	"testing"
	"time"
)

func TestPasswordHash(t *testing.T) {
	hash, err := HashPassword("rahasia123")
	if err != nil {
		t.Fatal(err)
	}
	if !CheckPassword(hash, "rahasia123") {
		t.Fatal("expected password to match")
	}
	if CheckPassword(hash, "salah") {
		t.Fatal("expected wrong password to fail")
	}
}

func TestJWTRoundTrip(t *testing.T) {
	m := NewJWTManager("test-secret-that-is-long-enough-123456", time.Minute)
	token, err := m.Generate(42, "admin")
	if err != nil {
		t.Fatal(err)
	}
	claims, err := m.Parse(token)
	if err != nil {
		t.Fatal(err)
	}
	if claims.UserID != 42 || claims.Role != "admin" {
		t.Fatalf("unexpected claims: %+v", claims)
	}

	other := NewJWTManager("another-secret-that-is-long-enough-12", time.Minute)
	if _, err := other.Parse(token); err == nil {
		t.Fatal("expected token signed with another secret to fail")
	}
}
