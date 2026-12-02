const currencyFormatter = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  minimumFractionDigits: 2,
});

export function renderSummary(transactions) {
  let inflow = 0;
  let outflow = 0;

  for (const tx of transactions) {
    if (tx.direction === 'income') {
      inflow += tx.amount;
    } else {
      outflow += tx.amount;
    }
  }

  const net = inflow - outflow;

  document.getElementById('total-inflow').textContent = currencyFormatter.format(inflow);
  document.getElementById('total-outflow').textContent = currencyFormatter.format(outflow);
  document.getElementById('net-balance').textContent = currencyFormatter.format(net);
  document.getElementById('tx-count').textContent = String(transactions.length);
}

export function renderValidationStatus({ companyAccount, duplicateCount, totalCount }) {
  const banner = document.getElementById('validation-banner');

  if (!totalCount) {
    banner.classList.add('hidden');
    return;
  }

  const messages = [];
  if (companyAccount) {
    messages.push(`Account: ${companyAccount}`);
  }
  if (duplicateCount > 0) {
    messages.push(`Warning: ${duplicateCount} potential duplicate payment order(s) detected.`);
  } else {
    messages.push('Validation passed: no duplicate documents found.');
  }

  banner.textContent = messages.join(' • ');
  banner.classList.remove('hidden');
}

export function renderTransactions(transactions) {
  const tbody = document.getElementById('transactions-tbody');
  const emptyState = document.getElementById('empty-state');

  tbody.innerHTML = '';

  if (transactions.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }

  emptyState.classList.add('hidden');
  const fragment = document.createDocumentFragment();

  for (const tx of transactions) {
    const tr = document.createElement('tr');
    if (tx.isDuplicate) tr.classList.add('row--duplicate');

    // Date
    const tdDate = document.createElement('td');
    tdDate.textContent = tx.date;

    // Doc #
    const tdNumber = document.createElement('td');
    tdNumber.textContent = tx.number;

    // Type badge
    const tdType = document.createElement('td');
    const badge = document.createElement('span');
    badge.className = `badge ${tx.direction === 'income' ? 'badge--income' : 'badge--expense'}`;
    badge.textContent = tx.direction === 'income' ? 'Income' : 'Expense';
    tdType.appendChild(badge);

    if (tx.isDuplicate) {
      const dupBadge = document.createElement('span');
      dupBadge.className = 'badge badge--duplicate';
      dupBadge.textContent = 'Duplicate';
      tdType.appendChild(dupBadge);
    }

    // Counterparty + INN
    const tdCounterparty = document.createElement('td');
    const nameEl = document.createElement('div');
    nameEl.textContent = tx.counterparty;
    tdCounterparty.appendChild(nameEl);

    if (tx.inn) {
      const innEl = document.createElement('span');
      innEl.className = 'subtext';
      innEl.textContent = `INN: ${tx.inn}`;
      tdCounterparty.appendChild(innEl);
    }

    // Purpose
    const tdPurpose = document.createElement('td');
    tdPurpose.className = 'purpose-cell';
    tdPurpose.textContent = tx.purpose;

    // Amount
    const tdAmount = document.createElement('td');
    tdAmount.className = `text-right ${tx.direction === 'income' ? 'card__value--income' : 'card__value--expense'}`;
    const sign = tx.direction === 'income' ? '+' : '−';
    tdAmount.textContent = `${sign}${currencyFormatter.format(tx.amount)}`;

    tr.append(tdDate, tdNumber, tdType, tdCounterparty, tdPurpose, tdAmount);
    fragment.appendChild(tr);
  }

  tbody.appendChild(fragment);
}