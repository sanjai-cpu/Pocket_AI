import os
import io
import json
import vosk
import wave
import traceback
from pydub import AudioSegment

from pocket_ai.audio.noise_suppression import noise_suppressor
from pocket_ai.core.logger import logger


class OfflineSpeech:
    """
    Offline Speech-to-Text using Vosk model.
    """

    def __init__(self):
        self.model_path = os.path.join(
            os.path.dirname(os.path.dirname(__file__)),
            "models",
            "vosk-model-small-en-us-0.15"
        )
        self.sample_rate = 16000
        self.model = None
        
        if os.path.exists(self.model_path):
            logger.info(f"Loading Vosk model from {self.model_path}...")
            try:
                self.model = vosk.Model(self.model_path)
            except Exception as e:
                logger.error(f"Failed to load Vosk model: {e}")
        else:
            logger.warning(f"Vosk model not found at {self.model_path}. Offline STT disabled.")

    def transcribe(self, audio_data: bytes) -> str:
        if not self.model:
            return ""

        try:
            # Try parsing as WAV directly first to avoid pydub/ffmpeg dependency
            raw_pcm = None
            
            # Detect WebM/EBML (magic 1a45dfa3) - this usually means browser needs a refresh
            if audio_data.startswith(b'\x1a\x45\xdf\xa3'):
                msg = "Browser is sending WebM instead of WAV. Refresh may be required."
                logger.warning(msg)
                return {"status": "error", "message": msg}

            try:
                with wave.open(io.BytesIO(audio_data), 'rb') as wf:
                    channels = wf.getnchannels()
                    width = wf.getsampwidth()
                    rate = wf.getframerate()
                    
                    if channels == 1 and width == 2 and rate == self.sample_rate:
                        raw_pcm = wf.readframes(wf.getnframes())
                    else:
                        logger.warning(f"WAV mismatch: Expected 1/2/16000, got {channels}/{width}/{rate}")
            except Exception as wav_exc:
                logger.debug(f"Direct wave.open failed: {wav_exc}")

            if raw_pcm is None:
                # Fallback to pydub if it's not a standard 16k mono WAV
                try:
                    audio = AudioSegment.from_file(io.BytesIO(audio_data))
                    audio = audio.set_frame_rate(self.sample_rate).set_channels(1).set_sample_width(2)
                    raw_pcm = audio.raw_data
                except Exception as e:
                    logger.error(f"Pydub fallback failed: {e}")
                    return ""

            if not raw_pcm:
                return ""
            
            rec = vosk.KaldiRecognizer(self.model, self.sample_rate)
            rec.AcceptWaveform(raw_pcm)
            result = json.loads(rec.FinalResult())
            
            transcript = result.get("text", "").strip()
            if transcript:
                logger.info(f"Offline ASR: '{transcript}'")
            return transcript
            
        except Exception as e:
            logger.error(f"Offline ASR failed: {e}")
            return ""


speech_offline = OfflineSpeech()
