import base64
from typing import Optional
import httpx
from pocket_ai.core.logger import logger
from pocket_ai.core.compute_backends import compute_backends, BackendType
from pocket_ai.ai.prompts import CAMERA_VISION_PROMPT

class LocalVision:
    def __init__(self):
        self.model_name = "llava-phi3"
        self.ollama_url = "http://127.0.0.1:11434/api/generate"

    def analyze_image(self, image_list: list[bytes], prompt: str) -> str:
        """Analyze one or more images using local vision model (LLaVA)"""
        backend = compute_backends.get_backend_for_task("llm")
        logger.info(f"Local Vision analyzing {len(image_list)} images using {backend.value}...")
        
        if backend == BackendType.GPU_SERVER:
            return "Remote GPU vision not implemented yet."
        
        # Convert images to base64
        images_b64 = [base64.b64encode(img).decode('utf-8') for img in image_list]
        
        # Combine system prompt with user prompt
        full_prompt = f"{CAMERA_VISION_PROMPT}\n\nUser Question: {prompt}"
        
        # Use Ollama for local vision inference
        try:
            response = httpx.post(
                self.ollama_url,
                json={
                    "model": self.model_name,
                    "prompt": full_prompt,
                    "images": images_b64,
                    "stream": False,
                },
                timeout=120.0,  # Vision models take longer
            )
            response.raise_for_status()
            result = response.json()
            return result.get("response", "Error: No response from vision model")
        except httpx.RequestError as e:
            logger.error(f"Ollama vision request failed: {e}")
            return f"Error: Could not connect to Ollama. Make sure Ollama is running and model '{self.model_name}' is pulled."
        except Exception as e:
            logger.error(f"Vision analysis failed: {e}")
            return f"Error analyzing image: {str(e)}"

    def is_available(self) -> bool:
        """Check if vision model is available"""
        try:
            response = httpx.get("http://localhost:11434/api/tags", timeout=2.0)
            if response.status_code == 200:
                models = response.json().get("models", [])
                return any(m.get("name", "").startswith(self.model_name) for m in models)
            return False
        except:
            return False

local_vision = LocalVision()
