from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import sentiment                        # Sentiment analysis routes
app = FastAPI(title="AI Stock Sentiment", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],          # React dev server
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(sentiment.router, prefix="/api", tags=["Sentiment"])
@app.get("/")
def root():
    return {"status": "running"}
