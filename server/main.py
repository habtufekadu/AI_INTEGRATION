"""
main.py — FastAPI backend for AskMyNotes.

Endpoints:
  GET    /notes                 → list all notes
  POST   /notes                 → create a note
  DELETE /notes/{id}            → delete a note (cascades messages)
  GET    /notes/{id}/messages   → full chat history for a note
  POST   /chat                  → send a message, get AI reply, save both
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from openai import OpenAI, RateLimitError
from dotenv import load_dotenv
import os

from db import init_db, get_conn

load_dotenv()

init_db()

app = FastAPI(title="AskMyNotes API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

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
    {
        "name": "NVIDIA",
        "base_url": "https://integrate.api.nvidia.com/v1",
        "api_key": os.getenv("NVIDIA_API_KEY"),
        "model": "thinkingmachines/inkling-2-mini",
    },
    {
        "name": "Cloudflare",
        "base_url": f"https://api.cloudflare.com/client/v4/accounts/{os.getenv('CLOUDFLARE_ACCOUNT_ID')}/ai/v1",
        "api_key": os.getenv("CLOUDFLARE_API_TOKEN"),
        "model": "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
    },
]

class NoteCreate(BaseModel):
    title: str
    content: str


class ChatRequest(BaseModel):
    note_id: int
    message: str


def call_ai(messages):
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
            continue
        except Exception:
            continue
    return "All providers failed.", "none"


@app.get("/notes")
def list_notes():
    conn = get_conn()
    rows = conn.execute(
        "SELECT id, title, created_at FROM notes ORDER BY id DESC"
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


@app.post("/notes")
def create_note(note: NoteCreate):
    conn = get_conn()
    cur = conn.execute(
        "INSERT INTO notes (title, content) VALUES (?, ?)",
        (note.title, note.content),
    )
    conn.commit()
    new_id = cur.lastrowid
    conn.close()
    return {"id": new_id, "title": note.title}


@app.delete("/notes/{note_id}")
def delete_note(note_id: int):
    conn = get_conn()
    conn.execute("DELETE FROM notes WHERE id = ?", (note_id,))
    conn.commit()
    conn.close()
    return {"ok": True}


@app.get("/notes/{note_id}/messages")
def get_messages(note_id: int):
    conn = get_conn()
    rows = conn.execute(
        """SELECT role, content, provider, created_at
             FROM messages
            WHERE note_id = ?
            ORDER BY id""",
        (note_id,),
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


@app.post("/chat")
def chat(req: ChatRequest):
    conn = get_conn()

    note = conn.execute(
        "SELECT content FROM notes WHERE id = ?", (req.note_id,)
    ).fetchone()
    if not note:
        conn.close()
        raise HTTPException(404, "Note not found")

    rows = conn.execute(
        "SELECT role, content FROM messages WHERE note_id = ? ORDER BY id",
        (req.note_id,),
    ).fetchall()
    history = [{"role": r["role"], "content": r["content"]} for r in rows]

    system_prompt = (
        "Answer using ONLY the notes below. "
        "If the answer is not in the notes, reply exactly: "
        "\"I don't find that in your notes.\" "
        "Do not use outside knowledge.\n\n"
        f"NOTES:\n{note['content']}"
    )

    full_messages = (
        [{"role": "system", "content": system_prompt}]
        + history
        + [{"role": "user", "content": req.message}]
    )

    reply, provider = call_ai(full_messages)

    conn.execute(
        "INSERT INTO messages (note_id, role, content, provider) VALUES (?, ?, ?, ?)",
        (req.note_id, "user", req.message, None),
    )
    conn.execute(
        "INSERT INTO messages (note_id, role, content, provider) VALUES (?, ?, ?, ?)",
        (req.note_id, "assistant", reply, provider),
    )
    conn.commit()
    conn.close()

    return {"reply": reply, "provider": provider}