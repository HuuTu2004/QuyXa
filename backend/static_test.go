package main

import (
	"compress/gzip"
	"io"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
)

func TestStaticAssets(t *testing.T) {
	dir := t.TempDir()
	if err := os.Mkdir(filepath.Join(dir, "assets"), 0755); err != nil {
		t.Fatal(err)
	}
	const body = "console.log('Quỷ Xá')"
	if err := os.WriteFile(filepath.Join(dir, "assets", "hall.js"), []byte(body), 0644); err != nil {
		t.Fatal(err)
	}
	site := staticSite(dir)
	for _, header := range []string{"gzip, br", "gzip;q=0", "identity"} {
		w := httptest.NewRecorder()
		r := httptest.NewRequest("GET", "/assets/hall.js", nil)
		r.Header.Set("Accept-Encoding", header)
		site.ServeHTTP(w, r)
		if w.Code != 200 || w.Header().Get("Vary") != "Accept-Encoding" {
			t.Fatal(w.Code, w.Header())
		}
		var data io.Reader = w.Body
		if header == "gzip, br" {
			if w.Header().Get("Content-Encoding") != "gzip" {
				t.Fatal("missing encoding")
			}
			z, err := gzip.NewReader(w.Body)
			if err != nil {
				t.Fatal(err)
			}
			defer z.Close()
			data = z
		}
		got, err := io.ReadAll(data)
		if err != nil || string(got) != body {
			t.Fatal("bad response", err)
		}
	}
}
