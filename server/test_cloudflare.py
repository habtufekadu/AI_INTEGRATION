"""
test_cloudflare.py — standalone check that the Cloudflare key + model work.
Run it BEFORE adding Cloudflare to PROVIDERS in main.py.

Reads two values from .env:
  CLOUDFLARE_ACCOUNT_ID  (32-char hex, from the Cloudflare dashboard)
  CLOUDFLARE_API_TOKEN   (token with "Workers AI Read" permission)
"""

import os
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()

account_id = os.getenv("CLOUDFLARE_ACCOUNT_ID", "").strip()
api_token = os.getenv("CLOUDFLARE_API_TOKEN", "").strip()

# Fail early with a clear message if either .env value is missing.
if not account_id:
    raise SystemExit("CLOUDFLARE_ACCOUNT_ID missing from .env")
if not api_token:
    raise SystemExit("CLOUDFLARE_API_TOKEN missing from .env")

# Cloudflare's OpenAI-compatible endpoint puts the account ID inside the URL.
# This is different from Google/Groq/NVIDIA, where the URL is fixed.
base_url = f"https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/v1"

c = OpenAI(base_url=base_url, api_key=api_token, timeout=30.0)

try:
    r = c.chat.completions.create(
        # Llama 3.3 70B — a plain instruct model (no hidden reasoning tokens),
        # listed as free/active on Cloudflare's catalog.
        model="@cf/meta/llama-3.3-70b-instruct-fp8-fast",
        messages=[{"role": "user", "content": "What is 7 plus 5?"}],
        max_tokens=64,
    )
    print("finish_reason:", r.choices[0].finish_reason)
    print("content:", repr(r.choices[0].message.content))
except Exception as e:
    print("ERROR:", type(e).__name__, str(e)[:400])