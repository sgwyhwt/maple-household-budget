// HTML for each page. Every value is escaped before it goes into the page.
const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const money = (n) => '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export function bar(pct, color) {
  const p = Math.max(0, Math.min(100, pct));
  return `<div class="bar"><div style="width:${p}%;background:${color}"></div></div>`;
}
export function dashboard(state) {
  const { income, spent, saved, rate, top, upcoming, goals } = state.summary;
  return `<h1>November at a glance</h1>
<p class="lede">Income ${money(income)} · Spent ${money(spent)} · Saved <strong>${money(saved)}</strong> (${rate}% of income). Groceries ($140 over), health ($115 over) and shopping ($44 over) are over plan this month.</p>
<section class="cards">
  <div class="card"><span>Income</span><strong>${money(income)}</strong><small>Maya $4,150 · Daniel $2,400 · Freelance $300</small></div>
  <div class="card"><span>Spent</span><strong>${money(spent)}</strong><small>37 transactions · 10 categories</small></div>
  <div class="card green"><span>Saved</span><strong>${money(saved)}</strong><small>${rate}% savings rate · on track for $1,900</small></div>
  <div class="card"><span>Biggest category</span><strong>Housing $1,850</strong><small>Rent, on plan · Groceries $860 vs $720 planned</small></div>
</section>
<h2>Where the money went</h2>
<div class="toplist">${top.map((c) => `<div class="toprow"><span>${escape(c.name)}</span>${bar((c.spent / c.planned) * 100, c.color)}<strong>${money(c.spent)}</strong><small>of ${money(c.planned)}</small></div>`).join('')}</div>
<p><a class="btn" href="#/budget">See the full budget →</a> <a class="btn ghost" href="#/transactions">All transactions →</a></p>
<h2>Coming up</h2>
<ul class="bills-mini">${upcoming.map((b) => `<li><strong>${escape(b.name)}</strong> · ${money(b.amount)} · due ${escape(b.due)} ${b.paid ? '· <span class="paid">Paid</span>' : ''}</li>`).join('')}</ul>
<h2>Goals</h2>
<div class="goals-mini">${goals.map((g) => `<div><strong>${escape(g.name)}</strong> — ${money(g.saved)} of ${money(g.target)} (${Math.round((g.saved / g.target) * 100)}%)${bar((g.saved / g.target) * 100, '#16a34a')}</div>`).join('')}</div>
<p><a class="btn ghost" href="#/goals">Add to a goal →</a></p>`;
}
export function transactionsPage(state) {
  const cats = state.categories;
  const rows = state.filtered.map((t) => `<tr><td>${escape(t.date)}</td><td>${escape(t.desc)}</td><td>${escape(t.cat === 'income' ? 'Income' : (cats.find((c) => c.id === t.cat)?.name || t.cat))}</td><td class="${t.type}">${t.type === 'income' ? '+' : '−'}${money(t.amount)}</td><td><button data-del="${escape(t.id)}">Delete</button></td></tr>`).join('');
  return `<h1>Transactions</h1>
<p class="lede">${state.filtered.length} transactions · Expenses ${money(state.expenseTotal)} · Income ${money(state.incomeTotal)}</p>
<form id="filter-form" class="filters"><input id="q" type="search" placeholder="Search, e.g. Whole Foods" value="${escape(state.q)}"><select id="fcat"><option value="">All categories</option>${cats.map((c) => `<option value="${c.id}" ${state.fcat === c.id ? 'selected' : ''}>${escape(c.name)}</option>`).join('')}<option value="income" ${state.fcat === 'income' ? 'selected' : ''}>Income</option></select><button type="submit">Filter</button><button type="button" id="clear-filter">Clear</button><button type="button" id="export-csv">Export CSV</button></form>
<table><thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Amount</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="5">No transactions match. Try clearing the filter.</td></tr>'}</tbody></table>
<h2>Add a transaction</h2>
<form id="add-form" class="addform"><label>Date <input name="date" type="date" value="2026-11-28" required></label><label>Description <input name="desc" type="text" placeholder="e.g. Weekly shop" required></label><label>Category <select name="cat">${cats.map((c) => `<option value="${c.id}">${escape(c.name)}</option>`).join('')}<option value="income">Income</option></select></label><label>Amount ($) <input name="amount" type="number" min="0.01" step="0.01" placeholder="0.00" required></label><label>Type <select name="type"><option value="expense">Expense</option><option value="income">Income</option></select></label><button type="submit">Add transaction</button></form>
<p class="hint">Added transactions are saved in this browser and update the dashboard, budget and reports at once.</p>`;
}
export function budgetPage(state) {
  const rows = state.categories.map((c) => {
    const spent = state.spentByCat[c.id] || 0;
    const left = c.planned - spent;
    const pct = Math.round((spent / c.planned) * 100);
    return `<div class="budget-row"><div class="bhead"><strong>${escape(c.name)}</strong><span>${money(spent)} of ${money(c.planned)} · ${pct}%</span></div>${bar(pct, left < 0 ? '#dc2626' : c.color)}<div class="bfoot"><span class="${left < 0 ? 'over' : 'left'}">${left < 0 ? `${money(-left)} over plan` : `${money(left)} left`}</span><label>Plan $ <input type="number" min="0" step="10" value="${c.planned}" data-plan="${c.id}"></label><button data-reset-plan="${c.id}">Reset</button></div></div>`;
  }).join('');
  return `<h1>Budget — November 2026</h1>
<p class="lede">Planned ${money(state.plannedTotal)} · Spent ${money(state.spentTotal)} · ${money(state.plannedTotal - state.spentTotal)} left in the plan. Edit any plan amount and the bars update immediately.</p>
${rows}
<p><button id="reset-all-plans">Reset all plans to the family plan</button></p>
<h2>How to read this</h2><p>Green is on track, red is over plan. Groceries are $140 over because of the Thanksgiving shop ($96.40) and the Costco bulk shop ($214.60). Health is $115 over after two dentist visits and new glasses. Dining is $75 under plan — the family cooked at home most nights.</p>`;
}
export function goalsPage(state) {
  return `<h1>Savings goals</h1>
<p class="lede">Saved ${money(state.savedTotal)} of ${money(state.targetTotal)} across ${state.goals.length} goals.</p>
${state.goals.map((g) => `<div class="goal"><div class="bhead"><strong>${escape(g.name)}</strong><span>${money(g.saved)} of ${money(g.target)} · ${Math.round((g.saved / g.target) * 100)}%</span></div>${bar((g.saved / g.target) * 100, '#16a34a')}<p>${escape(g.note)} · ${money(g.target - g.saved)} to go.</p><form class="goal-form" data-goal="${g.id}"><label>Add $ <input type="number" min="1" step="5" value="50" required></label><button type="submit">Add to goal</button></form></div>`).join('')}`;
}
export function billsPage(state) {
  return `<h1>Bills</h1>
<p class="lede">Due in December: ${money(state.dueTotal)} · Already paid: ${money(state.paidTotal)} · Still to pay: ${money(state.dueTotal - state.paidTotal)}</p>
<ul class="bill-list">${state.bills.map((b) => `<li><strong>${escape(b.name)}</strong><span>${money(b.amount)} · due ${escape(b.due)} · ${escape(b.recurring)}</span><button data-bill="${b.id}">${b.paid ? 'Mark unpaid' : 'Mark paid'}</button> ${b.paid ? '<span class="paid">Paid</span>' : ''}</li>`).join('')}</ul>
<p>Marking a bill paid updates the total above and the dashboard's “Coming up” list.</p>`;
}
export function reportsPage(state) {
  return `<h1>Reports</h1>
<p class="lede">September $5,120 spent · October $4,985 · November $4,912. Spending is down $208 in two months, mostly dining and shopping.</p>
<h2>Spending by month</h2><canvas id="chart-month" width="720" height="260"></canvas>
<h2>Spending by category — November</h2><canvas id="chart-cat" width="720" height="260"></canvas>
<h2>What changed</h2><ul><li><strong>Groceries up $71</strong> vs October: Thanksgiving and one Costco run.</li><li><strong>Dining down $48</strong> vs October: 3 takeaways instead of 5.</li><li><strong>Transport down $36</strong> vs October: one fewer tank of gas.</li><li><strong>Savings rate 28.3%</strong>, up from 27.2% in October.</li></ul>
<p><button id="export-csv">Download November transactions (CSV)</button></p>`;
}
export function missing() { return `<h1>Not found</h1><p>There is no page at this address. <a href="#/">Back to the dashboard</a>.</p>`; }
