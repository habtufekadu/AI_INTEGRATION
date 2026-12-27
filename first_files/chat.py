"""
chat.py
Fallback chat function: tries each configured provider in order.
If Google is rate-limited or errors, it automatically falls through to Groq.
"""

from openai import OpenAI, RateLimitError, AuthenticationError, APIError
from providers import get_active_providers


def chat(messages, temperature=0.7):
    """
    Send `messages` to the first provider that succeeds.

    Args:
        messages: list of {"role": "user"|"assistant"|"system", "content": str}
        temperature: sampling temperature (0.0 - 2.0)

    Returns:
        (reply_text: str, provider_name: str)

    Raises:
        RuntimeError if every configured provider fails.
    """
    providers = get_active_providers()
    if not providers:
        raise RuntimeError("No providers configured. Check your .env file.")

    errors = []
    for p in providers:
        try:
            client = OpenAI(
                base_url=p["base_url"],
                api_key=p["api_key"],
            )
            response = client.chat.completions.create(
                model=p["model"],
                messages=messages,
                temperature=temperature,
            )
            return response.choices[0].message.content, p["name"]

        except RateLimitError:
            errors.append(f"{p['name']}: rate limited (429)")
        except AuthenticationError:
            errors.append(f"{p['name']}: auth failed (401) — check key")
        except APIError as e:
            errors.append(f"{p['name']}: API error — {e}")

    raise RuntimeError(
        "All providers failed:\n  " + "\n  ".join(errors)
    )