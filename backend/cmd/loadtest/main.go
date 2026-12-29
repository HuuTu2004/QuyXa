// Drive real WebSockets against an isolated local Go server. The latency sample
// is from sending an input to receiving the first snapshot that includes it.
package main

import (
	"encoding/binary"
	"flag"
	"fmt"
	"github.com/gorilla/websocket"
	"log"
	"net/http/httptest"
	"os"
	"sort"
	"sync"
	"time"

	"quyxa/hub"
)

type result struct {
	room  int
	err   error
	bytes int
	times []time.Duration
}

func play(url string, id, n int, ready *sync.WaitGroup, start <-chan struct{}) (result result) {
	waiting := true
	defer func() {
		if waiting {
			ready.Done()
		}
	}()
	c, _, err := websocket.DefaultDialer.Dial(url, nil)
	if err != nil {
		result.err = err
		return
	}
	defer c.Close()
	c.SetReadDeadline(time.Now().Add(15 * time.Second))
	var hello struct{ Room, Slot int }
	if err = c.WriteJSON(map[string]any{"name": fmt.Sprintf("Khách %d", id), "version": 1}); err == nil {
		err = c.ReadJSON(&hello)
	}
	if err != nil {
		result.err = err
		return
	}
	result.room = hello.Room
	waiting = false
	ready.Done()
	<-start
	c.SetReadDeadline(time.Now().Add(time.Duration(n)*hub.Step() + 3*time.Second))
	stamps := make(chan time.Time, n)
	stop := make(chan struct{})
	defer close(stop)
	go func() {
		time.Sleep(time.Duration(id%50) * time.Millisecond)
		ticks := time.NewTicker(hub.Step())
		defer ticks.Stop()
		buf := make([]byte, 6)
		for seq := 1; seq <= n; seq++ {
			select {
			case <-stop:
				return
			case <-ticks.C:
				binary.LittleEndian.PutUint16(buf, uint16(seq))
				buf[2] = byte([]int8{100, -100}[(id+seq/20)%2])
				buf[3] = byte([]int8{55, -55}[(id+seq/25)%2])
				binary.LittleEndian.PutUint16(buf[4:], uint16(seq*62))
				stamps <- time.Now()
				if c.WriteMessage(websocket.BinaryMessage, buf) != nil {
					c.Close()
					return
				}
			}
		}
	}()
	for len(result.times) < n {
		kind, msg, err := c.ReadMessage()
		if err != nil {
			result.err = err
			return
		}
		if kind != websocket.BinaryMessage {
			continue
		}
		result.bytes += len(msg)
		for i := 0; i+9 <= len(msg); i += 9 {
			if int(msg[i]) != hello.Slot {
				continue
			}
			now := time.Now()
			ack := int(binary.LittleEndian.Uint16(msg[i+1:]))
			for len(result.times) < ack {
				result.times = append(result.times, now.Sub(<-stamps))
			}
			break
		}
	}
	return
}

func main() {
	clients := flag.Int("clients", 1000, "number of local clients")
	duration := flag.Duration("duration", 10*time.Second, "active duration (1s to 30m)")
	flag.Parse()
	if *clients < 1 || *duration < time.Second || *duration > 30*time.Minute {
		log.Fatal("invalid test parameters")
	}
	h := hub.New(len(hub.Hall.Spawns), *clients)
	s := httptest.NewServer(h)
	defer s.Close()
	defer h.Close()
	n := int(*duration / hub.Step())
	results := make(chan result, *clients)
	ready := new(sync.WaitGroup)
	ready.Add(*clients)
	start := make(chan struct{})
	begin := time.Now()
	for i := 0; i < *clients; i++ {
		go func() { results <- play("ws"+s.URL[4:]+"/ws", i, n, ready, start) }()
		if i%50 == 49 {
			time.Sleep(5 * time.Millisecond)
		}
	}
	ready.Wait()
	fmt.Printf("Join phase %v\n", time.Since(begin).Round(time.Millisecond))
	close(start)
	var samples []time.Duration
	var failed, total int
	rooms := map[int]bool{}
	for range *clients {
		r := <-results
		if r.err != nil {
			failed++
			if failed <= 3 {
				log.Print(r.err)
			}
		}
		if r.room != 0 {
			rooms[r.room] = true
		}
		samples = append(samples, r.times...)
		total += r.bytes
	}
	fmt.Printf("%d clients, %d rooms, %d failures, %d/%d inputs acknowledged, %.1f MiB of snapshot payload\n", *clients, len(rooms), failed, len(samples), *clients*n, float64(total)/(1<<20))
	if len(samples) > 0 {
		sort.Slice(samples, func(i, j int) bool { return samples[i] < samples[j] })
		for _, p := range []int{50, 95, 99} {
			fmt.Printf("p%d = %v\n", p, samples[(len(samples)-1)*p/100].Round(time.Millisecond))
		}
	}
	if failed != 0 || len(samples) != *clients*n {
		os.Exit(1)
	}
}
