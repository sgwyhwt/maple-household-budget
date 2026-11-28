// Maple Household budget site. Hash routes, localStorage, no network.
// #/  dashboard, #/transactions, #/budget, #/goals, #/bills, #/reports
// window.__shotReady is false while a page renders and true once on screen.
import { CATEGORIES, DEFAULT_TRANSACTIONS, DEFAULT_GOALS, DEFAULT_BILLS, MONTHS, fmt } from './data.js';
import { dashboard, transactionsPage, budgetPage, goalsPage, billsPage, reportsPage, missing } from './views.js';
const app = document.getElementById('app');
const KEY = 'maple-household-v1';
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.transactions) return s; } catch {}
  return { transactions: DEFAULT_TRANSACTIONS, goals: DEFAULT_GOALS, bills: DEFAULT_BILLS, plans: Object.fromEntries(CATEGORIES.map((c) => [c.id, c.planned])) };
}
let state = load();
function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
const catName = (id) => (CATEGORIES.find((c) => c.id === id) || { name: id }).name;
function month() { return document.getElementById('month').value; }
function spentByCat() { const m = {}; state.transactions.filter((t) => t.type === 'expense').forEach((t) => { m[t.cat] = (m[t.cat] || 0) + t.amount; }); return m; }
function drawBarChart(cv, labels, values, color) {
  const ctx = cv.getContext('2d'); const W = cv.width, H = cv.height; ctx.clearRect(0, 0, W, H);
  const max = Math.max(...values) * 1.1; const bw = 90, gap = 50;
  values.forEach((v, i) => { const h = (v / max) * (H - 60); const x = 40 + i * (bw + gap); ctx.fillStyle = color; ctx.fillRect(x, H - 40 - h, bw, h); ctx.fillStyle = '#111'; ctx.font = '14px system-ui'; ctx.textAlign = 'center'; ctx.fillText('$' + v.toLocaleString(), x + bw / 2, H - 50 - h); ctx.fillText(labels[i], x + bw / 2, H - 18); });
}
function drawCatChart(cv, cats) {
  const ctx = cv.getContext('2d'); const W = cv.width, H = cv.height; ctx.clearRect(0, 0, W, H);
  const s = spentByCat(); const items = cats.filter((c) => s[c.id]).sort((a, b) => s[b.id] - s[a.id]).slice(0, 6);
  const max = Math.max(...items.map((c) => s[c.id])) * 1.1; const bw = 80, gap = 30;
  items.forEach((c, i) => { const h = (s[c.id] / max) * (H - 60); const x = 30 + i * (bw + gap); ctx.fillStyle = c.color; ctx.fillRect(x, H - 40 - h, bw, h); ctx.fillStyle = '#111'; ctx.font = '13px system-ui'; ctx.textAlign = 'center'; ctx.fillText('$' + Math.round(s[c.id]), x + bw / 2, H - 50 - h); ctx.fillText(c.name.split(' ')[0], x + bw / 2, H - 18); });
}
function render() {
  window.__shotReady = false;
  const hash = location.hash || '#/';
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.getAttribute('href') === hash || (hash === '#/' && a.getAttribute('href') === '#/')));
  const m = MONTHS[month()];
  const expenses = state.transactions.filter((t) => t.type === 'expense');
  const incomeTx = state.transactions.filter((t) => t.type === 'income');
  const spent = expenses.reduce((a, t) => a + t.amount, 0);
  const income = incomeTx.reduce((a, t) => a + t.amount, 0);
  const saved = income - spent;
  const sbc = spentByCat();
  if (hash === '#/' || hash === '') {
    const top = CATEGORIES.map((c) => ({ ...c, spent: sbc[c.id] || 0 })).sort((a, b) => b.spent - a.spent).slice(0, 5);
    app.innerHTML = dashboard({ summary: { income, spent, saved, rate: Math.round((saved / income) * 1000) / 10, top, upcoming: state.bills.slice(0, 4), goals: state.goals } });
    document.title = 'Maple Household — Family Budget';
  } else if (hash.startsWith('#/transactions')) {
    const q = (window.__q || '').toLowerCase(); const fcat = window.__fcat || '';
    const filtered = state.transactions.filter((t) => (!fcat || t.cat === fcat) && (!q || t.desc.toLowerCase().includes(q) || catName(t.cat).toLowerCase().includes(q)));
    app.innerHTML = transactionsPage({ categories: CATEGORIES, filtered, q: window.__q || '', fcat, expenseTotal: expenses.reduce((a, t) => a + t.amount, 0), incomeTotal: income });
    document.title = 'Transactions | Maple Household';
    const ff = document.getElementById('filter-form'); ff.addEventListener('submit', (e) => { e.preventDefault(); window.__q = document.getElementById('q').value; window.__fcat = document.getElementById('fcat').value; render(); });
    document.getElementById('clear-filter').addEventListener('click', () => { window.__q = ''; window.__fcat = ''; render(); });
    document.getElementById('export-csv').addEventListener('click', exportCsv);
    document.getElementById('add-form').addEventListener('submit', (e) => { e.preventDefault(); const f = new FormData(e.target); const amt = Number(f.get('amount')); if (!amt || amt <= 0) return; state.transactions.push({ id: 't' + Date.now(), date: f.get('date'), desc: String(f.get('desc')).trim(), cat: f.get('cat'), amount: amt, type: f.get('type') }); save(); render(); });
    app.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => { state.transactions = state.transactions.filter((t) => t.id !== b.dataset.del); save(); render(); }));
  } else if (hash.startsWith('#/budget')) {
    const plannedTotal = Object.values(state.plans).reduce((a, b) => a + b, 0);
    app.innerHTML = budgetPage({ categories: CATEGORIES.map((c) => ({ ...c, planned: state.plans[c.id] })), spentByCat: sbc, plannedTotal, spentTotal: spent });
    document.title = 'Budget | Maple Household';
    app.querySelectorAll('[data-plan]').forEach((inp) => inp.addEventListener('change', () => { state.plans[inp.dataset.plan] = Number(inp.value) || 0; save(); render(); }));
    app.querySelectorAll('[data-reset-plan]').forEach((b) => b.addEventListener('click', () => { const c = CATEGORIES.find((x) => x.id === b.dataset.resetPlan); state.plans[c.id] = c.planned; save(); render(); }));
    document.getElementById('reset-all-plans').addEventListener('click', () => { state.plans = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.planned])); save(); render(); });
  } else if (hash.startsWith('#/goals')) {
    app.innerHTML = goalsPage({ goals: state.goals, savedTotal: state.goals.reduce((a, g) => a + g.saved, 0), targetTotal: state.goals.reduce((a, g) => a + g.target, 0) });
    document.title = 'Savings goals | Maple Household';
    app.querySelectorAll('.goal-form').forEach((f) => f.addEventListener('submit', (e) => { e.preventDefault(); const amt = Number(new FormData(f).get('amount') || f.querySelector('input').value); const g = state.goals.find((x) => x.id === f.dataset.goal); if (g && amt > 0) { g.saved = Math.min(g.target, g.saved + amt); save(); render(); } }));
  } else if (hash.startsWith('#/bills')) {
    app.innerHTML = billsPage({ bills: state.bills, dueTotal: state.bills.reduce((a, b) => a + b.amount, 0), paidTotal: state.bills.filter((b) => b.paid).reduce((a, b) => a + b.amount, 0) });
    document.title = 'Bills | Maple Household';
    app.querySelectorAll('[data-bill]').forEach((b) => b.addEventListener('click', () => { const bill = state.bills.find((x) => x.id === b.dataset.bill); bill.paid = !bill.paid; save(); render(); }));
  } else if (hash.startsWith('#/reports')) {
    app.innerHTML = reportsPage({});
    document.title = 'Reports | Maple Household';
    drawBarChart(document.getElementById('chart-month'), ['Sep', 'Oct', 'Nov'], [5120, 4985, 4912], '#2563eb');
    drawCatChart(document.getElementById('chart-cat'), CATEGORIES);
    document.getElementById('export-csv').addEventListener('click', exportCsv);
  } else { app.innerHTML = missing(); }
  window.scrollTo(0, 0); window.__shotReady = true;
}
function exportCsv() {
  const rows = [['Date', 'Description', 'Category', 'Type', 'Amount']].concat(state.transactions.map((t) => [t.date, t.desc, catName(t.cat), t.type, t.amount.toFixed(2)]));
  const csv = rows.map((r) => r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'maple-household-november-2026.csv'; a.click(); URL.revokeObjectURL(a.href);
}
document.getElementById('month').addEventListener('change', render);
window.addEventListener('hashchange', render);
render();
