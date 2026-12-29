// Package hub serves the shared Quỷ Xá halls over same-origin WebSockets.
package hub

import (
	"container/list"
	"context"
	"encoding/binary"
	"encoding/json"
	"io"
	"net/http"
	"strings"
	"sync"
	"sync/atomic"
	"time"
	"unicode"
	"unicode/utf8"

	"github.com/gorilla/websocket"
)

type counters struct {
	players, rooms, snapshots, slow, rejected atomic.Int64
}

type Hub struct {
	mu                   sync.Mutex
	free                 list.List
	size                 int
	nextPlayer, nextRoom uint64
	stats                counters
	capacity             chan struct{}
	ctx                  context.Context
	stop                 context.CancelFunc
	upgrade              websocket.Upgrader
}

func New(roomSize, maxConnections int) *Hub {
	if roomSize < 1 || roomSize > len(Hall.Spawns) || maxConnections < 1 {
		panic("invalid room size or connection limit")
	}
	ctx, stop := context.WithCancel(context.Background())
	return &Hub{
		size: roomSize, capacity: make(chan struct{}, maxConnections), ctx: ctx, stop: stop,
		upgrade: websocket.Upgrader{HandshakeTimeout: 5 * time.Second, ReadBufferSize: 512,
			WriteBufferSize: 1024, WriteBufferPool: &sync.Pool{}},
	}
}

func (h *Hub) Close() { h.stop() }

func (h *Hub) Stats(w http.ResponseWriter, _ *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	json.NewEncoder(w).Encode(map[string]int64{
		"connections": int64(len(h.capacity)), "capacity": int64(cap(h.capacity)),
		"players": h.stats.players.Load(), "rooms": h.stats.rooms.Load(),
		"snapshots": h.stats.snapshots.Load(), "slowConsumers": h.stats.slow.Load(),
		"rejected": h.stats.rejected.Load(),
	})
}

func validName(s string) bool {
	if !utf8.ValidString(s) || utf8.RuneCountInString(s) > 32 {
		return false
	}
	visible := false
	for _, c := range s {
		if unicode.Is(unicode.C, c) {
			return false
		}
		if !unicode.IsSpace(c) && !unicode.IsMark(c) {
			visible = true
		}
	}
	return visible
}

const (
	writeTimeout = 4 * time.Second
	pongTimeout  = 45 * time.Second
)

func (h *Hub) ServeHTTP(w http.ResponseWriter, req *http.Request) {
	if h.ctx.Err() != nil {
		http.Error(w, "draining", http.StatusServiceUnavailable)
		return
	}
	select {
	case h.capacity <- struct{}{}:
		defer func() { <-h.capacity }()
	default:
		h.stats.rejected.Add(1)
		w.Header().Set("Retry-After", "5")
		http.Error(w, "busy", http.StatusServiceUnavailable)
		return
	}
	conn, err := h.upgrade.Upgrade(w, req, nil)
	if err != nil {
		return
	}
	defer conn.Close()
	// Shutdown also closes hijacked connections waiting for their first message.
	cancel := context.AfterFunc(h.ctx, func() { conn.Close() })
	defer cancel()
	conn.SetReadLimit(512)
	conn.SetReadDeadline(time.Now().Add(5 * time.Second))
	var hello struct {
		Version int    `json:"version"`
		Name    string `json:"name"`
	}
	kind, data, err := conn.ReadMessage()
	if err != nil || kind != websocket.TextMessage || !utf8.Valid(data) || json.Unmarshal(data, &hello) != nil || hello.Version != 1 || !validName(hello.Name) {
		conn.WriteControl(websocket.CloseMessage, websocket.FormatCloseMessage(websocket.ClosePolicyViolation, "invalid hello"), time.Now().Add(writeTimeout))
		return
	}
	r, p := h.join(strings.TrimSpace(hello.Name))
	defer h.leave(r, p)
	conn.SetWriteDeadline(time.Now().Add(writeTimeout))
	if err := conn.WriteJSON(map[string]any{"room": r.id, "slot": p.Slot, "capacity": h.size, "version": 1}); err != nil {
		return
	}
	conn.SetReadLimit(commandSize)
	conn.SetReadDeadline(time.Now().Add(pongTimeout))
	conn.SetPongHandler(func(string) error {
		return conn.SetReadDeadline(time.Now().Add(pongTimeout))
	})
	done := make(chan struct{})
	defer close(done)
	go writeLoop(conn, p, done)
	// Every accepted input must be consecutive, including uint16 wrap-around.
	var seq uint16
	var packet [commandSize]byte
	le := binary.LittleEndian
	for {
		kind, reader, err := conn.NextReader()
		if err != nil || kind != websocket.BinaryMessage {
			return
		}
		// A fixed buffer avoids allocating a ReadAll buffer on every key event.
		// SetReadLimit rejects oversized messages, including fragmented ones.
		if _, err := io.ReadFull(reader, packet[:]); err != nil {
			return
		}
		seq++
		if le.Uint16(packet[:]) != seq {
			return
		}
		input := command{seq, int8(packet[2]), int8(packet[3]), int16(le.Uint16(packet[4:]))}
		select {
		case p.inputs <- input:
		default:
			h.stats.rejected.Add(1)
			return
		}
	}
}

func writeLoop(conn *websocket.Conn, p *player, done <-chan struct{}) {
	defer conn.Close()
	ping := time.NewTicker(18 * time.Second)
	defer ping.Stop()
	for {
		select {
		case <-done:
			return
		case <-p.stop:
			return
		case <-ping.C:
			if err := conn.WriteControl(websocket.PingMessage, nil, time.Now().Add(writeTimeout)); err != nil {
				return
			}
		case f := <-p.out:
			conn.SetWriteDeadline(time.Now().Add(writeTimeout))
			if f.roster != nil && conn.WriteMessage(websocket.TextMessage, f.roster) != nil {
				return
			}
			if conn.WriteMessage(websocket.BinaryMessage, f.state) != nil {
				return
			}
		}
	}
}
