package hub

import (
	"encoding/binary"
	"encoding/json"
	"math"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/gorilla/websocket"
)

type welcome struct {
	Room uint64
	Slot int
}

func joinTest(t *testing.T, url, name string) (*websocket.Conn, welcome) {
	t.Helper()
	c, _, err := websocket.DefaultDialer.Dial(url, nil)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { c.Close() })
	c.SetReadDeadline(time.Now().Add(3 * time.Second))
	if err = c.WriteJSON(map[string]any{"version": 1, "name": name}); err != nil {
		t.Fatal(err)
	}
	var w welcome
	if err = c.ReadJSON(&w); err != nil {
		t.Fatal(err)
	}
	return c, w
}
func readFrame(t *testing.T, c *websocket.Conn) (int, []byte) {
	t.Helper()
	typ, msg, err := c.ReadMessage()
	if err != nil {
		t.Fatal(err)
	}
	return typ, msg
}
func roster(t *testing.T, c *websocket.Conn, count int) []player {
	t.Helper()
	for {
		typ, msg := readFrame(t, c)
		if typ != websocket.TextMessage {
			continue
		}
		var members []player
		if err := json.Unmarshal(msg, &members); err != nil {
			t.Fatal(err)
		}
		if len(members) == count {
			return members
		}
	}
}
func TestSharedHall(t *testing.T) {
	h := New(2, 3)
	s := httptest.NewServer(h)
	defer s.Close()
	defer h.Close()
	url := "ws" + s.URL[4:]
	a, wa := joinTest(t, url, "An")
	b, wb := joinTest(t, url, "Ngọc Trâm")
	c, wc := joinTest(t, url, "Hà")
	if wa.Room != wb.Room || wa.Slot == wb.Slot || wa.Room == wc.Room {
		t.Fatal(wa, wb, wc)
	}
	if members := roster(t, a, 2); members[1].Name != "Ngọc Trâm" {
		t.Fatal(members)
	}
	if members := roster(t, c, 1); members[0].Name != "Hà" {
		t.Fatal(members)
	}
	if _, res, err := websocket.DefaultDialer.Dial(url, nil); err == nil || res == nil || res.StatusCode != 503 {
		t.Fatal("missing admission limit", err)
	}
	if err := b.WriteMessage(websocket.BinaryMessage, []byte{1, 0, 127, 0, 7, 0}); err != nil {
		t.Fatal(err)
	}
	for {
		typ, data := readFrame(t, a)
		if typ != websocket.BinaryMessage || len(data) != recordSize*2 {
			t.Fatal("bad snapshot")
		}
		other := data[recordSize:]
		le := binary.LittleEndian
		if le.Uint16(other[1:]) == 0 {
			continue
		}
		spawn := Hall.Spawns[wb.Slot]
		wantX := int16(math.Round(1000 * (spawn[0] + Hall.Run*Step().Seconds())))
		wantZ := int16(math.Round(1000 * spawn[1]))
		if other[0] != 1 || int16(le.Uint16(other[3:])) != wantX || int16(le.Uint16(other[5:])) != wantZ || le.Uint16(other[7:]) != 7 {
			t.Fatalf("wrong movement %v", other)
		}
		break
	}
	b.Close()
	roster(t, a, 1)
	_, wd := joinTest(t, url, "Mai")
	if wd != wb {
		t.Fatal("slot was not reused", wd)
	}
	if m := roster(t, a, 2); m[1].Name != "Mai" {
		t.Fatal(m)
	}
	h.Close()
	for deadline := time.Now().Add(time.Second); len(h.capacity) > 0 && time.Now().Before(deadline); {
		time.Sleep(time.Millisecond)
	}
	if len(h.capacity) != 0 || h.stats.players.Load() != 0 || h.stats.rooms.Load() != 0 {
		t.Fatal("leaked connections")
	}
}
func TestInvalidClient(t *testing.T) {
	h := New(2, 4)
	s := httptest.NewServer(h)
	defer s.Close()
	defer h.Close()
	url := "ws" + s.URL[4:]
	if _, res, err := websocket.DefaultDialer.Dial(url, http.Header{"Origin": {"https://elsewhere.invalid"}}); err == nil || res.StatusCode != 403 {
		t.Fatal("accepted foreign origin")
	}
	for _, name := range []string{"", "     ", "\u202E", strings.Repeat("a", 33)} {
		c, _, err := websocket.DefaultDialer.Dial(url, nil)
		if err != nil {
			t.Fatal(err)
		}
		c.SetReadDeadline(time.Now().Add(time.Second))
		c.WriteJSON(map[string]any{"name": name, "version": 1})
		if _, _, err := c.ReadMessage(); !websocket.IsCloseError(err, websocket.ClosePolicyViolation) {
			t.Fatal("name accepted", name, err)
		}
		c.Close()
	}
	for _, bad := range [][]byte{{1}, {2, 0, 1, 1, 0, 0}, {1, 0, 0, 0, 0, 0, 0}} {
		c, _ := joinTest(t, url, "Bình")
		c.WriteMessage(websocket.BinaryMessage, bad)
		for {
			if _, _, err := c.ReadMessage(); err != nil {
				if timeout, ok := err.(interface{ Timeout() bool }); ok && timeout.Timeout() {
					t.Fatal("bad packet ignored")
				}
				break
			}
		}
	}
}
func TestTickBudget(t *testing.T) {
	r := &room{slots: make([]*player, 2), count: 2, changed: true}
	var stats counters
	slow := &player{out: make(chan frame, 1), stop: make(chan struct{})}
	fast := &player{out: make(chan frame, 4), inputs: make(chan command, 8), z: 7.5}
	r.slots[0] = slow
	r.slots[1] = fast
	r.tick(&stats)
	r.tick(&stats)
	if len(fast.out) != 1 {
		t.Fatal("idle rooms must not broadcast")
	}
	for i := 1; i <= 8; i++ {
		fast.inputs <- command{seq: uint16(i), dx: 127, dz: 127}
	}
	r.tick(&stats)
	if !slow.stopped || stats.slow.Load() != 1 || len(fast.out) != 2 {
		t.Fatal("backpressure failed")
	}
	if fast.ack != 2 || math.Abs(math.Hypot(fast.x, fast.z-7.5)-.45) > 1e-6 {
		t.Fatal("speed budget exceeded")
	}
}
func TestHallBounds(t *testing.T) {
	h := Hall
	for _, s := range h.Spawns {
		for _, w := range walls {
			if s[0] > w.left && s[0] < w.right && s[1] > w.front && s[1] < w.back {
				t.Fatal("spawn in solid", s, w)
			}
		}
		if x, z := Move(s[0], s[1], 0, 0); x != s[0] || z != s[1] {
			t.Fatal("invalid spawn", s)
		}
	}
	if x, z := Move(h.MaxX, h.MinZ, 127, -127); x != h.MaxX || z != h.MinZ {
		t.Fatal(x, z)
	}
	if x, z := Move(h.MaxX-.21, h.Flights[1].To, 127, -127); x != 5.385 || z != h.Flights[1].To {
		t.Fatal(x, z)
	}
}
