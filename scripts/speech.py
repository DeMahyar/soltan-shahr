"""Optional offline recording tool. Runtime uses the included MP3s only.
Run with piper-tts==1.9.2, ffmpeg and the two local models per AUDIO.md.
"""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import wave
from piper_tts import PiperVoice

folder = Path(sys.argv[1]).resolve()
lines = json.loads(subprocess.check_output([
    "node", "--input-type=module", "-e",
    "import {lines} from './src/lines.js'; console.log(JSON.stringify(lines))"
]))
player = {"gotjob", "tired", "broke", "better", "home", "win"}
for model in ["ganji", "amir"]:
    voice = PiperVoice.load(folder / (model + ".onnx"))
    for name, line in lines.items():
        if (name in player) != (model == "amir"):
            continue
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "voice.wav"
            with wave.open(str(path), "wb") as out:
                voice.synthesize_wav(line, out)
            filters = "highpass=f=75,alimiter=limit=0.86"
            if model == "ganji":
                filters = "asetrate=21200,aresample=22050,atempo=1.05," + filters
            subprocess.run(["ffmpeg","-v","error","-y","-i",path,"-af",filters,
                            "-b:a","64k",Path("web/audio") / (name+".mp3")],check=True)
            print(name, flush=True)
