package hub

import (
	"container/list"
	"encoding/binary"
	"encoding/json"
	"math"
	"sync"
	"time"
)

const (
	commandSize  = 6
	recordSize   = 9
	stepsPerTick = 2
)

type command struct {
	seq    uint16
	dx, dz int8
	yaw    int16
}

// A frame is immutable after publication. A roster and its first snapshot
// always go through the same FIFO, including when a slot has been recycled.
type frame struct {
	roster, state []byte
}

type player struct {
	Slot    int    `json:"slot"`
	ID      uint64 `json:"id"`
	Name    string `json:"name"`
	x, z    float64
	yaw     int16
	ack     uint16
	inputs  chan command
	out     chan frame
	stop    chan struct{}
	stopped bool
}

type room struct {
	id        uint64
	available *list.Element // owned by Hub.mu
	mu        sync.Mutex
	slots     []*player
	count     int
	changed   bool
	done      chan struct{}
}

// The directory is locked only for admission and removal. Ticks in different
// halls never share a lock. Always acquire directory before room if both apply.
func (h *Hub) join(name string) (*room, *player) {
	h.mu.Lock()
	defer h.mu.Unlock()
	var r *room
	if elem := h.free.Front(); elem != nil {
		r = elem.Value.(*room)
	} else {
		h.nextRoom++
		r = &room{id: h.nextRoom, slots: make([]*player, h.size), done: make(chan struct{})}
		r.available = h.free.PushBack(r)
		h.stats.rooms.Add(1)
		go r.run(&h.stats)
	}
	r.mu.Lock()
	defer r.mu.Unlock()
	slot := 0
	for r.slots[slot] != nil {
		slot++
	}
	spawn := Hall.Spawns[slot]
	h.nextPlayer++
	p := &player{
		ID: h.nextPlayer, Name: name, Slot: slot, x: spawn[0], z: spawn[1],
		yaw:    int16(math.Round(math.Atan2(spawn[0], spawn[1]) * 32767 / math.Pi)),
		inputs: make(chan command, 8), out: make(chan frame, 4), stop: make(chan struct{}),
	}
	r.slots[slot] = p
	r.changed = true
	r.count++
	if r.count == len(r.slots) {
		h.free.Remove(r.available)
		r.available = nil
	}
	h.stats.players.Add(1)
	return r, p
}

func (h *Hub) leave(r *room, p *player) {
	h.mu.Lock()
	defer h.mu.Unlock()
	r.mu.Lock()
	defer r.mu.Unlock()
	r.slots[p.Slot] = nil
	r.changed = true
	r.count--
	h.stats.players.Add(-1)
	if r.count == 0 {
		if r.available != nil {
			h.free.Remove(r.available)
		}
		close(r.done)
		h.stats.rooms.Add(-1)
	} else if r.available == nil {
		// Fill a newly vacant slot before growing a less populated hall.
		r.available = h.free.PushFront(r)
	}
}

func (r *room) run(stats *counters) {
	ticker := time.NewTicker(stepsPerTick * Step())
	defer ticker.Stop()
	for {
		select {
		case <-r.done:
			return
		case <-ticker.C:
			r.tick(stats)
		}
	}
}

func (r *room) tick(stats *counters) {
	r.mu.Lock()
	defer r.mu.Unlock()
	dirty := r.changed
	for _, p := range r.slots {
		if p == nil || p.stopped {
			continue
		}
		// Bound movement by server time even if a client floods inputs.
		for range min(stepsPerTick, len(p.inputs)) {
			c := <-p.inputs
			p.x, p.z = Move(p.x, p.z, c.dx, c.dz)
			p.yaw, p.ack = c.yaw, c.seq
			dirty = true
		}
	}
	if !dirty || r.count == 0 {
		return
	}
	f := frame{state: make([]byte, 0, r.count*recordSize)}
	if r.changed {
		members := make([]*player, 0, r.count)
		for _, p := range r.slots {
			if p != nil {
				members = append(members, p)
			}
		}
		f.roster, _ = json.Marshal(members)
		r.changed = false
	}
	le := binary.LittleEndian
	for _, p := range r.slots {
		if p == nil {
			continue
		}
		f.state = append(f.state, byte(p.Slot))
		f.state = le.AppendUint16(f.state, p.ack)
		f.state = le.AppendUint16(f.state, uint16(int16(math.Round(p.x*1000))))
		f.state = le.AppendUint16(f.state, uint16(int16(math.Round(p.z*1000))))
		f.state = le.AppendUint16(f.state, uint16(p.yaw))
	}
	stats.snapshots.Add(1)
	for _, p := range r.slots {
		if p == nil || p.stopped {
			continue
		}
		select {
		case p.out <- f:
		default:
			// Never let a stalled browser queue unbounded frames or hold up peers.
			p.stopped = true
			close(p.stop)
			stats.slow.Add(1)
		}
	}
}
