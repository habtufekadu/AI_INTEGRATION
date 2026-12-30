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
import json
from fastapi.responses import StreamingResponse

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
class NoteUpdate(BaseModel):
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
        "SELECT id, title, content, created_at FROM notes ORDER BY id DESC"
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
        "Answer using ONLY the facts in the notes below. "
        "You may freely reformat, summarize, reorganize, or restructure "
        "information from the notes — for example into tables, bullet lists, "
        "numbered lists, code blocks, headings, or comparisons — as long as "
        "the underlying facts come from the notes. "
        "Reformatting is NOT outside knowledge. "
        "Only reply \"I don't find that in your notes.\" when the notes "
        "truly do not contain the information being asked about. "
        "Do not invent facts, numbers, names, or dates that are not in the notes.\n\n"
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

@app.post("/chat/stream")
def chat_stream(req: ChatRequest):
    """
    Streaming version of /chat.
    Wrapped in try/finally so a client abort (Stop button) still saves
    the partial reply that was generated before the disconnect.
    """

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
    conn.close()

    history = [{"role": r["role"], "content": r["content"]} for r in rows]

    system_prompt = (
        "Answer using ONLY the facts in the notes below. "
        "You may freely reformat, summarize, reorganize, or restructure "
        "information from the notes — for example into tables, bullet lists, "
        "numbered lists, code blocks, headings, or comparisons — as long as "
        "the underlying facts come from the notes. "
        "Reformatting is NOT outside knowledge. "
        "Only reply \"I don't find that in your notes.\" when the notes "
        "truly do not contain the information being asked about. "
        "Do not invent facts, numbers, names, or dates that are not in the notes.\n\n"
        f"NOTES:\n{note['content']}"
    )

    full_messages = (
        [{"role": "system", "content": system_prompt}]
        + history
        + [{"role": "user", "content": req.message}]
    )

    def event_generator():
        full_reply = ""
        provider_name = "none"
        stream = None

        try:
            for p in PROVIDERS:
                if not p["api_key"]:
                    continue
                try:
                    client = OpenAI(
                        base_url=p["base_url"],
                        api_key=p["api_key"],
                        timeout=60.0,
                    )
                    kwargs = {
                        "model": p["model"],
                        "messages": full_messages,
                        "stream": True,
                    }
                    if "max_tokens" in p:
                        kwargs["max_tokens"] = p["max_tokens"]
                    if "extra_body" in p:
                        kwargs["extra_body"] = p["extra_body"]

                    stream = client.chat.completions.create(**kwargs)

                    first_token = None
                    for chunk in stream:
                        if chunk.choices and chunk.choices[0].delta.content:
                            first_token = chunk.choices[0].delta.content
                            break
                    if first_token is None:
                        try:
                            stream.close()
                        except Exception:
                            pass
                        stream = None
                        continue

                    provider_name = p["name"]
                    yield f"data: {json.dumps({'provider': provider_name})}\n\n"

                    full_reply += first_token
                    yield f"data: {json.dumps({'token': first_token}, ensure_ascii=False)}\n\n"

                    for chunk in stream:
                        if chunk.choices and chunk.choices[0].delta.content:
                            token = chunk.choices[0].delta.content
                            full_reply += token
                            yield f"data: {json.dumps({'token': token}, ensure_ascii=False)}\n\n"

                    yield "data: [DONE]\n\n"
                    return
                except RateLimitError:
                    continue
                except Exception:
                    continue

            yield f"data: {json.dumps({'error': 'All providers failed.'})}\n\n"
            yield "data: [DONE]\n\n"

        except GeneratorExit:
            # Client disconnected (Stop button / closed tab).
            # Re-raise so Python knows we're shutting down cleanly.
            raise
        finally:
            # Always close the upstream HTTP stream so the provider stops generating.
            if stream is not None:
                try:
                    stream.close()
                except Exception:
                    pass

            # Save whatever we accumulated (full reply OR partial reply).
            if full_reply and provider_name != "none":
                try:
                    conn2 = get_conn()
                    conn2.execute(
                        "INSERT INTO messages (note_id, role, content, provider) VALUES (?, ?, ?, ?)",
                        (req.note_id, "user", req.message, None),
                    )
                    conn2.execute(
                        "INSERT INTO messages (note_id, role, content, provider) VALUES (?, ?, ?, ?)",
                        (req.note_id, "assistant", full_reply, provider_name),
                    )
                    conn2.commit()
                    conn2.close()
                except Exception:
                    pass

    return StreamingResponse(event_generator(), media_type="text/event-stream")
@app.put("/notes/{note_id}")
def update_note(note_id: int, note: NoteUpdate):
    conn = get_conn()
    existing = conn.execute(
        "SELECT id FROM notes WHERE id = ?", (note_id,)
    ).fetchone()
    if not existing:
        conn.close()
        raise HTTPException(404, "Note not found")
    conn.execute(
        "UPDATE notes SET title = ?, content = ? WHERE id = ?",
        (note.title, note.content, note_id),
    )
    conn.commit()
    conn.close()
    return {"id": note_id, "title": note.title}