# Pocket AI: Your Private, Offline Companion 🚀

Pocket AI is a privacy-first, offline-capable personal assistant designed to run efficiently on low-power hardware like the **Raspberry Pi 5**. Unlike cloud-based assistants, Pocket AI prioritizes local execution, ensuring your voice, images, and data never leave your device. It’s built for makers, privacy enthusiasts, and anyone looking for a portable AI companion that works in the middle of nowhere.

## ✨ Key Features

- **🗣️ 100% Offline Voice Recognition**: Powered by the **Vosk** engine. Perfect for environments without stable internet; zero latency from cloud round-trips.
- **🧠 Intelligent "Brain"**: Integrates with **Ollama** to run models like **Phi-3 Mini** (optimized for speed) or **Llama 3** (optimized for intelligence) directly on your hardware.
- **👁️ Local Vision Analysis**: Use the connected camera to identify objects, read labels, or analyze scenes using local **LLaVA** models—like Google Lens, but private.
- **🛡️ Custom Privacy Profiles**: 
  - `OFFLINE_ONLY`: Sever all outside connections. No cloud calls, ever.
  - `HYBRID`: Leverage high-performance cloud LLMs but keep local processing as a fallback.
- **⚡ Modern Dashboard**: A sleek, React-based UI featuring **real-time system status**, **conversation history with search**, and a **integrated settings panel**.
- **🛠️ Extensible Tool Routing**: An orchestrator that intelligently routes commands to local plugins (Notes, Tasks, Wellness) or external integrations (Gmail, Calendar).

## 🚀 Tech Stack

- **Backend**: Python 3.11, FastAPI (High-performance API), Uvicorn.
- **Frontend**: React 18, Vite (Fast builds), Tailwind CSS (Premium aesthetics), Lucide Icons.
- **AI Core**: Vosk (STT), Ollama (LLM/Vision), Pydub (Audio handling).
- **Security**: AES-encrypted local storage for sensitive tokens and personal notes.

---

## 🍓 Raspberry Pi 5 Integration

Pocket AI is optimized for the **Raspberry Pi 5 (8GB model recommended)**. Here is how to build your portable AI unit:

### 1. Recommended Hardware
To get the best experience on a Pi 5, we recommend:
- **Microphone**: 
  - **Option A (Plug & Play)**: Any USB Gooseneck Microphone or a USB Speakerphone (like Jabra) for better range.
  - **Option B (Smallest)**: A USB "Mini" Mic (often called a "spy mic") for a compact build.
- **Camera**:
  - **Official Pi Camera Module 3**: Best for low-light and high-speed capture.
  - **USB Webcam**: Logitech C270 or similar for easy mounting.
- **Storage**: High-speed microSD (Class 10) or, ideally, an NVMe SSD base for faster model loading.

### 2. Pi-Specific Setup
Before installing the software, optimize your Pi:
```bash
# Increase GPU Memory (for vision models)
sudo raspi-config
# System Options -> GPU Memory -> Set to 512MB (or higher)

# Install Ollama on Linux
curl -fsSL https://ollama.com/install.sh | sh
```

### 3. Audio Configuration
Ensure your USB microphone is the default input:
```bash
# List recording devices
arecord -l
# Set your device in ~/.asoundrc or via the UI settings
```

---

## 🛠️ Installation & Setup

### 1. Prerequisites
- Python 3.11+
- Node.js & npm
- [Ollama](https://ollama.com/) (installed and running)

### 2. Setup Backend
```bash
# Clone the repository
git clone https://github.com/sanjai-cpu/Pocket_AI.git
cd Pocket_AI

# Create and activate virtual environment
python -m venv venv
.\venv\Scripts\activate  # Windows
source venv/bin/activate  # Linux/Mac

# Install dependencies
pip install -r requirements.txt
```

### 3. Setup Frontend
```bash
cd pocket_ai/ui/frontend
npm install
```

## 🏃 Running the App

1. **Start Ollama**: Run `ollama serve`.
2. **Start Backend**:
   ```bash
   python -m pocket_ai
   ```
3. **Start Frontend**:
   ```bash
   cd pocket_ai/ui/frontend
   npm run dev -- --port 3005
   ```
4. Open `http://localhost:3005` in your browser.

## ⚖️ License

Distributed under the **MIT License**. See `LICENSE` for more information.

---
*Built with ❤️ for the Raspberry Pi community.*
