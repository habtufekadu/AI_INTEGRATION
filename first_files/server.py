"""
server.py — the backend.
Holds the API keys, applies the fallback, exposes ONE endpoint: POST /chat.
The browser talks only to this server, never to Google/Groq directly.

Run with:  python -m uvicorn server:app --reload
Then open: http://127.0.0.1:8000
"""

from fastapi import FastAPI
from fastapi.responses import FileResponse
from pydantic import BaseModel
from openai import OpenAI, RateLimitError
from dotenv import load_dotenv
import os

load_dotenv()

app = FastAPI()

# Same fallback list as before. Lives on the SERVER only.
PROVIDERS = [
    {
        "name": "Google",
        "base_url": "https://generativelanguage.googleapis.com/v1beta/openai",
        "api_key": os.getenv("GOOGLE_API_KEY"),
        "model": "gemini-3.5-flash-lite",
    },
    {
        "name": "Groq",
        "base_url": "https://api.groq.com/openai/v1",
        "api_key": os.getenv("GROQ_API_KEY"),
        "model": "openai/gpt-oss-120b",
    },
]


# Pydantic models describe the shape of the JSON the browser sends.
# FastAPI validates the request against this automatically — if the
# browser sends junk, you get a clean 422 error instead of a crash.
class ChatRequest(BaseModel):
    messages: list[dict]   # [{"role": "user", "content": "..."}, ...]
    notes: str = ""        # optional notes text


def call_ai(messages):
    """Try each provider in order; return (reply, provider_name)."""
    for p in PROVIDERS:
        if not p["api_key"]:
            continue
        try:
            client = OpenAI(
                base_url=p["base_url"],
                api_key=p["api_key"],
                timeout=30.0,
            )
            response = client.chat.completions.create(
                model=p["model"],
                messages=messages,
            )
            return response.choices[0].message.content, p["name"]
        except RateLimitError:
            continue        # 429 → try next provider
        except Exception:
            continue        # anything else → try next
    return "All providers failed.", "none"


@app.post("/chat")
def chat_endpoint(req: ChatRequest):
    """
    The one endpoint the browser calls.
    Receives the conversation + notes, returns the AI reply as JSON.
    """
    # Build the system prompt exactly like the Streamlit version.
    if req.notes.strip():
        system = (
            "Answer ONLY from these notes. If the answer is not in "
            "them, reply exactly: \"I don't find that in your notes.\"\n\n"
            f"NOTES:\n{req.notes}"
        )
    else:
        system = "You are a helpful assistant."

    full_messages = [{"role": "system", "content": system}] + req.messages

    reply, provider = call_ai(full_messages)
    return {"reply": reply, "provider": provider}


@app.get("/")
def index():
    """Serve the HTML page when the browser opens http://127.0.0.1:8000"""
    return FileResponse("index.html")