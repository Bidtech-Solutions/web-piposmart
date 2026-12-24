package handlers

import (
	"testing"

	"github.com/bidtech-solutions/web-piposmart/backend/internal/models"
)

func TestNormalizeContent(t *testing.T) {
	if err := normalizePartner(&models.Partner{Name: "Anzu", LogoURL: "/assets/anzu.webp"}); err != nil {
		t.Fatalf("valid partner rejected: %v", err)
	}
	if normalizePartner(&models.Partner{Name: "Anzu", LogoURL: "javascript:alert(1)"}) == nil {
		t.Fatal("unsafe logo url accepted")
	}
	if normalizePlan(&models.Plan{Name: "Pro"}) == nil {
		t.Fatal("plan without price accepted")
	}
	customer := models.Customer{Name: "Laundry A", PhotoURL: "/assets/a.webp", Active: true}
	if normalizeCustomer(&customer) == nil {
		t.Fatal("active customer without consent accepted")
	}
	customer.Consent = true
	if err := normalizeCustomer(&customer); err != nil {
		t.Fatalf("consenting customer rejected: %v", err)
	}
}
