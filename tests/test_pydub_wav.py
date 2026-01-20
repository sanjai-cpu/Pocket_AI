import io
import wave
import numpy as np
from pydub import AudioSegment
import os

def test_pydub():
    # Create a dummy 16-bit PCM WAV
    sample_rate = 16000
    duration_sec = 1
    t = np.linspace(0, duration_sec, sample_rate * duration_sec, False)
    # Generate a 440Hz sine wave
    data = (np.sin(2 * np.pi * 440 * t) * 32767).astype(np.int16)
    
    with io.BytesIO() as wav_io:
        with wave.open(wav_io, 'wb') as wav_file:
            wav_file.setnchannels(1)
            wav_file.setsampwidth(2)
            wav_file.setframerate(sample_rate)
            wav_file.writeframes(data.tobytes())
        wav_bytes = wav_io.getvalue()

    print(f"Generated WAV size: {len(wav_bytes)} bytes")
    
    try:
        audio = AudioSegment.from_file(io.BytesIO(wav_bytes))
        print(f"Pydub loaded WAV. Channels: {audio.channels}, Rate: {audio.frame_rate}")
    except Exception as e:
        print(f"Pydub failed to load WAV: {e}")

if __name__ == "__main__":
    test_pydub()
