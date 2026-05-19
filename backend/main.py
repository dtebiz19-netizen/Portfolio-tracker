import os
import json
from typing import Dict, List
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(
    title="Simulated Stock Portfolio API",
    description="Backend API for managing multiple stock portfolios, weights, yields, and news.",
    version="1.0.0"
)

# Enable CORS so your frontend can communicate with the backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify your frontend origin
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_FILE = os.path.join(os.path.dirname(__file__), "portfolios.json")

# --- Pydantic Models for AI/API Data Validation ---
class StockItem(BaseModel):
    ticker: str
    weight: float       # Percentage (e.g., 25.0 for 25%)
    avg_buy_price: float
    current_price: float

class Portfolio(BaseModel):
    id: str
    name: str
    stocks: List[StockItem]

# --- Helper Functions for JSON Persistence ---
def load_data() -> Dict[str, Portfolio]:
    if not os.path.exists(DATA_FILE):
        return {}
    try:
        with open(DATA_FILE, "r") as f:
            data = json.load(f)
            return data
    except json.JSONDecodeError:
        return {}

def save_data(data: Dict):
    with open(DATA_FILE, "w") as f:
        json.dump(data, f, indent=4)

# --- Mock News Generator ---
def get_mock_news(ticker: str) -> List[Dict[str, str]]:
    """Generates simulated news for a given ticker."""
    return [
        {"ticker": ticker, "headline": f"{ticker} announces impressive Q3 earnings beating expectations.", "source": "Financial Times"},
        {"ticker": ticker, "headline": f"Market analysts debate the long-term growth trajectory of {ticker}.", "source": "Bloomberg"}
    ]

# --- API Endpoints ---

@app.get("/api/portfolios", response_model=Dict[str, Portfolio])
def get_portfolios():
    """Retrieve all portfolios."""
    return load_data()

@app.post("/api/portfolios")
def save_portfolio(portfolio: Portfolio):
    """Create or update a portfolio."""
    data = load_data()
    data[portfolio.id] = portfolio.dict()
    save_data(data)
    return {"status": "success", "message": f"Portfolio '{portfolio.name}' saved."}

@app.delete("/api/portfolios/{portfolio_id}")
def delete_portfolio(portfolio_id: str):
    """Delete a portfolio by ID."""
    data = load_data()
    if portfolio_id in data:
        del data[portfolio_id]
        save_data(data)
        return {"status": "success", "message": "Portfolio deleted."}
    raise HTTPException(status_code=404, detail="Portfolio not found")

@app.get("/api/portfolios/{portfolio_id}/news")
def get_portfolio_news(portfolio_id: str):
    """Fetch aggregated news for all stocks inside a specific portfolio."""
    data = load_data()
    if portfolio_id not in data:
        raise HTTPException(status_code=404, detail="Portfolio not found")
    
    portfolio = data[portfolio_id]
    aggregated_news = []
    for stock in portfolio.get("stocks", []):
        aggregated_news.extend(get_mock_news(stock["ticker"]))
    
    return aggregated_news


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="localhost", port=8000, reload=True)