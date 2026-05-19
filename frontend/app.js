const API_URL = 'http://localhost:8000/api';
let portfolios = {};
let currentPortfolioId = null;

// DOM Elements
const portfolioList = document.getElementById('portfolio-list');
const newPortfolioNameInput = document.getElementById('new-portfolio-name');
// const createBtn = document.getElementById('btn-create-portfolio'); // <-- Make sure this matches!
const btnCreatePortfolio = document.getElementById('btn-create-portfolio');
const portfolioDetails = document.getElementById('portfolio-details');
const noSelectionMsg = document.getElementById('no-selection-msg');
const currentPortfolioTitle = document.getElementById('current-portfolio-title');
const totalYieldEl = document.getElementById('total-yield');
const holdingsTableBody = document.querySelector('#holdings-table tbody');
const addStockForm = document.getElementById('add-stock-form');
const newsFeed = document.getElementById('news-feed');

// --- API Calls ---
async function fetchPortfolios() {
    const res = await fetch(`${API_URL}/portfolios`);
    portfolios = await res.json();
    renderSidebar();
}

async function savePortfolio(portfolio) {
    await fetch(`${API_URL}/portfolios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(portfolio)
    });
    fetchPortfolios();
}

async function fetchNews(portfolioId) {
    const res = await fetch(`${API_URL}/portfolios/${portfolioId}/news`);
    return await res.json();
}

// --- Logic & Calculations ---
function calculateYield(portfolio) {
    let totalWeightedYield = 0;
    let totalWeight = 0;

    portfolio.stocks.forEach(stock => {
        const stockYield = ((stock.current_price - stock.avg_buy_price) / stock.avg_buy_price) * 100;
        // Weighted yield contribution
        totalWeightedYield += stockYield * (stock.weight / 100);
        totalWeight += stock.weight;
    });

    return totalWeightedYield;
}

// --- UI Rendering ---
function renderSidebar() {
    portfolioList.innerHTML = '';
    Object.values(portfolios).forEach(p => {
        const li = document.createElement('li');
        li.textContent = p.name;
        li.addEventListener('click', () => selectPortfolio(p.id));
        portfolioList.appendChild(li);
    });
}

async function selectPortfolio(id) {
    currentPortfolioId = id;
    noSelectionMsg.classList.add('hidden');
    portfolioDetails.classList.remove('hidden');
    
    const portfolio = portfolios[id];
    currentPortfolioTitle.textContent = portfolio.name;
    
    // Render holdings & yield
    renderHoldings(portfolio);
    
    // Fetch and render news
    const news = await fetchNews(id);
    renderNews(news);
}

function renderHoldings(portfolio) {
    holdingsTableBody.innerHTML = '';
    
    portfolio.stocks.forEach(stock => {
        const stockYield = ((stock.current_price - stock.avg_buy_price) / stock.avg_buy_price) * 100;
        const row = document.createElement('tr');
        
        row.innerHTML = `
            <td><strong>${stock.ticker}</strong></td>
            <td>${stock.weight}%</td>
            <td>$${stock.avg_buy_price.toFixed(2)}</td>
            <td>$${stock.current_price.toFixed(2)}</td>
            <td class="${stockYield >= 0 ? 'positive' : 'negative'}">${stockYield.toFixed(2)}%</td>
        `;
        holdingsTableBody.appendChild(row);
    });

    const totalYield = calculateYield(portfolio);
    totalYieldEl.textContent = `${totalYield.toFixed(2)}%`;
    totalYieldEl.className = totalYield >= 0 ? 'positive' : 'negative';
}

function renderNews(newsItems) {
    newsFeed.innerHTML = '';
    if (newsItems.length === 0) {
        newsFeed.innerHTML = '<p>No news available for the stocks in this portfolio.</p>';
        return;
    }
    
    newsItems.forEach(item => {
        const div = document.createElement('div');
        div.className = 'news-card';
        div.innerHTML = `
            <div class="news-source">[${item.ticker}] ${item.source}</div>
            <div>${item.headline}</div>
        `;
        newsFeed.appendChild(div);
    });
}

// --- Event Listeners ---
btnCreatePortfolio.addEventListener('click', () => {
    // This variable name must match the 'const' definition above exactly!
    const name = newPortfolioNameInput.value.trim();
    if (!name) return;
    
    const id = 'port_' + Date.now();
    const newPortfolio = { id, name, stocks: [] };
    
    savePortfolio(newPortfolio);
    newPortfolioNameInput.value = '';

    if (typeof renderPortfolioList === 'function') {
        renderPortfolioList();
    }
});

addStockForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!currentPortfolioId) return;

    const newStock = {
        ticker: document.getElementById('stock-ticker').value.toUpperCase(),
        weight: parseFloat(document.getElementById('stock-weight').value),
        avg_buy_price: parseFloat(document.getElementById('stock-buy-price').value),
        current_price: parseFloat(document.getElementById('stock-curr-price').value)
    };

    portfolios[currentPortfolioId].stocks.push(newStock);
    savePortfolio(portfolios[currentPortfolioId]);
    
    // UI update immediate reflection
    renderHoldings(portfolios[currentPortfolioId]);
    addStockForm.reset();
});

// Initial Load
fetchPortfolios();