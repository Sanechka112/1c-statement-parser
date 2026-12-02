import { decodeStatementBuffer, parse1CStatement } from './parser.js';
import { saveTransactions, loadTransactions, clearTransactions } from './storage.js';
import { renderSummary, renderTransactions, renderValidationStatus } from './ui.js';

let state = {
  companyAccount: '',
  transactions: [],
  duplicateCount: 0,
};

// DOM Elements
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const browseBtn = document.getElementById('browse-btn');
const loadSampleBtn = document.getElementById('load-sample-btn');
const exportCsvBtn = document.getElementById('export-csv-btn');
const clearBtn = document.getElementById('clear-btn');
const searchInput = document.getElementById('search-input');
const typeFilter = document.getElementById('type-filter');
const sortSelect = document.getElementById('sort-select');

function applyFiltersAndRender() {
  const query = searchInput.value.trim().toLowerCase();
  const type = typeFilter.value;
  const sortBy = sortSelect.value;

  const filtered = state.transactions.filter((tx) => {
    if (type === 'income' && tx.direction !== 'income') return false;
    if (type === 'expense' && tx.direction !== 'expense') return false;
    if (type === 'duplicates' && !tx.isDuplicate) return false;

    if (query) {
      const haystack = `${tx.counterparty} ${tx.inn} ${tx.number} ${tx.purpose}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });

  filtered.sort((a, b) => {
    switch (sortBy) {
      case 'date-asc':
        return a.timestamp - b.timestamp;
      case 'amount-desc':
        return b.amount - a.amount;
      case 'amount-asc':
        return a.amount - b.amount;
      case 'date-desc':
      default:
        return b.timestamp - a.timestamp;
    }
  });

  const hasData = state.transactions.length > 0;
  exportCsvBtn.disabled = !hasData;
  clearBtn.disabled = !hasData;

  renderSummary(filtered);
  renderTransactions(filtered);
  renderValidationStatus({
    companyAccount: state.companyAccount,
    duplicateCount: state.duplicateCount,
    totalCount: state.transactions.length,
  });
}

function handleParsedText(rawText) {
  const parsed = parse1CStatement(rawText);
  state = parsed;
  saveTransactions(state);
  applyFiltersAndRender();
}

function handleFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (event) => {
    const rawText = decodeStatementBuffer(event.target.result);
    handleParsedText(rawText);
  };
  reader.readAsArrayBuffer(file);
}

function exportToCsv() {
  if (state.transactions.length === 0) return;

  const headers = ['Date', 'Number', 'Direction', 'Counterparty', 'INN', 'Amount', 'Purpose'];
  const rows = state.transactions.map((tx) => [
    tx.date,
    tx.number,
    tx.direction,
    `"${tx.counterparty.replace(/"/g, '""')}"`,
    tx.inn,
    tx.direction === 'income' ? tx.amount : -tx.amount,
    `"${tx.purpose.replace(/"/g, '""')}"`,
  ]);

  const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `1c-statement-export-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

// Event Listeners
browseBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  fileInput.click();
});

dropZone.addEventListener('click', () => fileInput.click());

fileInput.addEventListener('change', (e) => {
  handleFile(e.target.files[0]);
  fileInput.value = '';
});

dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('drag-over');
});

dropZone.addEventListener('dragleave', () => {
  dropZone.classList.remove('drag-over');
});

dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
  handleFile(e.dataTransfer.files[0]);
});

loadSampleBtn.addEventListener('click', async () => {
  try {
    const response = await fetch('./samples/sample-statement.txt');
    const buffer = await response.arrayBuffer();
    const rawText = decodeStatementBuffer(buffer);
    handleParsedText(rawText);
  } catch (err) {
    console.error('Failed to load sample statement:', err);
  }
});

exportCsvBtn.addEventListener('click', exportToCsv);

clearBtn.addEventListener('click', () => {
  clearTransactions();
  state = { companyAccount: '', transactions: [], duplicateCount: 0 };
  applyFiltersAndRender();
});

searchInput.addEventListener('input', applyFiltersAndRender);
typeFilter.addEventListener('change', applyFiltersAndRender);
sortSelect.addEventListener('change', applyFiltersAndRender);

// Initial hydration from localStorage
const saved = loadTransactions();
if (saved) {
  state = saved;
}
applyFiltersAndRender();