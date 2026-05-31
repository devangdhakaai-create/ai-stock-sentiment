from fastapi import APIRouter, HTTPException, Query
from services.news_service import fetch_news
from services.ai_service   import analyze_sentiment_batch

router = APIRouter()

# Popular tickers for quick access buttons
POPULAR = ["AAPL", "TSLA", "NVDA", "MSFT", "AMZN", "GOOGL", "META", "NFLX"]


@router.get("/sentiment/{ticker}")
async def get_sentiment(
    ticker: str,
    limit: int = Query(default=8, ge=3, le=15)      # 3-15 headlines, default 8
):
    """
    Main endpoint: ticker lo, news scrape karo, AI sentiment analyze karo.
    Frontend is ek call se saara data pata hai.
    """
    ticker = ticker.upper().strip()

    if len(ticker) > 10:
        raise HTTPException(400, "Invalid ticker symbol")

    # Step 1: News fetch karo
    headlines = await fetch_news(ticker, limit)

    # Step 2: Groq AI se batch sentiment analysis
    analysis  = analyze_sentiment_batch(ticker, headlines)

    # Step 3: Headlines ko analysis ke saath merge karo
    enriched = []
    analysis_map = {
        item["index"] - 1: item
        for item in analysis.get("headlines_analysis", [])
    }

    for i, h in enumerate(headlines):
        ai_info = analysis_map.get(i, {})
        enriched.append({
            **h,                                      # Original headline data
            "sentiment": ai_info.get("sentiment", "Neutral"),
            "impact":    ai_info.get("impact", "Medium"),
        })

    return {
        "ticker":     ticker,
        "headline_count": len(headlines),
        **analysis,                                   # AI analysis spread karo
        "headlines":  enriched,
    }


@router.get("/popular")
def get_popular_tickers():
    """Frontend ke quick-select buttons ke liye popular tickers"""
    return {"tickers": POPULAR}


@router.get("/multi-sentiment")
async def multi_sentiment(tickers: str = Query(..., description="Comma separated: AAPL,TSLA,NVDA")):
    """
    Multiple tickers ek saath analyze karo for comparison chart.
    Example: /api/multi-sentiment?tickers=AAPL,TSLA,NVDA
    """
    ticker_list = [t.strip().upper() for t in tickers.split(",")][:5]  # Max 5

    results = []
    for ticker in ticker_list:
        headlines = await fetch_news(ticker, limit=5)     # Comparison ke liye 5 headlines kaafi
        analysis  = analyze_sentiment_batch(ticker, headlines)
        results.append({
            "ticker":           ticker,
            "sentiment_score":  analysis.get("sentiment_score", 0),
            "overall_sentiment":analysis.get("overall_sentiment", "Neutral"),
            "risk_level":       analysis.get("risk_level", "Medium"),
        })

    return {"comparison": results}
