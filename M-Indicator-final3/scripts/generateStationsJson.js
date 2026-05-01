/**
 * generateStationsJson.js
 * Run once: node generateStationsJson.js
 * Parses the Mumbai Local Train Dataset CSV and writes a clean JSON
 * to server/data/mumbai_stations.json for use in timetableService.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CSV_PATH = "c:/Users/bhavy/Downloads/archive (2)/Mumbai Local Train Dataset.csv";
const OUT_PATH = path.join(__dirname, '../server/data/mumbai_stations.json');

const raw = fs.readFileSync(CSV_PATH, 'utf8');

// Simple CSV state machine to handle quoted fields with embedded newlines/commas
function parseCSV(src) {
  const rows = [];
  let headers = null;
  let col = 0;
  let row = [];
  let cell = '';
  let inQuote = false;

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    const next = src[i + 1];

    if (inQuote) {
      if (ch === '"' && next === '"') { cell += '"'; i++; }
      else if (ch === '"') { inQuote = false; }
      else { cell += ch; }
    } else {
      if (ch === '"') { inQuote = true; }
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\r' && next === '\n') { row.push(cell); cell = ''; processRow(row); row = []; i++; }
      else if (ch === '\n') { row.push(cell); cell = ''; processRow(row); row = []; }
      else { cell += ch; }
    }
  }
  if (cell || row.length) { row.push(cell); processRow(row); }

  function processRow(r) {
    const trimmed = r.map(s => s.trim());
    if (!headers) { headers = trimmed; return; }
    if (trimmed.every(s => s === '')) return;
    const obj = {};
    headers.forEach((h, i) => { obj[h] = trimmed[i] || ''; });
    rows.push(obj);
  }

  return rows;
}

const rows = parseCSV(raw);

function extractNum(str) {
  const m = str.match(/\d+/);
  return m ? parseInt(m[0], 10) : 0;
}

function normalizeCode(code) {
  // Take first segment before / or whitespace, lowercase, keep alphanumeric
  return (code || '').split('/')[0].trim().toLowerCase().replace(/[^a-z0-9]/g, '');
}

const stations = rows.map(r => ({
  station:   r['Station'],
  code:      normalizeCode(r['Station Code']),
  rawCode:   r['Station Code'],
  line:      r['Line'],
  timeMins:  extractNum(r['Time taken From Previous of the Line']),
  distKm:    extractNum(r['Distance From Previous of the Line']),
  platforms: r['Platforms'],
}));

fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
fs.writeFileSync(OUT_PATH, JSON.stringify(stations, null, 2), 'utf8');
console.log(`Written ${stations.length} stations to ${OUT_PATH}`);

// Print summary by line
const byLine = {};
stations.forEach(s => { byLine[s.line] = (byLine[s.line] || 0) + 1; });
console.table(byLine);
