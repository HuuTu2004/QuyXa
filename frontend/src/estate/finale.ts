import type {Ending} from './branches.ts'

export const signalTiming={stretch:1.72,snap:2.12,answer:4.1,cry:5.85,slam:8.95,grip:9.37,nextDay:12.2} as const
export const waterTiming={call:3.65,reply:5.92} as const
export const sacrifice={approach:4.79,bend:5.28,low:6.7,reminder:9.2} as const

export const coachStop = {x: .08, z: 23.72, range: 2.75}
export const coachExit = {level: 0, x: -.48, z: 22.36, yaw: Math.PI, pitch: -.04} as const
export const coachSound = {
  entrance: {x: 1.29, y: 1.05, z: -1.55},
  rearSeat: {x: -.91, y: .79, z: 3.211},
  ticket: {x: .56, y: 1.13, z: 1.75},
  underSeat: {x: .55, y: .15, z: 2.41}
} as const

// Seconds since the player boarded. Committing the departure keeps this clock
// running, so the voice behind the player can carry across the door locking.
export const falseRide = {
  door: .48, exit: 1.45, relief: 1.55, engine: 3.1, farHorn: 3.75, nearHorn: 6.45,
  voice: 8.05, departure: 10, reveal: 10.8, aisle: 14,
  stare: 15.15, house: 18.85, stop: 22, driver: 22.15, death: 25.45, title: 27, wake: 28
} as const

export const transfer = {depart: .55, gone: 2.05, arrive: 2.25, horn: 2.65, stop: 4.85} as const
export const trueRide = {departure: .98, count: 2.15, ticket: 5.2, window: 8.05, pulse: 10.75, thread: 4.2, question: 7.15, knock: 10.85} as const
export const seatKnockPattern = [[0, .15], [.32, .15], [.79, 1.07]] as const
export const badEnding = {first: .52, second: .96, fall: 2.55, impact: 3.0, door: 5.05, names: 5.42, interval: .47, letter: 8.68} as const

export const endingTime: Record<Ending, number> = {normal: 14, hidden: 17, bad: 12.5, false: falseRide.title}
