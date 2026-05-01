/**
 * timetableService.js
 *
 * Reads the bundled Mumbai Local Train Dataset CSV committed at
 * server/data/mumbai_trains.csv, seeds a SQLite timetable, and exposes
 * getNextTrains() / getAllStations() for the REST API.
 *
 * Portable — no external service needed. On first startup the DB is auto-seeded.
 */

import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CSV_PATH  = path.join(__dirname, '../data/mumbai_trains.csv');
const DB_PATH   = path.join(__dirname, '../timetable.db');

// ─── string helpers ───────────────────────────────────────────────────────────

function toMins(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}
function toHHMM(n) {
  const safe = ((n % 1440) + 1440) % 1440;
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
}
/** Canonical station slug — unique even when station codes clash across lines */
function slug(name = '') {
  return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

// ─── CSV parser (handles RFC-4180 multiline quoted fields) ───────────────────

function parseCSV(src) {
  const rows = [];
  let headers = null;
  let row = [], cell = '', inQ = false;

  const flushCell = () => { row.push(cell); cell = ''; };
  const flushRow  = () => {
    flushCell();
    if (row.some(c => c.trim())) {
      if (!headers) { headers = row.map(c => c.trim()); }
      else {
        const obj = {};
        headers.forEach((h, i) => { obj[h] = (row[i] || '').trim(); });
        rows.push(obj);
      }
    }
    row = [];
  };

  for (let i = 0; i < src.length; i++) {
    const ch = src[i], nx = src[i + 1];
    if (inQ) {
      if   (ch === '"' && nx === '"') { cell += '"'; i++; }
      else if (ch === '"') { inQ = false; }
      else { cell += ch; }
    } else {
      if   (ch === '"') { inQ = true; }
      else if (ch === ',')  { flushCell(); }
      else if (ch === '\r' && nx === '\n') { flushRow(); i++; }
      else if (ch === '\n') { flushRow(); }
      else { cell += ch; }
    }
  }
  if (cell || row.length) flushRow();
  return rows;
}

// ─── load stations from CSV ────────────────────────────────────────────────

function loadStations() {
  const raw = fs.readFileSync(CSV_PATH, 'utf8');
  return parseCSV(raw)
    .filter(r => r['Station'] && r['Line'])
    .map(r => ({
      name:      r['Station'].trim(),
      id:        slug(r['Station'].trim()),   // unique slug used as station ID
      rawCode:   r['Station Code'].trim(),
      line:      r['Line'].trim(),
      timeMins:  parseInt((r['Time taken From Previous of the Line'] || '0').replace(/\D/g, ''), 10) || 0,
      distKm:    parseInt((r['Distance From Previous of the Line']   || '0').replace(/\D/g, ''), 10) || 0,
      platforms: parseInt((r['Platforms'] || '1').replace(/\D/g, ''), 10) || 1,
    }))
    .filter(r => r.name.length > 0);
}

// ─── compute cumulative departure offsets per line ────────────────────────────

function buildLineMaps(rows) {
  const lines = new Map();
  for (const s of rows) {
    if (!lines.has(s.line)) lines.set(s.line, []);
    lines.get(s.line).push(s);
  }
  for (const [, stops] of lines) {
    let cum = 0;
    stops.forEach((s, i) => {
      s.seq = i;
      s.cumulMins = (i === 0) ? 0 : (cum += s.timeMins, cum - stops[0].timeMins + (i > 0 ? stops.slice(1, i + 1).reduce((a, b) => a + b.timeMins, 0) : 0));
    });
    // Recompute correctly
    let acc = 0;
    stops.forEach((s, i) => {
      s.seq = i;
      s.cumulMins = acc;
      acc += stops[i + 1]?.timeMins ?? 0;
    });
  }
  return lines;
}

// ─── fast / semi-fast stop sets (slugified station names) ────────────────────

const WR_FAST = new Set([
  'churchgate','mumbai_central','dadar','andheri','borivali','virar',
]);
const WR_SEMI = new Set([
  'churchgate','mumbai_central','lower_parel','dadar','bandra','andheri',
  'goregaon','malad','kandivali','borivali','dahisar','mira_road',
  'bhayander','naigaon','vasai_road','nalla_sopara','virar',
]);

const CR1_FAST = new Set([
  'csmt','dadar','kurla','ghatkopar','thane','kalyan',
]);
const CR1_SEMI = new Set([
  'csmt','byculla','parel','dadar','sion','kurla','ghatkopar',
  'vikhroli','bhandup','mulund','thane','kalva','diva_jn',
  'dombivli','thakurli','kalyan',
]);

const CR2_FAST = new Set([
  'csmt','dadar','kurla','ghatkopar','thane','kalyan','asangaon','kasara',
]);
const CR2_SEMI = new Set([
  'csmt','byculla','parel','dadar','sion','kurla','ghatkopar',
  'vikhroli','bhandup','mulund','thane','kalva','diva_jn',
  'dombivli','thakurli','kalyan','shahad','titwala','asangaon','kasara',
]);

// Harbour, Trans Harbour, and branch lines: all-stop service only

// ─── service templates ────────────────────────────────────────────────────────

const SERVICES = [
  // Western Line
  { line: 'Western',  type: 'Fast',       stops: WR_FAST, start: '04:31', end: '23:40', interval:  8, numBase: 90001 },
  { line: 'Western',  type: 'Semi-Fast',  stops: WR_SEMI, start: '04:45', end: '23:45', interval: 12, numBase: 91001 },
  { line: 'Western',  type: 'Slow',       stops: null,    start: '04:38', end: '23:50', interval: 10, numBase: 92001 },

  // Central Main Line (CSMT → Khopoli)
  { line: 'Central 1', type: 'Fast',      stops: CR1_FAST, start: '04:40', end: '23:45', interval:  9, numBase: 93001 },
  { line: 'Central 1', type: 'Semi-Fast', stops: CR1_SEMI, start: '04:52', end: '23:55', interval: 11, numBase: 94001 },
  { line: 'Central 1', type: 'Slow',      stops: null,     start: '04:45', end: '23:50', interval: 10, numBase: 95001 },

  // Central Main Line – Kasara branch (CSMT → Kasara)
  { line: 'Central 2', type: 'Fast',      stops: CR2_FAST, start: '05:00', end: '23:30', interval: 12, numBase: 96001 },
  { line: 'Central 2', type: 'Semi-Fast', stops: CR2_SEMI, start: '05:15', end: '23:45', interval: 15, numBase: 97001 },
  { line: 'Central 2', type: 'Slow',      stops: null,     start: '05:10', end: '23:50', interval: 15, numBase: 98001 },

  // Harbour Line (CSMT → Panvel)
  { line: 'Harbour',   type: 'Slow',      stops: null, start: '04:30', end: '23:55', interval: 10, numBase: 99001 },

  // Trans Harbour (Thane → Panvel)
  { line: 'Trans Harbour', type: 'Slow',  stops: null, start: '05:30', end: '22:30', interval: 20, numBase: 80001 },

  // Diva–Roha
  { line: 'Diva-Roha', type: 'Slow',      stops: null, start: '06:00', end: '22:00', interval: 30, numBase: 81001 },

  // Dahanu–Virar–Panvel
  { line: 'Dahanu-Virar-Panvel', type: 'Slow', stops: null, start: '06:30', end: '21:00', interval: 60, numBase: 82001 },

  // Neral–Matheran (Toy Train)
  { line: 'Neral-Matheran', type: 'Slow', stops: null, start: '07:00', end: '18:00', interval: 90, numBase: 83001 },

  // Uran Branch
  { line: 'Uran', type: 'Slow',           stops: null, start: '07:00', end: '20:00', interval: 60, numBase: 84001 },
];

// ─── DB init & seed ───────────────────────────────────────────────────────────

let db;

function initDb() {
  db = new Database(DB_PATH);

  db.exec(`
    CREATE TABLE IF NOT EXISTS stations (
      id         TEXT NOT NULL,
      name       TEXT NOT NULL,
      line       TEXT NOT NULL,
      seq        INTEGER NOT NULL,
      cumul_mins INTEGER NOT NULL DEFAULT 0,
      platforms  INTEGER NOT NULL DEFAULT 1,
      raw_code   TEXT,
      PRIMARY KEY (id, line)
    );

    CREATE TABLE IF NOT EXISTS trains (
      id        TEXT PRIMARY KEY,
      number    TEXT NOT NULL,
      type      TEXT NOT NULL,
      line      TEXT NOT NULL,
      direction TEXT NOT NULL,
      platform  INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS train_stops (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      train_id       TEXT    NOT NULL,
      station_id     TEXT    NOT NULL,
      station_name   TEXT    NOT NULL,
      seq            INTEGER NOT NULL,
      scheduled_time TEXT    NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_stops_station ON train_stops (station_id, scheduled_time);
    CREATE INDEX IF NOT EXISTS idx_stops_train   ON train_stops (train_id,   seq);
  `);

  const { c } = db.prepare('SELECT COUNT(*) AS c FROM trains').get();
  if (c === 0) {
    console.log('[timetable] First run — seeding from Mumbai Local Train Dataset CSV…');
    seedAll();
    const { t } = db.prepare('SELECT COUNT(*) AS t FROM trains').get();
    const { s } = db.prepare('SELECT COUNT(*) AS s FROM stations').get();
    console.log(`[timetable] ✓ Seeded ${t} trains across ${s} station records.`);
  }
}

function seedAll() {
  const allStations = loadStations();
  const lineMap = buildLineMaps(allStations);

  const insStation = db.prepare(`
    INSERT OR REPLACE INTO stations (id, name, line, seq, cumul_mins, platforms, raw_code)
    VALUES (@id, @name, @line, @seq, @cumul_mins, @platforms, @raw_code)
  `);
  const insTrain = db.prepare(`
    INSERT INTO trains (id, number, type, line, direction, platform)
    VALUES (@id, @number, @type, @line, @direction, @platform)
  `);
  const insStop = db.prepare(`
    INSERT INTO train_stops (train_id, station_id, station_name, seq, scheduled_time)
    VALUES (@train_id, @station_id, @station_name, @seq, @scheduled_time)
  `);

  const doAll = db.transaction(() => {
    // 1. Insert all station records from CSV
    for (const [, stops] of lineMap) {
      for (const s of stops) {
        insStation.run({
          id:        s.id,
          name:      s.name,
          line:      s.line,
          seq:       s.seq,
          cumul_mins: s.cumulMins,
          platforms:  s.platforms,
          raw_code:  s.rawCode,
        });
      }
    }

    // 2. Generate train services for every template
    for (const svc of SERVICES) {
      const lineStops = lineMap.get(svc.line);
      if (!lineStops || lineStops.length < 2) continue;

      // Filter to only the stops this service type serves
      const svcStops = svc.stops
        ? lineStops.filter(s => svc.stops.has(s.id))
        : lineStops;

      const effectiveStops = svcStops.length >= 2 ? svcStops : lineStops;
      const totalTravelMins = effectiveStops[effectiveStops.length - 1].cumulMins;

      const endMins = toMins(svc.end);
      let curMins   = toMins(svc.start);
      let idx       = 0;

      while (curMins <= endMins) {
        // UP direction (first stop → last stop)
        const upId  = `${svc.line.replace(/\s+/g,'_')}_${svc.type}_UP_${idx}`;
        const upNum = String(svc.numBase + idx * 2).padStart(5, '0');
        const upPlat = ((svc.numBase + idx) % (effectiveStops[0].platforms || 5)) + 1;

        insTrain.run({ id: upId, number: upNum, type: svc.type, line: svc.line, direction: 'UP', platform: upPlat });

        for (let i = 0; i < effectiveStops.length; i++) {
          const s = effectiveStops[i];
          insStop.run({
            train_id:     upId,
            station_id:   s.id,
            station_name: s.name,
            seq:          i,
            scheduled_time: toHHMM(curMins + s.cumulMins),
          });
        }

        // DOWN direction (reversed, offset so morning UP trains have matching DOWN trains)
        const revStops  = [...effectiveStops].reverse();
        const downId    = `${svc.line.replace(/\s+/g,'_')}_${svc.type}_DN_${idx}`;
        const downNum   = String(svc.numBase + idx * 2 + 1).padStart(5, '0');
        const downOrigin = curMins + Math.round(totalTravelMins / 2);

        if (downOrigin <= endMins + totalTravelMins) {
          const downPlat = ((svc.numBase + idx + 1) % (revStops[0].platforms || 5)) + 1;
          insTrain.run({ id: downId, number: downNum, type: svc.type, line: svc.line, direction: 'DOWN', platform: downPlat });

          for (let i = 0; i < revStops.length; i++) {
            const s = revStops[i];
            const timeOffset = totalTravelMins - s.cumulMins;
            insStop.run({
              train_id:     downId,
              station_id:   s.id,
              station_name: s.name,
              seq:          i,
              scheduled_time: toHHMM(downOrigin + timeOffset),
            });
          }
        }

        curMins += svc.interval;
        idx++;
      }
    }
  });

  doAll();
}

// ─── public API ──────────────────────────────────────────────────────────────

/** Find next trains from srcId to dstId departing at or after afterHHMM */
export function getNextTrains(srcId, dstId, afterHHMM = '00:00', limit = 3) {
  if (!db) throw new Error('Timetable DB not initialised');

  const src = slug(srcId);  // accept both raw names and slugs
  const dst = slug(dstId);
  const afterMins = toMins(afterHHMM);

  const baseSql = (extra = '') => `
    SELECT
      t.id, t.number, t.type, t.line, t.direction, t.platform,
      fs.scheduled_time  AS from_time,
      ts.scheduled_time  AS to_time,
      fs.station_name    AS from_name,
      ts.station_name    AS to_name,
      (
        (CAST(substr(ts.scheduled_time,1,2) AS INTEGER)*60 +
         CAST(substr(ts.scheduled_time,4,2) AS INTEGER)) -
        (CAST(substr(fs.scheduled_time,1,2) AS INTEGER)*60 +
         CAST(substr(fs.scheduled_time,4,2) AS INTEGER))
      ) AS travel_mins
    FROM trains t
    JOIN train_stops fs ON fs.train_id = t.id AND fs.station_id = ?
    JOIN train_stops ts ON ts.train_id = t.id AND ts.station_id = ?
    WHERE ts.seq > fs.seq
      ${extra}
    ORDER BY fs.scheduled_time ASC
    LIMIT ?
  `;

  // 3-hour window first
  let rows = db.prepare(baseSql(`AND (CAST(substr(fs.scheduled_time,1,2) AS INTEGER)*60 +
      CAST(substr(fs.scheduled_time,4,2) AS INTEGER)) BETWEEN ? AND ?`))
    .all(src, dst, afterMins, afterMins + 180, limit);

  // Fall back to full-day if window empty
  if (rows.length === 0) {
    rows = db.prepare(baseSql(`AND (CAST(substr(fs.scheduled_time,1,2) AS INTEGER)*60 +
      CAST(substr(fs.scheduled_time,4,2) AS INTEGER)) >= ?`))
      .all(src, dst, afterMins, limit);
  }

  return rows.map(r => ({
    id:         r.id,
    trainNo:    r.number,
    type:       r.type,
    line:       r.line,
    direction:  r.direction,
    platform:   r.platform,
    departTime: r.from_time,
    arriveTime: r.to_time,
    travelMins: r.travel_mins,
    fromName:   r.from_name,
    toName:     r.to_name,
  }));
}

/**
 * Get all stations for client autocomplete.
 * Returns one entry per unique station slug (merged across lines).
 */
export function getAllStations() {
  if (!db) throw new Error('Timetable DB not initialised');
  return db.prepare(`
    SELECT id, name, GROUP_CONCAT(DISTINCT line) AS lines,
           MIN(platforms) AS platforms, raw_code
    FROM stations
    GROUP BY id
    ORDER BY name
  `).all().map(r => ({
    id:       r.id,
    name:     r.name,
    lines:    r.lines ? r.lines.split(',') : [],
    platforms: r.platforms,
    rawCode:  r.raw_code,
  }));
}

// Auto-init on import
initDb();
