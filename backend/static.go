package main

import (
	"bytes"
	"compress/gzip"
	"log"
	"mime"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"
)

type compressedAsset struct {
	data     []byte
	modified time.Time
}

// Compress Vite's content-hashed text assets once at startup. Keep the original
// files available for range requests and clients without gzip.
func staticSite(root string) http.Handler {
	assets := make(map[string]compressedAsset)
	files, _ := filepath.Glob(filepath.Join(root, "assets", "*"))
	for _, file := range files {
		ext := filepath.Ext(file)
		if ext != ".js" && ext != ".css" {
			continue
		}
		info, err := os.Stat(file)
		if err != nil {
			continue
		}
		data, err := os.ReadFile(file)
		if err != nil {
			log.Print(err)
			continue
		}
		var buf bytes.Buffer
		compressor := gzip.NewWriter(&buf)
		compressor.Write(data)
		compressor.Close()
		assets["/assets/"+filepath.Base(file)] = compressedAsset{buf.Bytes(), info.ModTime()}
	}
	plain := http.FileServer(http.Dir(root))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		path := r.URL.Path
		if strings.HasSuffix(path, "/") && path != "/" {
			http.NotFound(w, r)
			return
		}
		if strings.HasPrefix(path, "/assets/") {
			w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
		} else {
			w.Header().Set("Cache-Control", "no-cache")
		}
		if asset, ok := assets[path]; ok {
			w.Header().Set("Vary", "Accept-Encoding")
			if r.Header.Get("Range") == "" && acceptsGzip(r.Header.Get("Accept-Encoding")) {
				w.Header().Set("Content-Encoding", "gzip")
				w.Header().Set("Content-Type", mime.TypeByExtension(filepath.Ext(path)))
				http.ServeContent(w, r, path, asset.modified, bytes.NewReader(asset.data))
				return
			}
		}
		plain.ServeHTTP(w, r)
	})
}

func acceptsGzip(header string) bool {
	for _, item := range strings.Split(header, ",") {
		if strings.EqualFold(strings.TrimSpace(item), "gzip") {
			return true
		}
	}
	return false
}
