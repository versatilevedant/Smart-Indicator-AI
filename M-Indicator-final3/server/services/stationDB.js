/**
 * ============================================================
 *  stationDB.js
 * ============================================================
 *
 *  Mumbai suburban railway station database.
 *  Contains Western, Central, and Harbour line stations with:
 *    - GPS coordinates
 *    - Sequence index per line
 *    - timeMins: cumulative SLOW train travel time from line terminus
 *      (based on actual Mumbai suburban railway timetable data)
 *
 *  Exports:
 *    • LINES, TRANSFER_HUBS, stations, getStation(id)
 * ============================================================
 */

export const LINES = {
  WESTERN: 'Western',
  CENTRAL: 'Central',
  HARBOUR: 'Harbour',
};

/**
 * Transfer hubs where passengers can change between lines.
 */
export const TRANSFER_HUBS = [
  // Dadar: Western ↔ Central
  { lineA: 'Western', lineA_id: 'dd',  lineB: 'Central', lineB_id: 'dd2',  penaltyMins: 5 },
  // Kurla: Central ↔ Harbour
  { lineA: 'Central', lineA_id: 'ku',  lineB: 'Harbour', lineB_id: 'ku_h', penaltyMins: 6 },
  // Dadar+Kurla chain for Western ↔ Harbour  (dd → dd2 → ku → ku_h)
];

export const stations = [
  // ══════════════════════════════════════════════════
  //  WESTERN LINE — Churchgate to Virar
  //  timeMins = cumulative slow-train minutes from Churchgate
  // ══════════════════════════════════════════════════
  { id: 'ch',   name: 'Churchgate',       short: 'CCG',  lat: 18.9353, lng: 72.8273, line: 'Western', seq: 0,  timeMins: 0  },
  { id: 'mr',   name: 'Marine Lines',     short: 'MRL',  lat: 18.9438, lng: 72.8234, line: 'Western', seq: 1,  timeMins: 3  },
  { id: 'cp',   name: 'Charni Road',      short: 'CRD',  lat: 18.9513, lng: 72.8193, line: 'Western', seq: 2,  timeMins: 5  },
  { id: 'gs',   name: 'Grant Road',       short: 'GRD',  lat: 18.9630, lng: 72.8166, line: 'Western', seq: 3,  timeMins: 8  },
  { id: 'mm',   name: 'Mumbai Central',   short: 'BCT',  lat: 18.9692, lng: 72.8197, line: 'Western', seq: 4,  timeMins: 10 },
  { id: 'el',   name: 'Elphinstone Road', short: 'ELP',  lat: 18.9858, lng: 72.8307, line: 'Western', seq: 5,  timeMins: 13 },
  { id: 'lw',   name: 'Lower Parel',      short: 'LPL',  lat: 18.9940, lng: 72.8315, line: 'Western', seq: 6,  timeMins: 15 },
  { id: 'dd',   name: 'Dadar',            short: 'DDR',  lat: 19.0178, lng: 72.8426, line: 'Western', seq: 7,  timeMins: 19 },
  { id: 'mm2',  name: 'Matunga Road',     short: 'MTR',  lat: 19.0270, lng: 72.8470, line: 'Western', seq: 8,  timeMins: 22 },
  { id: 'my',   name: 'Mahim',            short: 'MHM',  lat: 19.0430, lng: 72.8415, line: 'Western', seq: 9,  timeMins: 24 },
  { id: 'ba',   name: 'Bandra',           short: 'BDR',  lat: 19.0544, lng: 72.8402, line: 'Western', seq: 10, timeMins: 27 },
  { id: 'kh',   name: 'Khar Road',        short: 'KHR',  lat: 19.0712, lng: 72.8360, line: 'Western', seq: 11, timeMins: 29 },
  { id: 'sx',   name: 'Santacruz',        short: 'STC',  lat: 19.0825, lng: 72.8410, line: 'Western', seq: 12, timeMins: 32 },
  { id: 'va',   name: 'Vile Parle',       short: 'VLP',  lat: 19.0985, lng: 72.8422, line: 'Western', seq: 13, timeMins: 34 },
  { id: 'aj',   name: 'Andheri',          short: 'ADH',  lat: 19.1197, lng: 72.8464, line: 'Western', seq: 14, timeMins: 37 },
  { id: 'jg',   name: 'Jogeshwari',       short: 'JGS',  lat: 19.1365, lng: 72.8490, line: 'Western', seq: 15, timeMins: 40 },
  { id: 'rm',   name: 'Ram Mandir',       short: 'RMD',  lat: 19.1490, lng: 72.8510, line: 'Western', seq: 16, timeMins: 42 },
  { id: 'gd',   name: 'Goregaon',         short: 'GRG',  lat: 19.1645, lng: 72.8492, line: 'Western', seq: 17, timeMins: 45 },
  { id: 'my2',  name: 'Malad',            short: 'MLD',  lat: 19.1872, lng: 72.8488, line: 'Western', seq: 18, timeMins: 48 },
  { id: 'kd',   name: 'Kandivali',        short: 'KDV',  lat: 19.2047, lng: 72.8524, line: 'Western', seq: 19, timeMins: 51 },
  { id: 'bt',   name: 'Borivali',         short: 'BVI',  lat: 19.2295, lng: 72.8570, line: 'Western', seq: 20, timeMins: 55 },
  { id: 'dn',   name: 'Dahisar',          short: 'DHS',  lat: 19.2505, lng: 72.8595, line: 'Western', seq: 21, timeMins: 58 },
  { id: 'mr2',  name: 'Mira Road',        short: 'MRD',  lat: 19.2812, lng: 72.8680, line: 'Western', seq: 22, timeMins: 63 },
  { id: 'byr',  name: 'Bhayandar',        short: 'BYR',  lat: 19.3012, lng: 72.8510, line: 'Western', seq: 23, timeMins: 67 },
  { id: 'nsp',  name: 'Naigaon',          short: 'NGN',  lat: 19.3480, lng: 72.8530, line: 'Western', seq: 24, timeMins: 72 },
  { id: 'vst',  name: 'Vasai Road',       short: 'VSR',  lat: 19.3693, lng: 72.8320, line: 'Western', seq: 25, timeMins: 77 },
  { id: 'nlp',  name: 'Nallasopara',      short: 'NLS',  lat: 19.4183, lng: 72.8190, line: 'Western', seq: 26, timeMins: 82 },
  { id: 'vr',   name: 'Virar',            short: 'VIR',  lat: 19.4558, lng: 72.8115, line: 'Western', seq: 27, timeMins: 88 },

  // ══════════════════════════════════════════════════
  //  CENTRAL LINE — CSMT to Kalyan (main trunk)
  //  timeMins = cumulative slow-train minutes from CSMT
  // ══════════════════════════════════════════════════
  { id: 'csmt', name: 'CSMT',             short: 'CSMT', lat: 18.9398, lng: 72.8355, line: 'Central', seq: 0,  timeMins: 0  },
  { id: 'ms',   name: 'Masjid',           short: 'MSJ',  lat: 18.9470, lng: 72.8390, line: 'Central', seq: 1,  timeMins: 3  },
  { id: 'sn',   name: 'Sandhurst Road',   short: 'SHR',  lat: 18.9580, lng: 72.8425, line: 'Central', seq: 2,  timeMins: 6  },
  { id: 'by',   name: 'Byculla',          short: 'BYC',  lat: 18.9780, lng: 72.8330, line: 'Central', seq: 3,  timeMins: 9  },
  { id: 'cr',   name: 'Chinchpokli',      short: 'CHP',  lat: 18.9870, lng: 72.8315, line: 'Central', seq: 4,  timeMins: 11 },
  { id: 'cy',   name: 'Currey Road',      short: 'CYR',  lat: 18.9910, lng: 72.8340, line: 'Central', seq: 5,  timeMins: 13 },
  { id: 'pr',   name: 'Parel',            short: 'PRL',  lat: 18.9930, lng: 72.8360, line: 'Central', seq: 6,  timeMins: 15 },
  { id: 'dd2',  name: 'Dadar',            short: 'DDR',  lat: 19.0178, lng: 72.8426, line: 'Central', seq: 7,  timeMins: 19 },
  { id: 'mt',   name: 'Matunga',          short: 'MTG',  lat: 19.0274, lng: 72.8564, line: 'Central', seq: 8,  timeMins: 22 },
  { id: 'si',   name: 'Sion',             short: 'SIN',  lat: 19.0460, lng: 72.8630, line: 'Central', seq: 9,  timeMins: 25 },
  { id: 'ku',   name: 'Kurla',            short: 'KRL',  lat: 19.0713, lng: 72.8790, line: 'Central', seq: 10, timeMins: 29 },
  { id: 'vd',   name: 'Vidyavihar',       short: 'VVH',  lat: 19.0814, lng: 72.8880, line: 'Central', seq: 11, timeMins: 32 },
  { id: 'gh',   name: 'Ghatkopar',        short: 'GHT',  lat: 19.0864, lng: 72.9084, line: 'Central', seq: 12, timeMins: 35 },
  { id: 'vk',   name: 'Vikhroli',         short: 'VKH',  lat: 19.1105, lng: 72.9277, line: 'Central', seq: 13, timeMins: 39 },
  { id: 'kp',   name: 'Kanjurmarg',       short: 'KJM',  lat: 19.1315, lng: 72.9330, line: 'Central', seq: 14, timeMins: 42 },
  { id: 'bn',   name: 'Bhandup',          short: 'BND',  lat: 19.1485, lng: 72.9390, line: 'Central', seq: 15, timeMins: 45 },
  { id: 'nh',   name: 'Nahur',            short: 'NHR',  lat: 19.1560, lng: 72.9470, line: 'Central', seq: 16, timeMins: 47 },
  { id: 'ml',   name: 'Mulund',           short: 'MLD',  lat: 19.1725, lng: 72.9565, line: 'Central', seq: 17, timeMins: 51 },
  { id: 'th',   name: 'Thane',            short: 'TNA',  lat: 19.1860, lng: 72.9750, line: 'Central', seq: 18, timeMins: 56 },
  { id: 'dbd',  name: 'Dombivli',         short: 'DBI',  lat: 19.2190, lng: 73.0870, line: 'Central', seq: 19, timeMins: 68 },
  { id: 'kly',  name: 'Kalyan',           short: 'KYN',  lat: 19.2350, lng: 73.1305, line: 'Central', seq: 20, timeMins: 74 },

  // ══════════════════════════════════════════════════
  //  HARBOUR LINE — CSMT to Panvel
  //  timeMins = cumulative slow-train minutes from CSMT
  // ══════════════════════════════════════════════════
  { id: 'csmt_h', name: 'CSMT',              short: 'CSMT', lat: 18.9398, lng: 72.8355, line: 'Harbour', seq: 0,  timeMins: 0  },
  { id: 'ms_h',   name: 'Masjid',            short: 'MSJ',  lat: 18.9470, lng: 72.8390, line: 'Harbour', seq: 1,  timeMins: 3  },
  { id: 'sn_h',   name: 'Sandhurst Road',    short: 'SHR',  lat: 18.9580, lng: 72.8425, line: 'Harbour', seq: 2,  timeMins: 6  },
  { id: 'dy',     name: 'Dockyard Road',     short: 'DYR',  lat: 18.9620, lng: 72.8460, line: 'Harbour', seq: 3,  timeMins: 8  },
  { id: 'rk',     name: 'Reay Road',         short: 'RRD',  lat: 18.9710, lng: 72.8440, line: 'Harbour', seq: 4,  timeMins: 11 },
  { id: 'ct',     name: 'Cotton Green',      short: 'CTG',  lat: 18.9790, lng: 72.8454, line: 'Harbour', seq: 5,  timeMins: 13 },
  { id: 'sw',     name: 'Sewri',             short: 'SWR',  lat: 18.9870, lng: 72.8510, line: 'Harbour', seq: 6,  timeMins: 16 },
  { id: 'wd',     name: 'Wadala Road',       short: 'WDR',  lat: 19.0010, lng: 72.8550, line: 'Harbour', seq: 7,  timeMins: 19 },
  { id: 'gtb',    name: 'GTB Nagar',         short: 'GTB',  lat: 19.0050, lng: 72.8590, line: 'Harbour', seq: 8,  timeMins: 21 },
  { id: 'ku_h',   name: 'Kurla',             short: 'KRL',  lat: 19.0713, lng: 72.8790, line: 'Harbour', seq: 9,  timeMins: 26 },
  { id: 'tn',     name: 'Tilak Nagar',       short: 'TLK',  lat: 19.0649, lng: 72.8930, line: 'Harbour', seq: 10, timeMins: 29 },
  { id: 'cm',     name: 'Chembur',           short: 'CMB',  lat: 19.0530, lng: 72.8960, line: 'Harbour', seq: 11, timeMins: 32 },
  { id: 'gv',     name: 'Govandi',           short: 'GVD',  lat: 19.0480, lng: 72.9050, line: 'Harbour', seq: 12, timeMins: 34 },
  { id: 'mn',     name: 'Mankhurd',          short: 'MKD',  lat: 19.0434, lng: 72.9210, line: 'Harbour', seq: 13, timeMins: 37 },
  { id: 'vs',     name: 'Vashi',             short: 'VSH',  lat: 19.0661, lng: 72.9988, line: 'Harbour', seq: 14, timeMins: 43 },
  { id: 'swd',    name: 'Sanpada',           short: 'SNP',  lat: 19.0630, lng: 73.0100, line: 'Harbour', seq: 15, timeMins: 46 },
  { id: 'tw',     name: 'Turbhe',            short: 'TRB',  lat: 19.0560, lng: 73.0220, line: 'Harbour', seq: 16, timeMins: 48 },
  { id: 'jr',     name: 'Juinagar',          short: 'JNR',  lat: 19.0500, lng: 73.0280, line: 'Harbour', seq: 17, timeMins: 50 },
  { id: 'nb',     name: 'Nerul',             short: 'NRL',  lat: 19.0330, lng: 73.0190, line: 'Harbour', seq: 18, timeMins: 53 },
  { id: 'srw',    name: 'Seawoods-Darave',   short: 'SWD',  lat: 19.0220, lng: 73.0170, line: 'Harbour', seq: 19, timeMins: 56 },
  { id: 'bpl',    name: 'Belapur CBD',       short: 'BPR',  lat: 19.0230, lng: 73.0390, line: 'Harbour', seq: 20, timeMins: 59 },
  { id: 'khr',    name: 'Kharghar',          short: 'KHR',  lat: 19.0370, lng: 73.0630, line: 'Harbour', seq: 21, timeMins: 63 },
  { id: 'msk',    name: 'Mansarovar',        short: 'MSR',  lat: 19.0420, lng: 73.0730, line: 'Harbour', seq: 22, timeMins: 65 },
  { id: 'klm',    name: 'Khandeshwar',       short: 'KDS',  lat: 19.0266, lng: 73.0820, line: 'Harbour', seq: 23, timeMins: 68 },
  { id: 'pnv',    name: 'Panvel',            short: 'PNL',  lat: 19.0030, lng: 73.1080, line: 'Harbour', seq: 24, timeMins: 73 },
];

export function getStation(id) {
  return stations.find((s) => s.id === id);
}
