from fastapi import Depends, FastAPI, Header, HTTPException, Form, Query, Request, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse
from pydantic import BaseModel
from html import escape

from pocket_ai.ai.orchestrator import orchestrator
from pocket_ai.ai.context_manager import context_manager
from pocket_ai.ai.local_vision import local_vision
from pocket_ai.ai.prompts import CAMERA_VISION_PROMPT
from pocket_ai.core.config import get_config
from pocket_ai.core.onboarding import acknowledge_onboarding, get_onboarding_state
from pocket_ai.core.security import verify_token

app = FastAPI(title="Pocket AI UI")

_cfg = get_config()
_origins = list(_cfg.api.allowed_origins)
# Ensure local Vite dev server origins are allowed
dev_ports = ["3000", "3001", "3002", "3005"]
for port in dev_ports:
    for host in ["localhost", "127.0.0.1"]:
        origin = f"http://{host}:{port}"
        if origin not in _origins:
            _origins.append(origin)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


async def require_api_client(request: Request, x_pocket_key: str = Header(default=None)):
    # Allow unauthenticated CORS preflight requests
    if request.method == "OPTIONS":
        return
    cfg = get_config()
    if not cfg.api.require_auth:
        return
    if not verify_token("api_auth_token", x_pocket_key):
        raise HTTPException(status_code=401, detail="Unauthorized")


class CommandRequest(BaseModel):
    text: str


@app.get("/")
async def root(_: None = Depends(require_api_client)):
    return {"status": "online", "profile": get_config().profile}


@app.post("/command")
async def send_command(cmd: CommandRequest, _: None = Depends(require_api_client)):
    result = await orchestrator.process_text_command(cmd.text)
    return result


@app.post("/command/voice")
async def send_voice_command(
    audio: UploadFile = File(...),
    _: None = Depends(require_api_client),
):
    data = await audio.read()
    if not data:
        raise HTTPException(status_code=400, detail="No audio received")
    result = await orchestrator.process_voice_command(data)
    return result


@app.get("/config")
async def get_configuration(_: None = Depends(require_api_client)):
    return get_config().model_dump()


@app.get("/history")
async def get_history(_: None = Depends(require_api_client)):
    return context_manager.get_context()


@app.post("/camera/analyze")
async def analyze_camera_image(
    image: list[UploadFile] = File(...),
    prompt: str = Form(default="What do you see in this image?"),
    _: None = Depends(require_api_client),
):
    """Analyze one or more images using local vision model"""
    try:
        image_list = []
        for img in image:
            data = await img.read()
            if data:
                image_list.append(data)
        
        if not image_list:
            raise HTTPException(status_code=400, detail="No images received")
        
        # Combine user prompt with camera vision instructions
        full_prompt = f"{CAMERA_VISION_PROMPT}\n\nUser question: {prompt}"
        
        # Analyze with local vision model
        result = local_vision.analyze_image(image_list, full_prompt)
        
        # Record in history
        context_manager.add_turn(
            f"[Vision] {prompt}", 
            result, 
            {"type": "camera_vision", "frames": len(image_list)}
        )
        
        return {
            "status": "success",
            "analysis": result,
            "model": "llava-phi3",
            "frames_analyzed": len(image_list)
        }
    except Exception as e:
        logger.error(f"Analysis endpoint failed: {e}")
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")


@app.get("/onboarding", response_class=HTMLResponse)
async def onboarding_portal(code: str | None = Query(default=None, description="Setup code from first-boot flow")):
    if not code:
        raise HTTPException(status_code=400, detail="Setup code is required")
    state = get_onboarding_state()
    if not _is_valid_onboarding_state(state, code):
        raise HTTPException(status_code=404, detail="Onboarding not available")
    api_token = state["api_token"]
    mcp_token = state["mcp_token"]
    safe_api = escape(api_token)
    safe_mcp = escape(mcp_token)
    safe_code = escape(code)
    html = f"""
    <html>
    <head>
        <title>Pocket AI Setup</title>
        <style>
            body {{ font-family: Arial, sans-serif; max-width: 640px; margin: 2rem auto; }}
            code {{ background: #f5f5f5; padding: 0.25rem 0.5rem; display: inline-block; }}
            .token {{ margin-bottom: 1rem; }}
            button {{ padding: 0.6rem 1.2rem; }}
        </style>
    </head>
    <body>
        <h1>Welcome to Pocket AI</h1>
        <p>Store these tokens securely—they will disappear after you press "Done".</p>
        <div class="token"><strong>API Token:</strong><br/><code>{safe_api}</code></div>
        <div class="token"><strong>MCP Token:</strong><br/><code>{safe_mcp}</code></div>
        <form method="post" action="/onboarding/ack">
            <input type="hidden" name="code" value="{safe_code}" />
            <button type="submit">Done, hide tokens</button>
        </form>
    </body>
    </html>
    """
    return HTMLResponse(content=html)


@app.post("/onboarding/ack")
async def onboarding_ack(code: str | None = Form(default=None)):
    if not code:
        raise HTTPException(status_code=400, detail="Setup code is required")
    if not acknowledge_onboarding(code):
        raise HTTPException(status_code=400, detail="Invalid or expired setup code")
    return JSONResponse({"status": "ok"})


def _is_valid_onboarding_state(state, code: str) -> bool:
    if not state:
        return False
    if not state.get("pending_ack"):
        return False
    return state.get("setup_code") == code
