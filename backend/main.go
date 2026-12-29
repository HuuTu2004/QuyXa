// Run from backend/ with go run .
package main

import (
	"context"
	"flag"
	"log"
	"net"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"quyxa/hub"
)

func main() {
	addr := flag.String("addr", "127.0.0.1:8080", "HTTP listen address")
	dir := flag.String("static", "../frontend/dist", "built site directory")
	size := flag.Int("room-size", len(hub.Hall.Spawns), "players per hall")
	limit := flag.Int("max-connections", 4096, "concurrent WebSocket limit including handshakes")
	flag.Parse()
	if *size < 1 || *size > len(hub.Hall.Spawns) || *limit < 1 {
		log.Fatal("invalid room size or connection limit")
	}
	halls := hub.New(*size, *limit)
	mux := http.NewServeMux()
	mux.Handle("GET /ws", halls)
	mux.HandleFunc("GET /api/stats", halls.Stats)
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, _ *http.Request) { w.Write([]byte("ok\n")) })
	mux.Handle("GET /", staticSite(*dir))
	server := &http.Server{Addr: *addr, Handler: mux, ReadHeaderTimeout: 5 * time.Second,
		IdleTimeout: 60 * time.Second, WriteTimeout: 30 * time.Second, MaxHeaderBytes: 16 << 10}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	drained := make(chan struct{})
	go func() {
		<-ctx.Done()
		halls.Close()
		wait, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		if err := server.Shutdown(wait); err != nil {
			log.Print(err)
		}
		close(drained)
	}()
	listener, err := net.Listen("tcp", *addr)
	if err != nil {
		log.Fatal(err)
	}
	log.Printf("Quỷ Xá at http://%s (room size %d, max %d connections)", listener.Addr(), *size, *limit)
	if err := server.Serve(listener); err != http.ErrServerClosed {
		log.Fatal(err)
	}
	<-drained
}
