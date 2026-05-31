import os, json, re
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

client = Groq(api_key=os.getenv("GROQ_API_KEY"))
MODEL  = "llama-3.3-70b-versatile"


def analyze_sentiment_batch(ticker: str, headlines: list[dict]) -> dict:
    """
    Saare headlines ek saath Groq ko bhejo - ek API call mein sab analyze.
    Token efficient: individual calls ki jagah batch processing.
    """
    if not headlines:
        return _empty_result(ticker)

    # Headlines numbered list banao for AI
    news_text = "\n".join([
        f"{i+1}. {h['title']}"
        for i, h in enumerate(headlines)
    ])

    prompt = f"""You are a financial sentiment analyst. Analyze these {ticker} stock news headlines.
Return ONLY valid JSON, no markdown, no extra text.

Headlines:
{news_text}

Return this exact JSON:
{{
  "overall_sentiment": "Bullish" | "Bearish" | "Neutral",
  "sentiment_score": <number -100 to 100>,
  "confidence": <number 0-100>,
  "summary": "<2 sentence market outlook>",
  "key_themes": ["theme1", "theme2", "theme3"],
  "risk_level": "Low" | "Medium" | "High",
  "headlines_analysis": [
    {{"index": 1, "sentiment": "Positive"|"Negative"|"Neutral", "impact": "High"|"Medium"|"Low"}}
  ]
}}"""

    try:
        resp = client.chat.completions.create(
            model=MODEL,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.2,                          # Low temp = consistent JSON output
            max_tokens=1000,
        )
        raw = resp.choices[0].message.content.strip()
        match = re.search(r'\{.*\}', raw, re.DOTALL)  # JSON block extract karo
        return json.loads(match.group() if match else raw)
    except Exception as e:
        print(f"AI sentiment error: {e}")
        return _empty_result(ticker)


def _empty_result(ticker: str) -> dict:
    """News na mile ya AI fail ho toh fallback response"""
    return {
        "overall_sentiment": "Neutral",
        "sentiment_score": 0,
        "confidence": 0,
        "summary": f"No recent news found for {ticker}.",
        "key_themes": [],
        "risk_level": "Medium",
        "headlines_analysis": [],
    }
