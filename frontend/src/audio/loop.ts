// Fold the tail over the start at equal power. The loop ends immediately
// BEFORE this tail, so the last and first audible samples are neighbours.
export function crossfade(samples:Float32Array, overlap:number) {
  const end = samples.length - overlap
  if (overlap < 2 || overlap > end) throw new RangeError('Invalid loop overlap')
  for (let i = 0; i < overlap; i++) {
    const phase = i / (overlap - 1) * Math.PI / 2
    samples[i] = samples[i + end] * Math.cos(phase) + samples[i] * Math.sin(phase)
  }
}
