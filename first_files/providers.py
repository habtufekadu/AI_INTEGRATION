PROVIDERS = [
    {
        "name": "Google AI Studio",
        "base_url": "https://generativelanguage.googleapis.com/v1beta/openai",
        "api_key_env": "GOOGLE_API_KEY",
        "model": "gemini-2.5-flash",
        "notes": "~15 RPM, ~1,500 RPD free tier. No card.",
    },
    {
        "name": "Groq",
        "base_url": "https://api.groq.com/openai/v1",
        "api_key_env": "GROQ_API_KEY",
        "model": "openai/gpt-oss-120b",
        "notes": "Existing working setup. ~100 RPD on this model. Backup.",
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