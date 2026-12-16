import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const sqlPath = path.resolve(__dirname, '../../02_database_insert.sql');
const outPath = path.resolve(__dirname, '../src/data/seedData.json');

const sqlContent = fs.readFileSync(sqlPath, 'utf8');

const TABLES = [
  'users',
  'game_partners',
  'games',
  'products',
  'payment_providers',
  'promotions',
  'vouchers',
  'orders',
  'voucher_usages',
  'payments',
  'topup_deliveries',
  'refunds',
  'ai_providers',
  'support_tickets',
  'ai_responses',
  'media_assets',
  'activity_logs',
];

const NUMERIC_FIELDS = new Set([
  'id_user', 'id_partner', 'id_game', 'id_product', 'id_payment_provider',
  'id_promotion', 'id_voucher', 'id_order', 'id_customer', 'id_voucher_usage',
  'id_payment', 'id_delivery', 'id_refund', 'reviewed_by', 'id_ai_provider',
  'id_ticket', 'id_response', 'id_asset', 'id_log', 'id_actor',
  'nominal_amount', 'price', 'nominal_amount_snapshot', 'unit_price', 'quantity',
  'subtotal_amount', 'discount_amount', 'total_amount', 'amount', 'refund_amount',
  'discount_value', 'max_discount_amount', 'min_order_amount', 'usage_limit',
  'per_user_limit',
]);

const BOOLEAN_FIELDS = new Set([
  'requires_user_id',
  'requires_server_id',
  'is_simulated',
]);

const JSON_FIELDS = new Set(['before_data', 'after_data']);

/**
 * Parse a SQL VALUES block into an array of row token arrays.
 * Handles single-quoted strings with backslash or doubled-quote escapes.
 */
function parseTuples(valuesStr) {
  const rows = [];
  let i = 0;
  const len = valuesStr.length;

  while (i < len) {
    // Find opening '(' of tuple
    while (i < len && valuesStr[i] !== '(') i++;
    if (i >= len) break;
    i++; // skip '('

    const row = [];
    while (i < len) {
      // Skip whitespace
      while (i < len && /\s/.test(valuesStr[i])) i++;
      if (valuesStr[i] === ')') {
        i++;
        break;
      }

      if (valuesStr[i] === "'") {
        // String literal
        i++;
        let str = '';
        while (i < len) {
          const ch = valuesStr[i];
          if (ch === '\\') {
            const next = valuesStr[i + 1];
            if (next === 'n') str += '\n';
            else if (next === 'r') str += '\r';
            else if (next === 't') str += '\t';
            else str += next ?? '';
            i += 2;
          } else if (ch === "'") {
            if (valuesStr[i + 1] === "'") {
              str += "'";
              i += 2;
            } else {
              i++;
              break;
            }
          } else {
            str += ch;
            i++;
          }
        }
        row.push({ type: 'string', value: str });
      } else {
        // Unquoted literal (number or NULL)
        let raw = '';
        while (i < len && valuesStr[i] !== ',' && valuesStr[i] !== ')') {
          raw += valuesStr[i];
          i++;
        }
        raw = raw.trim();
        if (raw.toUpperCase() === 'NULL') {
          row.push({ type: 'null', value: null });
        } else {
          row.push({ type: 'number', value: Number(raw) });
        }
      }

      // Skip whitespace and optional comma
      while (i < len && /\s/.test(valuesStr[i])) i++;
      if (valuesStr[i] === ',') {
        i++;
      } else if (valuesStr[i] === ')') {
        i++;
        break;
      }
    }
    rows.push(row);
  }

  return rows;
}

const data = Object.fromEntries(TABLES.map((t) => [t, []]));

// Match each INSERT INTO table (cols) VALUES ... ;
const insertRegex = /INSERT\s+INTO\s+(\w+)\s*\(([^)]+)\)\s*VALUES\s*([\s\S]*?);\s*(?=\n|$)/g;
let match;

while ((match = insertRegex.exec(sqlContent)) !== null) {
  const tableName = match[1];
  if (!data[tableName]) {
    throw new Error(`Unexpected table in SQL seed: ${tableName}`);
  }
  const columns = match[2].split(',').map((c) => c.trim());
  const tuples = parseTuples(match[3]);

  for (const tuple of tuples) {
    if (tuple.length !== columns.length) {
      throw new Error(
        `Column count mismatch in ${tableName}: expected ${columns.length}, got ${tuple.length}`
      );
    }
    const obj = {};
    for (let idx = 0; idx < columns.length; idx++) {
      const col = columns[idx];
      // Security: never expose password_hash in frontend seed bundle
      if (tableName === 'users' && col === 'password_hash') continue;

      const token = tuple[idx];
      if (token.type === 'null') {
        obj[col] = null;
      } else if (BOOLEAN_FIELDS.has(col)) {
        obj[col] = Boolean(Number(token.value));
      } else if (NUMERIC_FIELDS.has(col)) {
        obj[col] = Number(token.value);
      } else if (JSON_FIELDS.has(col) && token.type === 'string') {
        obj[col] = JSON.parse(token.value);
      } else {
        obj[col] = token.value;
      }
    }
    data[tableName].push(obj);
  }
}

// Verify counts and baseline financial KPIs
const totalRows = TABLES.reduce((sum, t) => sum + data[t].length, 0);
const countSummary = Object.fromEntries(TABLES.map((t) => [t, data[t].length]));

const grossPaidRevenue = data.payments
  .filter((p) => p.payment_status === 'success')
  .reduce((sum, p) => sum + p.amount, 0);

const processedRefund = data.refunds
  .filter((r) => r.refund_status === 'processed')
  .reduce((sum, r) => sum + r.refund_amount, 0);

const netRevenue = grossPaidRevenue - processedRefund;

console.log('Parsed table counts:', countSummary);
console.log('Total rows:', totalRows);
console.log('Gross Paid Revenue:', grossPaidRevenue);
console.log('Processed Refund:', processedRefund);
console.log('Net Revenue:', netRevenue);

if (totalRows !== 1505) {
  throw new Error(`Expected 1505 total rows, got ${totalRows}`);
}
if (grossPaidRevenue !== 41168380 || processedRefund !== 1137000 || netRevenue !== 40031380) {
  throw new Error(
    `Financial baseline mismatch: gross=${grossPaidRevenue}, refund=${processedRefund}, net=${netRevenue}`
  );
}

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(data), 'utf8');
console.log(`Wrote ${outPath} successfully.`);
