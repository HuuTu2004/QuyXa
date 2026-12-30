"""Build branching dialogue with the same local ZeroTTS 0.3.0 model as the hall.

python3 frontend/scripts/render_dialogue.py /path/to/ZeroTTS-ONNX [cache-directory] [--append-estate | --append-intro]
"""
import argparse
from pathlib import Path
import hashlib
import json
import shutil
import subprocess
import tempfile

import numpy as np
from scipy.signal import butter, resample_poly, sosfilt
import soundfile as sf
from zerotts import ZeroTTS

ROOT = Path(__file__).resolve().parents[1]
RATE = 48000
CAST = {
    '': ('quangminh', .99), 'Thu Thủy': ('quangminh', 1.03), 'Lưu Thừa Phong': ('tiendat', .94),
    'Nghiêm Ấu Bình': ('maichi', .98), 'Vương Vũ Ngưng': ('baotrang', 1.01),
    'Tiết Quy Trạch': ('giahuy', .96), 'Bắc Đảo': ('huuduc', 1.04), 'Nha Mạt': ('hamy', .91),
    'Chủ nhà': ('kimoanh', 1.02), 'Bà Vương': ('kimoanh', .85), 'Bà lão': ('kimoanh', .81),
    'Nhật ký': ('maichi', 1.08), 'Trang cuối': ('maichi', 1.08), 'Lá thư': ('quangminh', .94),
    'Tài xế': ('huuduc', .89)
}
# Keep these inside their fixed camera cuts. Interactive scenes have no such limit.
CUTS = {'Có ai': 1.55, 'Nó đang trèo': 1.82, 'Im rồi': 1.09, 'Nó vừa lướt': 1.87,
        'Người kia': 2, 'Trên cột': 2.72, 'Khi cậu mở': 2.39, 'Xe đang chờ': 3.45,
        'Vô lăng': 3.22, 'Nó đang đập': 1.71, 'Chạy mau': 1.2, 'Mình ngủ': 2.28,
        'Thu Thủy… cậu để đèn': 2.48, 'Thu Thủy… lúc cậu kéo': 3.5,
        'Thoát rồi…': 2.7, 'Đến nơi rồi.': 2.97}

# Pace changes preserve pitch so a frightened reply still sounds like its speaker.
INTRO_DELIVERY = {
    '': (.96, .64), 'Thu Thủy': (1.09, .68), 'Lưu Thừa Phong': (1.12, .71),
    'Nghiêm Ấu Bình': (1.10, .70)
}
INTRO_CUTS = {'Đệt! Cúi!': 1.40, 'Bên kia nữa!': 1.98, 'Bám vào!': 1.24}


def take(tts, folder, line, speaker, scene='estate'):
    voice, rate = CAST[speaker.split(' · ')[0]]
    intro = scene == 'intro'
    rms = .123
    options = {'audio_temperature': .74, 'max_frames': 210}
    if intro:
        rate, temperature = INTRO_DELIVERY[speaker]
        options = {'audio_temperature': temperature, 'max_frames': 260, 'eoa_extra_frames': 2}
    if line.startswith('Sao mình lại'):
        rate = .89
    text = (line.replace(' 07', ' không bảy').replace('số 7', 'số bảy')
            .replace('phòng A', 'phòng a').replace('phòng G', 'phòng gờ')
            .replace('“', '').replace('”', ''))
    if intro:
        text = text.replace('Ơ… ', 'Ơ, ').replace('. Mẹ, ', '. Mẹ! ')
        if line.startswith('Đừng gọi.'):
            rate, rms = 1.06, .097
    seed_text = voice + text + (json.dumps(options, sort_keys=True) if intro else '')
    key = hashlib.sha256(seed_text.encode()).hexdigest()[:12]
    path = folder / (key + '.wav')
    if not path.exists():
        np.random.seed(int(key[:8], 16))
        clip = tts.synthesize(text, voice=voice, **options).squeeze()
        sf.write(path, clip / max(.07, abs(clip).max()) * .84, RATE)
    clip, sample_rate = sf.read(path)
    assert sample_rate == RATE and np.isfinite(clip).all() and abs(clip).max() > .025, line
    active = np.flatnonzero(abs(clip) > .009)
    clip = clip[max(0, active[0]-2400):active[-1]+4800]
    for prefix, limit in (INTRO_CUTS if intro else CUTS).items():
        if line.startswith(prefix):
            rate = max(rate, len(clip) / RATE / limit)
    if line.startswith('Sao mình lại'):
        # Separate shock from recognition at the quietest point between clauses.
        energy = np.convolve(abs(clip[round(.4*len(clip)):round(.6*len(clip))]), np.ones(480), mode='same')
        split = round(.4*len(clip)) + int(np.argmin(energy))
        clip = np.concatenate((clip[:split], np.zeros(round(.57*RATE)), clip[split:]))
    if intro:
        tempo = f'atempo={rate:.5f}'
        if not speaker:
            tempo = f'asetrate={round(RATE*.94)},aresample={RATE},atempo={rate/.94:.5f}'
        encoded = subprocess.run(
            ['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', 'pipe:0',
             '-af', tempo, '-f', 'f32le', 'pipe:1'],
            input=clip.astype('<f4').tobytes(), stdout=subprocess.PIPE, check=True,
        ).stdout
        clip = np.frombuffer(encoded, dtype='<f4').astype(np.float64)
    else:
        clip = resample_poly(clip, 100, round(100 * rate))
    clip *= min(rms / max(.001, np.sqrt(np.mean(clip**2))), .88 / abs(clip).max())
    clip[:384] *= np.linspace(0, 1, 384)
    clip[-960:] *= np.linspace(1, 0, 960)
    print(key, voice, round(len(clip)/RATE, 2), round(rate, 2), line, flush=True)
    return clip


def render(model, folder, scenes=('estate', 'intro')):
    folder.mkdir(parents=True, exist_ok=True)
    script = json.loads(subprocess.check_output(['node', ROOT / 'scripts/voice-lines.mjs']))
    tts = ZeroTTS(model, intra_op_num_threads=3)
    assert tts.sample_rate == RATE
    for scene in scenes:
        cues = {}
        samples = [np.zeros(4800)]
        for line, speaker in script[scene].items():
            clip = take(tts, folder, line, speaker, scene)
            offset = sum(map(len, samples)) / RATE
            cues[line] = [round(offset, 4), round(len(clip) / RATE, 4)]
            samples.extend((clip, np.zeros(7200)))
        wav = folder / (scene + '.wav')
        sf.write(wav, np.concatenate(samples), RATE)
        out = ROOT / 'src/audio' / (scene + '-vi')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-af', 'highpass=f=66',
                        '-ac', '1', '-ar', '32000', '-codec:a', 'libmp3lame', '-q:a', '3',
                        out.with_suffix('.mp3')], check=True)
        out.with_suffix('.json').write_text(json.dumps(cues, ensure_ascii=False, indent=2) + '\n')


def append_dialogue(model, folder, temp, scene):
    """Keep the existing takes and offsets when adding dialogue."""
    out = ROOT / 'src/audio' / (scene + '-vi')
    lines = json.loads(subprocess.check_output(['node', ROOT / 'scripts/voice-lines.mjs']))[scene]
    existing = json.loads(out.with_suffix('.json').read_text())
    missing = [line for line in lines if line not in existing]
    if not missing:
        return
    folder.mkdir(parents=True, exist_ok=True)
    tts = ZeroTTS(model, intra_op_num_threads=3)
    assert tts.sample_rate == RATE
    recorded = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', out.with_suffix('.mp3'),
                                        '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'])
    clips = [np.frombuffer(recorded, dtype='<f4'), np.zeros(RATE // 5)]
    length = sum(map(len, clips))
    highpass = butter(2, 66, 'highpass', fs=RATE, output='sos')
    for line in missing:
        clip = sosfilt(highpass, take(tts, folder, line, lines[line], scene))
        existing[line] = [round(length / RATE, 4), round(len(clip) / RATE, 4)]
        gap = np.zeros(7200)
        clips.extend((clip, gap))
        length += len(clip) + len(gap)
    wav = temp / (scene + '.wav')
    result = temp / (scene + '.mp3')
    sf.write(wav, np.concatenate(clips), RATE)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-ac', '1', '-ar', '32000',
                    '-codec:a', 'libmp3lame', '-q:a', '3', result], check=True)
    shutil.copyfile(result, out.with_suffix('.mp3'))
    cues = {line: existing[line] for line in sorted(lines, key=lambda line: existing[line][0])}
    out.with_suffix('.json').write_text(json.dumps(cues, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('model')
    parser.add_argument('cache', type=Path, nargs='?')
    append = parser.add_mutually_exclusive_group()
    append.add_argument('--append-estate', dest='append', action='store_const', const='estate')
    append.add_argument('--append-intro', dest='append', action='store_const', const='intro')
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as directory:
        temp = Path(directory)
        if args.append:
            append_dialogue(args.model, args.cache or temp, temp, args.append)
        else:
            render(args.model, args.cache or temp)
