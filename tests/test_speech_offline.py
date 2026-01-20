import io
import wave
import numpy as np
import os
import sys

# Add project root to path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from pocket_ai.audio.speech_offline import speech_offline

def test_transcription():
    # Create a dummy 16-bit PCM WAV (1 second of silence or sine)
    sample_rate = 16000
    duration_sec = 1
    t = np.linspace(0, duration_sec, sample_rate * duration_sec, False)
    data = (np.sin(2 * np.pi * 440 * t) * 32767).astype(np.int16)
    
    with io.BytesIO() as wav_io:
        with wave.open(wav_io, 'wb') as wav_file:
            wav_file.setnchannels(1)
            wav_file.setsampwidth(2)
            wav_file.setframerate(sample_rate)
            wav_file.writeframes(data.tobytes())
        wav_bytes = wav_io.getvalue()

    print(f"Testing transcription with {len(wav_bytes)} bytes WAV...")
    try:
        transcript = speech_offline.transcribe(wav_bytes)
        print(f"Transcription result: '{transcript}'")
    except Exception as e:
        print(f"Transcription failed with exception: {e}")

if __name__ == "__main__":
    test_transcription()
