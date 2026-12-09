package handlers

import "testing"

func TestNormalizeDevice(t *testing.T) {
	t.Run("accepts valid device and defaults active true", func(t *testing.T) {
		dev, err := normalizeDevice(deviceRequest{
			Name:      "  POS Android  ",
			Category:  "POS",
			Price:     3600000,
			ImageURL:  "/api/v1/media/uploads/2026/12/pos.webp",
			SortOrder: 1,
		})
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if dev.Name != "POS Android" || !dev.Active || dev.Price != 3600000 {
			t.Fatalf("unexpected device: %+v", dev)
		}
	})

	t.Run("rejects negative price", func(t *testing.T) {
		_, err := normalizeDevice(deviceRequest{Name: "Printer", Price: -100})
		if err == nil {
			t.Fatal("expected error for negative price")
		}
	})

	t.Run("rejects unsafe image url", func(t *testing.T) {
		_, err := normalizeDevice(deviceRequest{Name: "Printer", Price: 1000, ImageURL: "javascript:alert(1)"})
		if err == nil {
			t.Fatal("expected error for unsafe image_url")
		}
	})
}
