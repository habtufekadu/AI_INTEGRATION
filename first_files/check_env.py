import os
from dotenv import load_dotenv

load_dotenv()  # reads .env from the current folder

for name in ["GOOGLE_API_KEY", "GROQ_API_KEY", "OPENROUTER_API_KEY"]:
    val = os.getenv(name)
    if val:
        print(f"{name}: loaded ({len(val)} chars, starts with {val[:4]}...)")
    else:
        print(f"{name}: MISSING")