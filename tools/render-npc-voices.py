"""Bake English NPC takes. Requires Python 3.12, kokoro-onnx==0.7.0 and soundfile==0.13.1, imageio-ffmpeg."""
import argparse
import hashlib
import json
import os
import re
import subprocess
from pathlib import Path

import numpy as np
import onnxruntime as ort
import soundfile as sf
from kokoro_onnx import Kokoro

# https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
def checked(path, expected):
    with path.open('rb') as f:
        if hashlib.file_digest(f, 'sha256').hexdigest() != expected:
            raise ValueError(f'Incorrect model file: {path}')
    return str(path)


def load_model(folder):
    model = checked(folder / 'kokoro-v1.0.onnx', '7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5')
    voices = checked(folder / 'voices-v1.0.bin', 'bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d')
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 2
    opts.inter_op_num_threads = 1
    session = ort.InferenceSession(model, opts, providers=['CPUExecutionProvider'])
    return Kokoro.from_session(session, voices)


pronunciation = {
    'Orrakai': 'Orra Kai', 'Veyreign': 'Vay Rain', 'Mael': 'Mayle',
    'Kaelen': 'Kaylen', 'Elyra': 'Eh leer ah', 'Runalis': 'Roo nah liss',
    'Steamhall': 'Steam Hall', 'SteamHull': 'Steam Hull', 'Bellwade': 'Bell Wade',
    'Malakar': 'Mal ah kar', 'Seraphel': 'Seraph el', 'Zarynth': 'Zar inth',
    'Ilyen': 'Ill yen', 'Echoryn': 'Echo rin', 'Merren': 'Merrin',
    'Lastwatch': 'Last Watch', 'Orvane': 'Or Vane', 'Elian': 'Ellian'
}


def perform(model, part):
    v = part['voice']
    voice = (model.get_voice_style(v['lead']) * v['mix'] +
             model.get_voice_style(v['shade']) * (1 - v['mix']))
    lang = 'en-gb' if v['lead'][0] == 'b' else 'en-us'
    text = re.sub(r'\b\w+\b', lambda m: pronunciation.get(m[0], m[0]), part['text'])
    text = text.replace('…', '... ').replace('—', ' — ').replace('&', 'and')
    speed = v['speed']
    if text.endswith('!'):
        speed += .04
    if '...' in text or text.startswith(('I feared', "I don't remember", 'Forgive')):
        speed -= .035
    clip, rate = model.create(text, voice=voice, lang=lang, speed=speed)
    assert rate == 24000 and len(clip) > 2000 and np.isfinite(clip).all(), text
    # Preserve enunciation and natural pauses. Fade only the outermost 4 ms.
    clip = clip.copy()
    clip[:96] *= np.linspace(0, 1, 96)
    clip[-96:] *= np.linspace(1, 0, 96)
    if v['echo']:
        wet = np.pad(clip, (0, 5800))
        for lag, gain in [(1810, 1), (3301, .56), (5737, .32)]:
            wet[lag:lag + len(clip)] += clip * (gain * v['echo'])
        clip = wet
    rms = np.sqrt(np.mean(clip ** 2))
    assert rms > .0005, text
    return clip * min(.107 / rms, .91 / np.max(np.abs(clip)))


def fit_caption(audio, window):
    # Only the non-interactive ritual has fixed camera cues. Preserve pitch,
    # leave a short network margin, and keep combat and skip timing unchanged.
    from imageio_ffmpeg import get_ffmpeg_exe
    dry = audio[900:-3800].astype('<f4')
    ratio = max(1, len(dry) / (24000 * (window - .15)))
    result = subprocess.run(
        [get_ffmpeg_exe(), '-v', 'error', '-f', 'f32le', '-ar', '24000',
         '-ac', '1', '-i', 'pipe:0', '-af', f'atempo={ratio}', '-f', 'f32le', 'pipe:1'],
        input=dry.tobytes(), capture_output=True, check=True)
    return np.frombuffer(result.stdout, dtype='<f4')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('sheet', type=Path)
    parser.add_argument('--models', type=Path, default=Path('tmp/kokoro'))
    parser.add_argument('--out', type=Path, default=Path('assets/voices'))
    parser.add_argument('--shard', type=int, default=0)
    parser.add_argument('--count', type=int, default=1)
    args = parser.parse_args()
    args.out.mkdir(exist_ok=True, parents=True)
    model = load_model(args.models)
    script = json.loads(args.sheet.read_text(encoding='utf-8-sig'))
    script.sort(key=lambda t: -sum(len(p['text']) for p in t['parts']))
    for take in script[args.shard::args.count]:
        key = take['key']
        assert re.fullmatch('[0-9a-f]{16}', key)
        path = args.out / (key + '.mp3')
        if path.exists():
            continue
        clips = [np.zeros(1440)]
        for part in take['parts']:
            clips.extend((perform(model, part), np.zeros(5400)))
        audio = np.concatenate(clips)
        if take.get('window'):
            audio = fit_caption(audio, take['window'])
        temp = path.with_suffix('.part')
        sf.write(temp, audio, 24000, format='MP3', compression_level=.52)
        assert abs(sf.info(temp).duration - len(audio) / 24000) < .15
        os.replace(temp, path)
        print(key, take.get('name'), round(len(audio) / 24000, 1), flush=True)


if __name__ == '__main__':
    main()
