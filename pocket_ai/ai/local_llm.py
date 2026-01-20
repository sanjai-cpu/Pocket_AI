from typing import Optional
import httpx
from pocket_ai.core.logger import logger
from pocket_ai.core.compute_backends import compute_backends, BackendType

class LocalLLM:
    def __init__(self):
        self.model_loaded = False
        # Ollama model name - change this to match what you pull
        # Current default uses the Phi-3 Mini instruct build
        self.model_name = "phi3:mini"
        self.ollama_url = "http://127.0.0.1:11434/api/generate"

    def generate(self, prompt: str, system: Optional[str] = None) -> str:
        backend = compute_backends.get_backend_for_task("llm")
        logger.info(f"Local LLM generating response using {backend.value}...")
        
        if backend == BackendType.GPU_SERVER:
            # Call remote GPU server
            return f"Remote GPU Response to: {prompt[:20]}..."
        
        # Use Ollama for local inference
        try:
            payload = {
                "model": self.model_name,
                "prompt": prompt,
                "stream": False,
                "options": {
                    "temperature": 0.1,  # Low temperature for factual accuracy
                    "stop": ["User:", "Assistant:", "System:"],  # Stop tokens to prevent self-conversation
                    "num_predict": 150,  # Limit output length to ensure conciseness
                }
            }
            if system:
                payload["system"] = system

            response = httpx.post(
                self.ollama_url,
                json=payload,
                timeout=120.0,  # 2 minute timeout for large models
            )
            response.raise_for_status()
            result = response.json()
            return result.get("response", "Error: No response from Ollama")
        except httpx.RequestError as e:
            logger.error(f"Ollama request failed: {e}")
            return f"Error: Could not connect to Ollama at {self.ollama_url}. Details: {str(e)}"
        except Exception as e:
            logger.error(f"LLM generation failed: {e}")
            return f"Error generating response: {str(e)}"

    def is_available(self) -> bool:
        try:
            # Quick health check
            response = httpx.get("http://127.0.0.1:11434/api/tags", timeout=2.0)
            return response.status_code == 200
        except:
            return False

local_llm = LocalLLM()
