For subscriptions sheet 
// n8n Code node - Mode: "Run Once for All Items"

const pad = (n) => String(n).padStart(2, '0');

// Trim spaces; empty cells become null
const clean = (v) => {
  const s = String(v ?? '').trim();
  return s === '' ? null : s;
};

// Whole number (an existing prefix is ignored), or null if it can't be converted
const toInteger = (v, prefix) => {
  const s = (clean(v) ?? '').replace(new RegExp(`^${prefix}[-_ ]*`, 'i'), '');
  return /^\d+(\.0+)?$/.test(s) ? Number(s) : null;
};

// "  on   HOLD " -> "On Hold"
const titleCase = (v) => {
  const s = clean(v);
  return s === null
    ? null
    : s.toLowerCase().split(/\s+/).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
};

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december'];

// Accepts full or short month names; 0 if not a month
const monthNumber = (name) => {
  const n = name.toLowerCase();
  return MONTHS.findIndex((x) => x === n || x.slice(0, 3) === n) + 1;
};

// Returns YYYY/MM/DD, null if blank, undefined if unreadable
const toDate = (v) => {
  const s = clean(v);
  if (s === null) return null;

  let y, m, d, match;
  if (/^\d{5}(\.\d+)?$/.test(s)) {
    // Excel serial number
    const dt = new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(s)) * 86400000);
    [y, m, d] = [dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate()];
  } else if ((match = s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})([T ].*)?$/))) {
    [y, m, d] = [+match[1], +match[2], +match[3]];
  } else if ((match = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/))) {
    // Assumes day first (South African format)
    [d, m, y] = [+match[1], +match[2], +match[3]];
  } else if ((match = s.match(/^(\d{1,2})[- ]([a-z]{3,})[- ,]+(\d{4})$/i))) {
    // e.g. 5 March 2024 or 5-Mar-2024
    [d, m, y] = [+match[1], monthNumber(match[2]), +match[3]];
  } else if ((match = s.match(/^([a-z]{3,}) (\d{1,2}),? (\d{4})$/i))) {
    // e.g. March 5, 2024
    [m, d, y] = [monthNumber(match[1]), +match[2], +match[3]];
  } else {
    return undefined;
  }

  // Reject impossible dates such as 31 February
  const check = new Date(Date.UTC(y, m - 1, d));
  if (check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) return undefined;

  return `${y}/${pad(m)}/${pad(d)}`;
};

const rows = $input.all().map((item, index) => {
  // Trim stray spaces in the column headers too
  const row = Object.fromEntries(
    Object.entries(item.json).map(([k, v]) => [k.trim(), v])
  );

  const errors = [];

  const id = toInteger(row.subscription_id, 'SUB');
  if (id === null) errors.push('Subscription ID is invalid');

  const start = toDate(row.contract_start_date);
  if (start === null) errors.push('Start date is empty');
  if (start === undefined) errors.push('Start date invalid');

  const end = toDate(row.contract_end_date);
  if (end === undefined) errors.push('End date invalid');

  // YYYY/MM/DD text compares correctly as dates
  if (start && end && start > end) errors.push('Start date is after end date');

  const status = titleCase(row.status);
  if (status === null) errors.push('Status missing');

  const programme = toInteger(row.programme, 'PRO');
  if (clean(row.programme) === null) errors.push('Programme missing');
  else if (programme === null) errors.push('Programme invalid');

  return {
    id,
    json: {
      // Invalid IDs keep their original value so you can fix them
      // Valid IDs have at least 4 digits: SUB0001, SUB0010, SUB25000
      'Subscription ID': id === null ? clean(row.subscription_id) : `SUB${String(id).padStart(4, '0')}`,
      // Missing or invalid dates are null so a date column accepts them
      'Contract Start Date': start ?? null,
      'Contract End Date': end ?? null,
      'Status': status,
      'Programme': programme === null ? clean(row.programme) : `PRO${programme}`,
      'Exception': errors.join(', '),
    },
    pairedItem: { item: index },
  };
});

// Sort by ID number; invalid IDs go last
rows.sort((a, b) => (a.id ?? Infinity) - (b.id ?? Infinity) || 0);

return rows.map(({ json, pairedItem }) => ({ json, pairedItem }));
