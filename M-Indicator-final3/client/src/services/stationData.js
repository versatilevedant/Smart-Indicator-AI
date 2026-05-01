/**
 * Mumbai station data with coordinates.
 * Reusable across Train, Bus, Metro, Cab, Auto modules.
 */

export const LINES = {
  WESTERN: 'Western',
  CENTRAL: 'Central',
  HARBOUR: 'Harbour',
  METRO: 'Metro',
};

export const stations = [
  // ── Western Line (seq 0–23) ──
  { id: 'cst',   name: 'CST (Chhatrapati Shivaji Terminus)', short: 'CST',  lat: 18.9398, lng: 72.8355, line: LINES.WESTERN, seq: 0  },
  { id: 'ch',    name: 'Churchgate',                         short: 'CCG',  lat: 18.9353, lng: 72.8273, line: LINES.WESTERN, seq: 1  },
  { id: 'mr',    name: 'Marine Lines',                       short: 'MRL',  lat: 18.9438, lng: 72.8234, line: LINES.WESTERN, seq: 2  },
  { id: 'cp',    name: 'Charni Road',                        short: 'CRD',  lat: 18.9513, lng: 72.8193, line: LINES.WESTERN, seq: 3  },
  { id: 'gs',    name: 'Grant Road',                         short: 'GRD',  lat: 18.9630, lng: 72.8166, line: LINES.WESTERN, seq: 4  },
  { id: 'mm',    name: 'Mumbai Central',                     short: 'BCT',  lat: 18.9692, lng: 72.8197, line: LINES.WESTERN, seq: 5  },
  { id: 'el',    name: 'Elphinstone Road',                   short: 'ELP',  lat: 18.9858, lng: 72.8307, line: LINES.WESTERN, seq: 6  },
  { id: 'dd',    name: 'Dadar',                              short: 'DDR',  lat: 19.0178, lng: 72.8426, line: LINES.WESTERN, seq: 7  },
  { id: 'mm2',   name: 'Matunga Road',                       short: 'MTR',  lat: 19.0270, lng: 72.8470, line: LINES.WESTERN, seq: 8  },
  { id: 'my',    name: 'Mahim',                              short: 'MHM',  lat: 19.0430, lng: 72.8415, line: LINES.WESTERN, seq: 9  },
  { id: 'ba',    name: 'Bandra',                             short: 'BDR',  lat: 19.0544, lng: 72.8402, line: LINES.WESTERN, seq: 10 },
  { id: 'kh',    name: 'Khar Road',                          short: 'KHR',  lat: 19.0712, lng: 72.8360, line: LINES.WESTERN, seq: 11 },
  { id: 'sx',    name: 'Santacruz',                          short: 'STC',  lat: 19.0825, lng: 72.8410, line: LINES.WESTERN, seq: 12 },
  { id: 'va',    name: 'Vile Parle',                         short: 'VLP',  lat: 19.0985, lng: 72.8422, line: LINES.WESTERN, seq: 13 },
  { id: 'aj',    name: 'Andheri',                            short: 'ADH',  lat: 19.1197, lng: 72.8464, line: LINES.WESTERN, seq: 14 },
  { id: 'jg',    name: 'Jogeshwari',                         short: 'JGS',  lat: 19.1365, lng: 72.8490, line: LINES.WESTERN, seq: 15 },
  { id: 'rm',    name: 'Ram Mandir',                         short: 'RMD',  lat: 19.1490, lng: 72.8510, line: LINES.WESTERN, seq: 16 },
  { id: 'gd',    name: 'Goregaon',                           short: 'GRG',  lat: 19.1645, lng: 72.8492, line: LINES.WESTERN, seq: 17 },
  { id: 'my2',   name: 'Malad',                              short: 'MLD',  lat: 19.1872, lng: 72.8488, line: LINES.WESTERN, seq: 18 },
  { id: 'kd',    name: 'Kandivali',                          short: 'KDV',  lat: 19.2047, lng: 72.8524, line: LINES.WESTERN, seq: 19 },
  { id: 'bt',    name: 'Borivali',                           short: 'BVI',  lat: 19.2295, lng: 72.8570, line: LINES.WESTERN, seq: 20 },
  { id: 'dn',    name: 'Dahisar',                            short: 'DHS',  lat: 19.2505, lng: 72.8595, line: LINES.WESTERN, seq: 21 },
  { id: 'mr2',   name: 'Mira Road',                          short: 'MRD',  lat: 19.2812, lng: 72.8680, line: LINES.WESTERN, seq: 22 },
  { id: 'vr',    name: 'Virar',                              short: 'VIR',  lat: 19.4558, lng: 72.8115, line: LINES.WESTERN, seq: 23 },

  // ── Central Line (seq 0–17) ──
  { id: 'csmt',  name: 'CSMT',                               short: 'CSMT', lat: 18.9398, lng: 72.8355, line: LINES.CENTRAL, seq: 0  },
  { id: 'ms',    name: 'Masjid',                             short: 'MSJ',  lat: 18.9470, lng: 72.8390, line: LINES.CENTRAL, seq: 1  },
  { id: 'sn',    name: 'Sandhurst Road',                     short: 'SHR',  lat: 18.9580, lng: 72.8425, line: LINES.CENTRAL, seq: 2  },
  { id: 'by',    name: 'Byculla',                            short: 'BYC',  lat: 18.9780, lng: 72.8330, line: LINES.CENTRAL, seq: 3  },
  { id: 'cr',    name: 'Chinchpokli',                        short: 'CHP',  lat: 18.9870, lng: 72.8315, line: LINES.CENTRAL, seq: 4  },
  { id: 'pr',    name: 'Parel',                              short: 'PRL',  lat: 18.9930, lng: 72.8360, line: LINES.CENTRAL, seq: 5  },
  { id: 'dd2',   name: 'Dadar Central',                      short: 'DDR',  lat: 19.0178, lng: 72.8426, line: LINES.CENTRAL, seq: 6  },
  { id: 'mt',    name: 'Matunga',                            short: 'MTG',  lat: 19.0274, lng: 72.8564, line: LINES.CENTRAL, seq: 7  },
  { id: 'si',    name: 'Sion',                               short: 'SIN',  lat: 19.0460, lng: 72.8630, line: LINES.CENTRAL, seq: 8  },
  { id: 'ku',    name: 'Kurla',                              short: 'KRL',  lat: 19.0713, lng: 72.8790, line: LINES.CENTRAL, seq: 9  },
  { id: 'vd',    name: 'Vidyavihar',                         short: 'VVH',  lat: 19.0814, lng: 72.8880, line: LINES.CENTRAL, seq: 10 },
  { id: 'gh',    name: 'Ghatkopar',                          short: 'GHT',  lat: 19.0864, lng: 72.9084, line: LINES.CENTRAL, seq: 11 },
  { id: 'vk',    name: 'Vikhroli',                           short: 'VKH',  lat: 19.1105, lng: 72.9277, line: LINES.CENTRAL, seq: 12 },
  { id: 'kp',    name: 'Kanjurmarg',                         short: 'KJM',  lat: 19.1315, lng: 72.9330, line: LINES.CENTRAL, seq: 13 },
  { id: 'bn',    name: 'Bhandup',                            short: 'BND',  lat: 19.1485, lng: 72.9390, line: LINES.CENTRAL, seq: 14 },
  { id: 'nh',    name: 'Nahur',                              short: 'NHR',  lat: 19.1560, lng: 72.9470, line: LINES.CENTRAL, seq: 15 },
  { id: 'ml',    name: 'Mulund',                             short: 'MLD',  lat: 19.1725, lng: 72.9565, line: LINES.CENTRAL, seq: 16 },
  { id: 'th',    name: 'Thane',                              short: 'TNA',  lat: 19.1860, lng: 72.9750, line: LINES.CENTRAL, seq: 17 },
];

/**
 * Return stations filtered by transport line.
 */
export function getStationsByLine(line) {
  return stations.filter((s) => s.line === line);
}

/**
 * Lookup station by id.
 */
export function getStation(id) {
  return stations.find((s) => s.id === id);
}

/**
 * Get all station names for autocomplete.
 */
export function getStationNames() {
  // dedupe by name
  const unique = new Map();
  stations.forEach((s) => { if (!unique.has(s.name)) unique.set(s.name, s); });
  return [...unique.values()];
}
