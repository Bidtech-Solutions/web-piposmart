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
	token, err := m.Generate(42, "admin", 3)
	if err != nil {
		t.Fatal(err)
	}
	claims, err := m.Parse(token)
	if err != nil {
		t.Fatal(err)
	}
	if claims.UserID != 42 || claims.Role != "admin" || claims.TokenVersion != 3 {
		t.Fatalf("unexpected claims: %+v", claims)
	}

	other := NewJWTManager("another-secret-that-is-long-enough-12", time.Minute)
	if _, err := other.Parse(token); err == nil {
		t.Fatal("expected token signed with another secret to fail")
	}
}

func TestLoginLimiter(t *testing.T) {
	now := time.Date(2026, 12, 9, 10, 0, 0, 0, time.UTC)
	l := NewLoginLimiter(5, 15*time.Minute)
	l.nowFunc = func() time.Time { return now }

	key := "127.0.0.1|admin@piposmart.local"
	for i := 0; i < 5; i++ {
		ok, _ := l.Allow(key)
		if !ok {
			t.Fatalf("attempt %d should be allowed", i+1)
		}
		l.RecordFailure(key)
	}

	if ok, retry := l.Allow(key); ok || retry <= 0 {
		t.Fatalf("6th attempt should be blocked with positive retry, got ok=%v retry=%v", ok, retry)
	}

	// Reset unblocks immediately (e.g. after successful login).
	l.Reset(key)
	if ok, _ := l.Allow(key); !ok {
		t.Fatal("expected key to be allowed after Reset")
	}

	// Window expiration unblocks automatically.
	for i := 0; i < 5; i++ {
		l.RecordFailure(key)
	}
	now = now.Add(16 * time.Minute)
	if ok, _ := l.Allow(key); !ok {
		t.Fatal("expected key to be allowed after window expires")
	}
}
