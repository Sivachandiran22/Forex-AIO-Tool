// ===== ForexCalc Pro — All-in-One Forex Calculator =====

// --- Tab Navigation ---
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.calc-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('panel-' + btn.dataset.tab).classList.add('active');
  });
});

// --- Pip Lot Type toggle ---
document.getElementById('pip-lot-type').addEventListener('change', function() {
  document.getElementById('pip-custom-wrap').style.display = this.value === 'custom' ? '' : 'none';
});

// --- Swap direction toggle ---
document.getElementById('swap-direction').addEventListener('change', function() {
  const isPip2Price = this.value === 'pip2price';
  document.getElementById('swap-pips-wrap').style.display = isPip2Price ? '' : 'none';
  document.getElementById('swap-price-wrap').style.display = isPip2Price ? 'none' : '';
});

// --- Utility Functions ---
function getPipSize(pair) {
  pair = pair.toUpperCase();
  if (pair.includes('XAU')) return 0.10;
  if (pair.includes('JPY')) return 0.01;
  return 0.0001;
}

function getContractSize(pair) {
  if (pair.toUpperCase().includes('XAU')) return 100; // 100 oz per lot for gold
  return 100000;
}

function getPipValueUSD(pair, lots) {
  const pipSize = getPipSize(pair);
  const contractSize = getContractSize(pair);
  const units = lots * contractSize;

  // For pairs where USD is the quote currency (EUR/USD, GBP/USD, AUD/USD, NZD/USD, XAU/USD)
  // pip value in USD = units * pipSize
  const quoteIsUSD = pair.endsWith('USD');
  if (quoteIsUSD) {
    return units * pipSize;
  }

  // For pairs where USD is the base currency (USD/JPY, USD/CHF, USD/CAD)
  // We'd need the exchange rate to convert, but we'll approximate
  // pip value = units * pipSize / exchangeRate — use 1.0 as approximation
  // In practice, for USD/JPY at ~150: pip value ≈ 100000 * 0.01 / 150 ≈ $6.67
  // We'll use approximate rates for common pairs
  const approxRates = {
    'USD/JPY': 155, 'USD/CHF': 0.90, 'USD/CAD': 1.37,
    'EUR/GBP': 0.86, 'EUR/JPY': 164, 'GBP/JPY': 195
  };
  const rate = approxRates[pair] || 1.0;
  return units * pipSize / rate;
}

function fmt(val, decimals = 2) {
  if (isNaN(val) || !isFinite(val)) return '—';
  return val.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

function fmtCurrency(val, currency = 'USD') {
  if (isNaN(val) || !isFinite(val)) return '—';
  const symbols = { USD: '$', EUR: '€', GBP: '£' };
  const sym = symbols[currency] || '$';
  return sym + fmt(Math.abs(val));
}

// --- 1. LOT SIZE CALCULATOR ---
function calcLot() {
  const balance = parseFloat(document.getElementById('lot-balance').value);
  const riskPct = parseFloat(document.getElementById('lot-risk').value);
  const pair = document.getElementById('lot-pair').value;
  const slPips = parseFloat(document.getElementById('lot-sl').value);
  const acctCurrency = document.getElementById('lot-acct-currency').value;

  if (!balance || !riskPct || !slPips) return;

  const riskAmount = balance * (riskPct / 100);
  // pip value for 1 standard lot
  const pipVal1Lot = getPipValueUSD(pair, 1);
  const lotSize = riskAmount / (slPips * pipVal1Lot);
  const units = lotSize * getContractSize(pair);
  const actualPipVal = pipVal1Lot * lotSize;

  document.getElementById('lot-result').textContent = fmt(lotSize, 4);
  document.getElementById('lot-risk-amt').textContent = fmtCurrency(riskAmount, acctCurrency);
  document.getElementById('lot-pip-val').textContent = fmtCurrency(actualPipVal, acctCurrency) + '/pip';
  document.getElementById('lot-units').textContent = fmt(units, 0);
  document.getElementById('lot-mini').textContent = fmt(lotSize * 10, 2);
  document.getElementById('lot-micro').textContent = fmt(lotSize * 100, 2);
}

// --- 2. PIP VALUE CALCULATOR ---
function calcPip() {
  const pair = document.getElementById('pip-pair').value;
  const lotType = document.getElementById('pip-lot-type').value;
  const numLots = parseFloat(document.getElementById('pip-lots').value) || 1;
  const acct = document.getElementById('pip-acct').value;

  let lotMultiplier;
  if (lotType === 'custom') {
    lotMultiplier = parseFloat(document.getElementById('pip-custom-lot').value) || 1;
  } else if (lotType === 'mini') {
    lotMultiplier = 0.1;
  } else if (lotType === 'micro') {
    lotMultiplier = 0.01;
  } else {
    lotMultiplier = 1;
  }

  const effectiveLots = lotMultiplier * numLots;
  const pipVal = getPipValueUSD(pair, effectiveLots);
  const pipValStd = getPipValueUSD(pair, 1);
  const units = effectiveLots * getContractSize(pair);

  document.getElementById('pip-result').textContent = fmtCurrency(pipVal, acct);
  document.getElementById('pip-std').textContent = fmtCurrency(pipValStd, acct);
  document.getElementById('pip-mini').textContent = fmtCurrency(pipValStd * 0.1, acct);
  document.getElementById('pip-micro').textContent = fmtCurrency(pipValStd * 0.01, acct);
  document.getElementById('pip-units').textContent = fmt(units, 0);
}

// --- 3. PROFIT/LOSS CALCULATOR ---
function calcProfit() {
  const pair = document.getElementById('pnl-pair').value;
  const direction = document.getElementById('pnl-dir').value;
  const lots = parseFloat(document.getElementById('pnl-lots').value);
  const entry = parseFloat(document.getElementById('pnl-entry').value);
  const exit = parseFloat(document.getElementById('pnl-exit').value);
  const acct = document.getElementById('pnl-acct').value;

  if (!lots || !entry || !exit) return;

  const pipSize = getPipSize(pair);
  let priceDiff = direction === 'buy' ? exit - entry : entry - exit;
  let pips = priceDiff / pipSize;
  const pipVal = getPipValueUSD(pair, lots);
  const profit = pips * pipVal;
  const pctChange = ((exit - entry) / entry * 100);
  const tradeValue = lots * getContractSize(pair) * entry;

  const resultEl = document.getElementById('pnl-result');
  resultEl.textContent = (profit >= 0 ? '+' : '-') + fmtCurrency(Math.abs(profit), acct);
  resultEl.style.background = profit >= 0
    ? 'linear-gradient(135deg, #10b981, #06b6d4)'
    : 'linear-gradient(135deg, #ef4444, #f97316)';
  resultEl.style.webkitBackgroundClip = 'text';

  document.getElementById('pnl-pips').textContent = fmt(pips, 1) + ' pips';
  document.getElementById('pnl-pips').className = 'result-value ' + (pips >= 0 ? 'profit' : 'loss');
  document.getElementById('pnl-pipval').textContent = fmtCurrency(pipVal, acct) + '/pip';
  document.getElementById('pnl-tradeval').textContent = fmtCurrency(tradeValue, acct);
  document.getElementById('pnl-change').textContent = fmt(pctChange, 4) + '%';
}

// --- 4. MARGIN CALCULATOR ---
function calcMargin() {
  const pair = document.getElementById('margin-pair').value;
  const lots = parseFloat(document.getElementById('margin-lots').value);
  const leverage = parseFloat(document.getElementById('margin-leverage').value);
  const price = parseFloat(document.getElementById('margin-price').value);
  const acct = document.getElementById('margin-acct').value;
  const balance = parseFloat(document.getElementById('margin-balance').value);

  if (!lots || !leverage || !price) return;

  const contractSize = getContractSize(pair);
  const positionValue = lots * contractSize * price;
  const requiredMargin = positionValue / leverage;
  const freeMargin = balance - requiredMargin;
  const marginLevel = (balance / requiredMargin) * 100;

  document.getElementById('margin-result').textContent = fmtCurrency(requiredMargin, acct);
  document.getElementById('margin-pos').textContent = fmtCurrency(positionValue, acct);
  document.getElementById('margin-lev').textContent = '1:' + leverage;
  document.getElementById('margin-free').textContent = fmtCurrency(freeMargin, acct);
  document.getElementById('margin-free').className = 'result-value ' + (freeMargin >= 0 ? 'profit' : 'loss');
  document.getElementById('margin-level').textContent = fmt(marginLevel, 1) + '%';
  document.getElementById('margin-level').className = 'result-value ' + (marginLevel >= 200 ? 'profit' : marginLevel >= 100 ? '' : 'loss');
}

// --- 5. RISK/REWARD CALCULATOR ---
function calcRisk() {
  const entry = parseFloat(document.getElementById('rr-entry').value);
  const sl = parseFloat(document.getElementById('rr-sl').value);
  const tp = parseFloat(document.getElementById('rr-tp').value);
  const direction = document.getElementById('rr-dir').value;
  const balance = parseFloat(document.getElementById('rr-balance').value);
  const lots = parseFloat(document.getElementById('rr-lots').value);
  const pair = document.getElementById('rr-pair').value;

  if (!entry || !sl || !tp) return;

  const pipSize = getPipSize(pair);
  let riskPips, rewardPips;

  if (direction === 'buy') {
    riskPips = (entry - sl) / pipSize;
    rewardPips = (tp - entry) / pipSize;
  } else {
    riskPips = (sl - entry) / pipSize;
    rewardPips = (entry - tp) / pipSize;
  }

  const ratio = rewardPips / riskPips;
  const pipVal = getPipValueUSD(pair, lots || 1);
  const riskAmt = Math.abs(riskPips) * pipVal;
  const rewardAmt = Math.abs(rewardPips) * pipVal;
  const pctRisk = (riskAmt / balance) * 100;

  document.getElementById('rr-result').textContent = '1 : ' + fmt(ratio, 2);
  document.getElementById('rr-risk-pips').textContent = fmt(Math.abs(riskPips), 1) + ' pips';
  document.getElementById('rr-reward-pips').textContent = fmt(Math.abs(rewardPips), 1) + ' pips';
  document.getElementById('rr-risk-amt').textContent = '-' + fmtCurrency(riskAmt);
  document.getElementById('rr-reward-amt').textContent = '+' + fmtCurrency(rewardAmt);
  document.getElementById('rr-pct').textContent = fmt(pctRisk, 2) + '%';
  document.getElementById('rr-pct').className = 'result-value ' + (pctRisk <= 2 ? 'profit' : pctRisk <= 5 ? '' : 'loss');

  // Visual bar
  const totalPips = Math.abs(riskPips) + Math.abs(rewardPips);
  const riskWidth = (Math.abs(riskPips) / totalPips) * 100;
  document.getElementById('rr-bar-risk').style.width = riskWidth + '%';
  document.getElementById('rr-bar-reward').style.width = (100 - riskWidth) + '%';
}

// --- 6. PIP TO PRICE CONVERTER ---
function calcSwap() {
  const pair = document.getElementById('swap-pair').value;
  const direction = document.getElementById('swap-direction').value;
  const pipSize = getPipSize(pair);
  const basePrice = parseFloat(document.getElementById('swap-base').value);

  let pips, priceMove;

  if (direction === 'pip2price') {
    pips = parseFloat(document.getElementById('swap-pips').value);
    if (isNaN(pips)) return;
    priceMove = pips * pipSize;
    document.getElementById('swap-result').textContent = priceMove.toFixed(pair.includes('JPY') ? 3 : 5);
  } else {
    priceMove = parseFloat(document.getElementById('swap-price').value);
    if (isNaN(priceMove)) return;
    pips = priceMove / pipSize;
    document.getElementById('swap-result').textContent = fmt(pips, 1) + ' pips';
  }

  const decimals = pair.includes('JPY') ? 3 : (pair.includes('XAU') ? 2 : 5);
  document.getElementById('swap-pipsize').textContent = pipSize.toFixed(pair.includes('JPY') ? 2 : 4);
  document.getElementById('swap-move').textContent = priceMove.toFixed(decimals);

  if (!isNaN(basePrice)) {
    document.getElementById('swap-up').textContent = (basePrice + priceMove).toFixed(decimals);
    document.getElementById('swap-down').textContent = (basePrice - priceMove).toFixed(decimals);
  } else {
    document.getElementById('swap-up').textContent = '—';
    document.getElementById('swap-down').textContent = '—';
  }
}

// --- Initialize with default calculations ---
window.addEventListener('DOMContentLoaded', () => {
  calcLot();
  calcPip();
});
