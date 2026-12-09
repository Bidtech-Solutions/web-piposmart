package handlers

import (
	"strings"
	"testing"
)

func TestSanitizeArticleHTML(t *testing.T) {
	t.Run("strips scripts, event handlers, and javascript urls", func(t *testing.T) {
		raw := `<h2>Judul</h2><p onclick="alert(1)">Halo <a href="javascript:alert(2)">klik</a></p><script>evil()</script><iframe src="https://evil.test"></iframe><img src="/api/v1/media/uploads/a.webp" onerror="hack()" alt="foto">`
		got := sanitizeArticleHTML(raw)

		forbidden := []string{"<script", "evil()", "<iframe", "onclick", "onerror", "javascript:"}
		for _, bad := range forbidden {
			if strings.Contains(strings.ToLower(got), bad) {
				t.Errorf("sanitized HTML still contains %q: %s", bad, got)
			}
		}
		required := []string{"<h2>Judul</h2>", `<img src="/api/v1/media/uploads/a.webp" alt="foto"/>`, "Halo"}
		for _, want := range required {
			if !strings.Contains(got, want) {
				t.Errorf("sanitized HTML missing %q: %s", want, got)
			}
		}
	})

	t.Run("keeps safe formatting and adds rel to blank links", func(t *testing.T) {
		raw := `<p><strong>Bold</strong> &amp; <em>italic</em></p><ul><li>Item 1</li></ul><a href="https://piposmart.com" target="_blank">Web</a>`
		got := sanitizeArticleHTML(raw)

		if !strings.Contains(got, `rel="noopener noreferrer"`) {
			t.Errorf("expected rel=noopener noreferrer on target=_blank link: %s", got)
		}
		if !strings.Contains(got, "<strong>Bold</strong>") || !strings.Contains(got, "<li>Item 1</li>") {
			t.Errorf("safe markup lost: %s", got)
		}
	})
}
