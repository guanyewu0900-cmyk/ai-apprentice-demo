"""English demo voices. Synthesis runs on this host without an API key."""
from functools import lru_cache
from io import BytesIO
from pathlib import Path
import re
import tarfile
import tempfile
import threading
from urllib.request import urlretrieve
import wave

from example import EXAMPLE

ROOT = Path(__file__).resolve().parent
MODEL = ROOT / "kitten-nano-en-v0_8-int8"
SAMPLE = "If the forces are equal, why does the little car slow down so much more?"
# Speaker, pitch/formant factor and duration control. Keep the boy in a lower register.
PROFILES = {"Boy": (4, 1.025, 0.96), "Girl": (7, 0.94, 1.04)}
lock = threading.Lock()
FIXED = {"sample": SAMPLE, "hello": "Hi! I'm Stefan. Can I run a physics question by you?"}
FIXED.update({f"round{i}": pair[0] for i, pair in enumerate(EXAMPLE)})


@lru_cache(maxsize=1)
def engine():
    import sherpa_onnx as s
    kit = s.OfflineTtsKittenModelConfig(
        model=str(MODEL / "model.int8.onnx"), voices=str(MODEL / "voices.bin"),
        tokens=str(MODEL / "tokens.txt"), data_dir=str(MODEL / "espeak-ng-data"))
    cfg = s.OfflineTtsModelConfig(kitten=kit, num_threads=1)
    return s.OfflineTts(s.OfflineTtsConfig(model=cfg))


@lru_cache(maxsize=12)
def synthesize(line, gender):
    import numpy as np
    sid, shift, speed = PROFILES[gender]
    line = re.sub(r"(\d)\s*N\b", r"\1 newtons", line.replace("−", "minus "))
    line = re.sub(r"^Hi!\s+", "Hi, ", line)
    line = re.sub(r"^(Thanks|Yeah|Whoa|Wait|Okay|Hey)!\s+", r"\1, ", line)
    generated = engine().generate(line, sid=sid, speed=speed)
    pcm = np.asarray(generated.samples)
    if not pcm.size:
        raise ValueError("No speech available for this line.")
    data = BytesIO()
    with wave.open(data, "wb") as out:
        out.setparams((1, 2, round(generated.sample_rate * shift), 0, "NONE", ""))
        out.writeframes((np.clip(pcm, -1, 1)*31500).astype("<i2").tobytes())
    return data.getvalue()


def speak(line, gender):
    voice = "Girl" if gender == "Girl" else "Boy"
    for label, text in FIXED.items():
        if text == line:
            wav = ROOT / "clips" / f"{label}-{voice}.wav"
            if wav.exists():
                return wav.read_bytes()
    with lock:
        return synthesize(line, voice)


if __name__ == "__main__":
    if not MODEL.is_dir():
        url = f"https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/{MODEL.name}.tar.bz2"
        with tempfile.TemporaryDirectory() as folder:
            package = Path(folder) / "voice.tar.bz2"
            urlretrieve(url, package)
            with tarfile.open(package) as archive:
                archive.extractall(ROOT, filter="data")
    print("English voice pack ready", flush=True)
