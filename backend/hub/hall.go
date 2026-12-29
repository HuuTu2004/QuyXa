package hub

import (
	_ "embed"
	"encoding/json"
	"math"
	"time"
)

//go:embed hall.json
var mapData []byte

type fixture struct {
	X, Z, Width, Depth float64
	MirrorX            bool
}

var Hall struct {
	ID               string
	StairWidth, Rise float64
	Flights          []struct{ From, Start, End, To float64 }
	StepMs           int
	Walk, Run        float64
	MaxX, MinZ, MaxZ float64
	Radius           float64
	Fixtures         map[string]fixture
	Spawns           [][2]float64
}

type zone struct{ left, right, front, back float64 }

var walls []zone

func init() {
	if err := json.Unmarshal(mapData, &Hall); err != nil {
		panic(err)
	}
	for _, f := range Hall.Flights {
		walls = append(walls, zone{-Hall.MaxX - 1, -Hall.StairWidth, f.From, f.To}, zone{Hall.StairWidth, Hall.MaxX + 1, f.From, f.To})
	}
	// Contacts lie on the same millimetre grid as network snapshots.
	mm := func(x float64) float64 { return math.Round(x*1000) / 1000 }
	for _, f := range Hall.Fixtures {
		w, d := f.Width/2+Hall.Radius, f.Depth/2+Hall.Radius
		area := zone{mm(f.X - w), mm(f.X + w), mm(f.Z - d), mm(f.Z + d)}
		walls = append(walls, area)
		if f.MirrorX {
			walls = append(walls, zone{-area.right, -area.left, area.front, area.back})
		}
	}
}

func Step() time.Duration { return time.Duration(Hall.StepMs) * time.Millisecond }

// The broad phase has already excluded segments parallel to an outside face.
func interval(start, delta, lo, hi float64) (enter, exit, edge float64) {
	if delta == 0 {
		return math.Inf(-1), math.Inf(1), 0
	}
	if delta < 0 {
		lo, hi = hi, lo
	}
	return (lo - start) / delta, (hi - start) / delta, lo
}

// Intersect the swept player centre with the expanded footprints. Resolve
// equal-time hits on X first, regardless of the iteration order of the map.
func contact(x, z, toX, toZ float64) (t float64, side bool, edge float64) {
	t = 1
	for _, w := range walls {
		if max(x, toX) <= w.left || min(x, toX) >= w.right || max(z, toZ) <= w.front || min(z, toZ) >= w.back {
			continue
		}
		tx, ex, px := interval(x, toX-x, w.left, w.right)
		tz, ez, pz := interval(z, toZ-z, w.front, w.back)
		start := max(tx, tz)
		if start < 0 || start >= min(ex, ez) || start > t || (start == t && (side || tx < tz)) {
			continue
		}
		t, side = start, tx >= tz
		if side {
			edge = px
		} else {
			edge = pz
		}
	}
	return
}

// One input represents exactly one simulation step. A client never supplies
// coordinates or elapsed time. Mirrors core/collision.ts and lobby/movement.ts.
func Move(x, z float64, dx, dz int8) (float64, float64) {
	u, v := float64(dx), float64(dz)
	scale := Hall.Run * Step().Seconds() / max(127, math.Hypot(u, v))
	toX := min(Hall.MaxX, max(-Hall.MaxX, x+u*scale))
	toZ := min(Hall.MaxZ, max(Hall.MinZ, z+v*scale))
	for i := 0; i < 2; i++ {
		t, side, edge := contact(x, z, toX, toZ)
		if t >= 1 {
			break
		}
		if side {
			x, toX = edge, edge
			z += (toZ - z) * t
		} else {
			x += (toX - x) * t
			z, toZ = edge, edge
		}
	}
	return toX, toZ
}
