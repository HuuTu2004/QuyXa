"""Rebuild the Vietnamese performance with ZeroTTS 0.3.0, scipy and ffmpeg.
Pass the local ZeroTTS ONNX directory as the first argument.
"""
from pathlib import Path
import json
import subprocess
import sys
import tempfile

import numpy as np
from scipy.signal import resample_poly
import soundfile as sf
from zerotts import ZeroTTS


ROOT = Path(__file__).resolve().parents[1]
RATE = 48000


def assemble(lines, folder):
    clips, cues = [np.zeros(int(.7 * RATE))], []
    for i, row in enumerate(lines):
        clip, rate = sf.read(folder / f'line{i}.wav')
        assert rate == RATE
        if i in (7, 8):
            clip = clip[round(.55 * rate):]  # trim the spoken lead-in at its pause
        clip = resample_poly(clip, 100, round(100 * row['rate']))
        clip *= min(.12 / max(.001, np.sqrt(np.mean(clip**2))), .88 / abs(clip).max())
        start = sum(len(c) for c in clips) / RATE
        cues.append(dict(start=round(start, 3), end=round(start + len(clip)/RATE, 3),
                         **{k: row[k] for k in ('role', 'speaker', 'text')}))
        clips.extend((clip, np.zeros(round(row['gap'] * RATE))))
    performance = np.concatenate(clips)
    wav = folder / 'hall.wav'
    sf.write(wav, performance, RATE)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(wav), '-af', 'highpass=f=66',
                    '-ac', '1', '-ar', '44100', '-codec:a', 'libmp3lame', '-q:a', '2',
                    str(ROOT / 'src/audio/keeper.mp3')], check=True)
    timings = dict(cues=cues, duration=round(len(performance) / RATE, 3))
    (ROOT / 'src/lobby/lines.json').write_text(json.dumps(timings, ensure_ascii=False, indent=2) + '\n')


def render():
    lines = json.loads((ROOT / 'scripts/manor-lines.json').read_text())
    tts = ZeroTTS(sys.argv[1], intra_op_num_threads=3)
    with tempfile.TemporaryDirectory() as tmp:
        for i, row in enumerate(lines):
            np.random.seed(2212+i)
            lead = 'Nghe đây. ' if i in (7, 8) else '… ' if i == 10 else ''
            clip = tts.synthesize(lead + row['text'], voice=row['voice'], audio_temperature=.74, max_frames=190).squeeze()
            sf.write(Path(tmp) / f'line{i}.wav', clip / max(.07, abs(clip).max()) * .84, tts.sample_rate)
        assemble(lines, Path(tmp))


if __name__ == '__main__':
    render()
