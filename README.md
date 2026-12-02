# LedgerFlow 1C — Bank Statement Parser & Dashboard

A lightweight, privacy-first web application for parsing, validating, and analyzing 1C bank exchange statements (`1CClientBankExchange` `.txt` / `.csv` formats) directly in the browser.

Built to replace tedious manual entry of banking transactions with automated parsing, instant search, and visual cash-flow summaries.

## Key Features

- **Client-Side Statement Parsing:** Drag-and-drop upload using the Browser File API (`FileReader`). Parses raw 1C exchange files into structured JSON objects with zero backend dependencies.
- **Data Privacy:** All financial records are processed locally in memory and persisted via `localStorage` / `IndexedDB` — sensitive company data never leaves the user's device.
- **Interactive Transaction Ledger:** Fast filtering by date range, operation type (debit/credit), counterparty, and payment purpose, plus multi-column sorting.
- **Validation & Anomaly Checks:** Automatic detection of duplicate payment orders, malformed fields, and balance discrepancies.
- **Summary Metrics & Export:** Real-time calculation of total inflows, outflows, and net balance, with clean export to `.csv` or `.json`.

## Tech Stack

- **Core:** Vanilla JavaScript (ES6+), HTML5, CSS3
- **Browser APIs:** File API (`FileReader`), Drag-and-Drop API, Web Storage (`localStorage`)
- **Tooling:** Vite / Git

## Getting Started

1. Clone the repository:
   ```bash
   git clone [https://github.com/your-username/ledgerflow-1c.git](https://github.com/your-username/ledgerflow-1c.git)
