import sys
import os
import io
import wave
import numpy as np
from pocket_ai.audio.speech_offline import speech_offline

def create_silent_wav():
    buf = io.BytesIO()
    with wave.open(buf, 'wb') as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(16000)
        wf.writeframes(np.zeros(16000, dtype=np.int16).tobytes())
    return buf.getvalue()

def test_transcription():
    print("Testing Offline STT...")
    audio_data = create_silent_wav()
    print(f"Created silent WAV of {len(audio_data)} bytes")
    
    transcript = speech_offline.transcribe(audio_data)
    print(f"Transcript: '{transcript}'")
    
    if transcript == "transcription unavailable (demo)":
        print("[FAIL] Still using mock!")
    else:
        print("[PASS] Mock replaced. (Note: empty string is expected for silence)")

if __name__ == "__main__":
    # Add project root to path
    sys.path.append(os.getcwd())
    test_transcription()
