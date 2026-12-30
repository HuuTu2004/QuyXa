import type {Ending} from './branches.ts'

export const sacrifice={approach:4.79,bend:5.28,low:6.7,reminder:9.2} as const

export const coachStop = {x: .08, z: 23.72, range: 2.75}
export const coachExit = {level: 0, x: -.48, z: 22.36, yaw: Math.PI, pitch: -.04} as const
export const coachSound = {
  entrance: {x: 1.29, y: 1.05, z: -1.55},
  latch: {x: 1.226, y: 1.331, z: -.955},
  rearSeat: {x: -.91, y: .79, z: 3.211},
  ticket: {x: .56, y: 1.13, z: 1.75},
  underSeat: {x: .55, y: .15, z: 2.41}
} as const

// Seconds since the player boarded. Committing the departure keeps this clock
// running, so the voice behind the player can carry across the door locking.
export const falseRide = {
  door: .48, exit: 1.16, relief: 1.2, engine: 1.82, farHorn: 2.28, nearHorn: 3.29,
  voice: 3.56, mirror: 3.96, latch: 8.08, departure: 9.12, reveal: 10.8, aisle: 14,
  stare: 15.15, house: 18.85, stop: 22, driver: 22.15, death: 25.45, title: 27
} as const

export const trueRide = {departure: .98, count: 2.15, ticket: 5.2, window: 8.05, pulse: 10.75, thread: 4.2, question: 7.15, knock: 10.85} as const
export const seatKnockPattern = [[0, .15], [.32, .15], [.79, 1.07]] as const
export const badEnding = {first: .52, second: .96, fall: 2.55, impact: 3.0, door: 5.05, names: 5.42, interval: .47, letter: 8.68} as const

export const endingTime: Record<Ending, number> = {normal: 14, hidden: 17, bad: 12.5, false: falseRide.title}
