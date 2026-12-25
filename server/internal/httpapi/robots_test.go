package httpapi

import (
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"tilework/internal/config"
)

// A private office must stay out of search engines (its URL may carry an invite token); the public
// demo may be listed. Both answer a real robots.txt instead of the app's HTML.
func TestSearchEngineVisibility(t *testing.T) {
	dir := t.TempDir()
	if err := os.WriteFile(filepath.Join(dir, "index.html"), []byte("<!doctype html><title>Tilework</title>"), 0o600); err != nil {
		t.Fatal(err)
	}
	for _, tc := range []struct {
		name string
		demo bool
		want string
	}{{"private office", false, "noindex"}, {"public demo", true, ""}} {
		t.Run(tc.name, func(t *testing.T) {
			r := newRig(t, func(c *config.Config) { c.Env, c.Demo, c.StaticDir = "production", tc.demo, dir })
			get := func(path string) *httptest.ResponseRecorder {
				w := httptest.NewRecorder()
				r.srv.Handler().ServeHTTP(w, httptest.NewRequest(http.MethodGet, path, nil))
				return w
			}
			for _, path := range []string{"/", "/?invite=token"} {
				if got := get(path).Header().Get("X-Robots-Tag"); got != tc.want {
					t.Errorf("X-Robots-Tag on %s = %q, want %q", path, got, tc.want)
				}
			}
			w := get("/robots.txt")
			if ct := w.Header().Get("Content-Type"); !strings.HasPrefix(ct, "text/plain") {
				t.Errorf("robots.txt content type = %q", ct)
			}
			// Crawling stays allowed: a crawler that cannot fetch the page never sees noindex.
			if body := w.Body.String(); !strings.Contains(body, "User-agent: *") || strings.Contains(body, "Disallow: /\n") {
				t.Errorf("robots.txt = %q", body)
			}
		})
	}
}
