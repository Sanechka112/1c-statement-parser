const STORAGE_KEY = 'ledgerflow_1c_transactions_v1';

export function saveTransactions(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Failed to save transactions to localStorage:', err);
  }
}

export function loadTransactions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    console.error('Failed to read transactions from localStorage:', err);
    return null;
  }
}

export function clearTransactions() {
  localStorage.removeItem(STORAGE_KEY);
}