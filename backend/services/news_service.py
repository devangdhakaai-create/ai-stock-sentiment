import httpx                                          # Async HTTP client
import re
from bs4 import BeautifulSoup                        # HTML parsing

# Free news sources - no API key needed
SOURCES = {
    "reuters":  "https://feeds.reuters.com/reuters/businessNews",
    "yahoo":    "https://finance.yahoo.com/rss/headline?s={ticker}",
    "seeking":  "https://seekingalpha.com/api/sa/combined/{ticker}.xml",
}

async def fetch_news(ticker: str, limit: int = 10) -> list[dict]:
    """
    Yahoo Finance RSS se real news headlines scrape karo.
    Free, no API key, works for any stock ticker.
    """
    url = f"https://finance.yahoo.com/rss/headline?s={ticker.upper()}"
    headlines = []

    try:
        async with httpx.AsyncClient(timeout=10, follow_redirects=True) as client:
            headers = {"User-Agent": "Mozilla/5.0"}   # Bot detection bypass
            resp = await client.get(url, headers=headers)
            resp.raise_for_status()

            soup = BeautifulSoup(resp.text, "xml")     # RSS XML parse karo
            items = soup.find_all("item")[:limit]      # Top N headlines

            for item in items:
                title = item.find("title")
                desc  = item.find("description")
                pub   = item.find("pubDate")
                link  = item.find("link")

                if title:
                    # HTML tags remove karo description se
                    clean_desc = BeautifulSoup(
                        desc.text if desc else "", "html.parser"
                    ).get_text()[:200] if desc else ""

                    headlines.append({
                        "title":       title.text.strip(),
                        "description": clean_desc.strip(),
                        "published":   pub.text.strip() if pub else "",
                        "url":         link.text.strip() if link else "",
                        "source":      "Yahoo Finance",
                    })
    except Exception as e:
        # News fetch fail hone pe empty list return karo - graceful fallback
        print(f"News fetch error for {ticker}: {e}")

    return headlines
