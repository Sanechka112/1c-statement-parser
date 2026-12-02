/**
 * Decodes an ArrayBuffer trying strict UTF-8 first, falling back to Windows-1251
 * (standard encoding for Russian 1CClientBankExchange files).
 * @param {ArrayBuffer} buffer
 * @returns {string}
 */
export function decodeStatementBuffer(buffer) {
  try {
    const utf8Decoder = new TextDecoder('utf-8', { fatal: true });
    return utf8Decoder.decode(buffer);
  } catch {
    const win1251Decoder = new TextDecoder('windows-1251');
    return win1251Decoder.decode(buffer);
  }
}

/**
 * Parses DD.MM.YYYY date string into a sortable Unix timestamp.
 * @param {string} dateStr
 * @returns {number}
 */
function parseRuDateToTimestamp(dateStr) {
  if (!dateStr) return 0;
  const [day, month, year] = dateStr.split('.').map(Number);
  if (!day || !month || !year) return 0;
  return new Date(year, month - 1, day).getTime();
}

/**
 * Parses raw 1CClientBankExchange text into structured transaction records.
 * @param {string} rawText
 * @returns {{ companyAccount: string, transactions: Array<object>, duplicateCount: number }}
 */
export function parse1CStatement(rawText) {
  const lines = rawText.split(/\r?\n/);
  let companyAccount = '';
  let currentDoc = null;
  const rawDocs = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('СекцияДокумент=')) {
      currentDoc = {
        docType: line.slice('СекцияДокумент='.length).trim(),
      };
      continue;
    }

    if (line === 'КонецДокумента') {
      if (currentDoc) {
        rawDocs.push(currentDoc);
        currentDoc = null;
      }
      continue;
    }

    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;

    const key = line.slice(0, eqIndex).trim();
    const value = line.slice(eqIndex + 1).trim();

    if (!currentDoc) {
      // Header metadata
      if (key === 'РасчСчет' && !companyAccount) {
        companyAccount = value;
      }
    } else {
      currentDoc[key] = value;
    }
  }

  const seenSignatures = new Set();
  let duplicateCount = 0;

  const transactions = rawDocs.map((doc, index) => {
    const amount = parseFloat((doc['Сумма'] || '0').replace(',', '.')) || 0;
    const payerAccount = doc['ПлательщикСчет'] || '';
    const receiverAccount = doc['ПолучательСчет'] || '';

    // Determine cash flow direction
    let direction = 'expense';
    if (companyAccount && receiverAccount === companyAccount) {
      direction = 'income';
    } else if (companyAccount && payerAccount === companyAccount) {
      direction = 'expense';
    } else if (doc['ДатаПоступило'] && !doc['ДатаСписано']) {
      direction = 'income';
    }

    const isIncome = direction === 'income';
    const counterparty = isIncome
      ? doc['Плательщик'] || doc['Плательщик1'] || 'Unknown Payer'
      : doc['Получатель'] || doc['Получатель1'] || 'Unknown Receiver';

    const inn = isIncome ? doc['ПлательщикИНН'] || '' : doc['ПолучательИНН'] || '';
    const counterpartyAccount = isIncome ? payerAccount : receiverAccount;
    const number = doc['Номер'] || '—';
    const date = doc['Дата'] || '';
    const purpose = doc['НазначениеПлатежа'] || '';

    // Duplicate detection via Set in O(1)
    const signature = `${number}|${date}|${amount}|${counterpartyAccount}|${direction}`;
    const isDuplicate = seenSignatures.has(signature);
    if (isDuplicate) {
      duplicateCount++;
    } else {
      seenSignatures.add(signature);
    }

    return {
      id: `${index}-${number}-${date}`,
      docType: doc.docType,
      number,
      date,
      timestamp: parseRuDateToTimestamp(date),
      amount,
      direction,
      counterparty,
      inn,
      account: counterpartyAccount,
      purpose,
      isDuplicate,
    };
  });

  return { companyAccount, transactions, duplicateCount };
}