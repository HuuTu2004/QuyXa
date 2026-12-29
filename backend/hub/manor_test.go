package hub

import (
	"encoding/json"
	"math"
	"os"
	"testing"
)

func TestManorRoute(t *testing.T) {
	if len(Hall.Flights) != 2 || Hall.Rise <= 0 || Hall.MaxZ*1000 > math.MaxInt16 {
		t.Fatal("the three floors must fit in signed millimetre snapshots")
	}
	for _, f := range Hall.Flights {
		if !(f.From < f.Start && f.Start < f.End && f.End < f.To) {
			t.Fatalf("stair landing out of order: %+v", f)
		}
		for _, sign := range []float64{-1, 1} {
			x := sign * (Hall.StairWidth + .07)
			if _, z := Move(x, f.From, 0, 127); z != f.From {
				t.Fatalf("through upper banister at %v", z)
			}
			if _, z := Move(x, f.To, 0, -127); z != f.To {
				t.Fatalf("through lower banister at %v", z)
			}
			if xx, _ := Move(sign*Hall.StairWidth, f.Start, int8(127*sign), 0); xx != sign*Hall.StairWidth {
				t.Fatalf("crossed stair edge at %v", xx)
			}
		}
	}
	x, z := Hall.Spawns[0][0], Hall.Spawns[0][1]
	if z < Hall.Flights[1].To {
		t.Fatal("arrival must be downstairs")
	}
	// There is now space to come off the left edge of the staircase and
	// turn. Walking straight ahead still stops at the actual side sofa.
	xLeft, zLeft := -Hall.StairWidth, Hall.Flights[1].To-.02
	for range 10 {
		xLeft, zLeft = Move(xLeft, zLeft, 0, 127)
	}
	if xLeft != -Hall.StairWidth || zLeft != 26.93 {
		t.Fatal("descending into the sofa", xLeft, zLeft)
	}
	for x < 0 {
		x, z = Move(x, z, 127, 0)
	}
	for i := 0; i < 200; i++ {
		x, z = Move(x, z, 0, -127)
	}
	if z != 1.96 {
		t.Fatalf("cannot ascend to the blood gate: %v", z)
	}
	for i := 0; i < 200; i++ {
		x, z = Move(x, z, 0, 127)
	}
	if z != Hall.MaxZ {
		t.Fatalf("cannot return to the foyer: %v", z)
	}
}

func TestCollisionCases(t *testing.T) {
	data, err := os.ReadFile("testdata/collisions.json")
	if err != nil {
		t.Fatal(err)
	}
	var cases []struct {
		Name     string
		From, To [2]float64
		Cmd      [2]int8
	}
	if err := json.Unmarshal(data, &cases); err != nil {
		t.Fatal(err)
	}
	for _, tc := range cases {
		t.Run(tc.Name, func(t *testing.T) {
			x, z := Move(tc.From[0], tc.From[1], tc.Cmd[0], tc.Cmd[1])
			if math.Hypot(x-tc.To[0], z-tc.To[1]) > 1e-8 {
				t.Fatalf("got (%v,%v), want %v", x, z, tc.To)
			}
		})
	}
}
