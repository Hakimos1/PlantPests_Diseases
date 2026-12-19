from google import genai
from google.genai import types

from app.config import settings

client = genai.Client(
    api_key=settings.GEMINI_API_KEY,
    http_options=types.HttpOptions(timeout=30_000),  # Millisekunden, also 30 s
)

print("Key geladen:", bool(settings.GEMINI_API_KEY))
print("Modell:", settings.GEMINI_MODEL)

response = client.models.generate_content(
    model=settings.GEMINI_MODEL,
    contents="Nenne drei typische Symptome der Kraut- und Braunfäule an Tomaten.",
)
print(response.text)