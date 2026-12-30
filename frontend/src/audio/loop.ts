// Fold the discarded tail over the start. The wrap joins adjacent frames from
// the original recording, and the shared one-shot buffer keeps its onset.
export function loopBuffer(ctx:BaseAudioContext, recording:AudioBuffer, seconds:number) {
  const {length, sampleRate, numberOfChannels} = recording
  const overlap = Math.min(Math.round(sampleRate * seconds), Math.floor(length / 2))
  if (overlap < 2) return recording
  const end = length - overlap
  const loop = ctx.createBuffer(numberOfChannels, end, sampleRate)
  for (let channel = 0; channel < numberOfChannels; channel++) {
    const input = recording.getChannelData(channel)
    const output = loop.getChannelData(channel)
    output.set(input.subarray(0, end))
    output[0] = input[end]
    for (let i = 1; i < overlap - 1; i++) {
      const phase = i / (overlap - 1) * Math.PI / 2
      output[i] = input[i + end] * Math.cos(phase) + input[i] * Math.sin(phase)
    }
  }
  return loop
}
