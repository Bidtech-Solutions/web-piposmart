package handlers

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"

	"github.com/bidtech-solutions/web-piposmart/backend/internal/models"
)

func TestNormalizeInquiry(t *testing.T) {
	t.Run("defaults source and trims fields", func(t *testing.T) {
		inq, errMsg := normalizeInquiry(inquiryRequest{
			Name:    "  Budi Santoso  ",
			Email:   "  BUDI@Example.COM ",
			Message: "  Tertarik jadi mitra  ",
		})
		if errMsg != "" {
			t.Fatalf("expected no error, got %q", errMsg)
		}
		if inq.Source != models.InquirySourcePartnership {
			t.Fatalf("expected source %q, got %q", models.InquirySourcePartnership, inq.Source)
		}
		if inq.Name != "Budi Santoso" || inq.Email != "budi@example.com" || inq.Message != "Tertarik jadi mitra" {
			t.Fatalf("unexpected normalized inquiry: %+v", inq)
		}
	})

	t.Run("rejects invalid email", func(t *testing.T) {
		cases := []string{"", "   ", "not-an-email", "user@localhost", "Name <a@b.com>"}
		for _, email := range cases {
			if _, errMsg := normalizeInquiry(inquiryRequest{Email: email}); errMsg == "" {
				t.Errorf("expected error for email %q", email)
			}
		}
	})

	t.Run("rejects unknown source", func(t *testing.T) {
		if _, errMsg := normalizeInquiry(inquiryRequest{Source: "spam", Email: "a@b.com"}); errMsg == "" {
			t.Fatalf("expected error for unknown source")
		}
	})

	t.Run("rejects oversized fields", func(t *testing.T) {
		if _, errMsg := normalizeInquiry(inquiryRequest{Name: strings.Repeat("a", 121), Email: "a@b.com"}); errMsg == "" {
			t.Fatalf("expected error for oversized name")
		}
		if _, errMsg := normalizeInquiry(inquiryRequest{Message: strings.Repeat("a", 5001), Email: "a@b.com"}); errMsg == "" {
			t.Fatalf("expected error for oversized message")
		}
	})
}

func TestCreateInquiryValidationError(t *testing.T) {
	gin.SetMode(gin.TestMode)
	h := &Handler{}

	body := bytes.NewBufferString(`{"name":"Budi","email":"invalid"}`)
	req := httptest.NewRequest(http.MethodPost, "/api/v1/inquiries", body)
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	c, _ := gin.CreateTestContext(w)
	c.Request = req

	h.CreateInquiry(c)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d", w.Code)
	}
	var resp map[string]string
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("invalid json response: %v", err)
	}
	if resp["error"] == "" {
		t.Fatalf("expected error field in response, got %v", resp)
	}
}
