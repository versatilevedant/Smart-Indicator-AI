/**
 * db-exam.js — SQLite schema + seed data for Railway Exam System
 */
import Database from 'better-sqlite3';
import { v4 as uuid } from 'uuid';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const db = new Database(path.join(__dirname, 'railway_exam.db'));

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS railway_exams (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    duration_minutes INTEGER NOT NULL DEFAULT 90,
    passing_percent INTEGER NOT NULL DEFAULT 60,
    total_marks REAL NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    randomize_questions INTEGER NOT NULL DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS railway_sections (
    id TEXT PRIMARY KEY,
    exam_id TEXT NOT NULL,
    name TEXT NOT NULL,
    total_questions INTEGER NOT NULL DEFAULT 0,
    marks_per_question REAL NOT NULL DEFAULT 1,
    negative_marks REAL NOT NULL DEFAULT 0.33,
    sort_order INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (exam_id) REFERENCES railway_exams(id)
  );

  CREATE TABLE IF NOT EXISTS railway_questions (
    id TEXT PRIMARY KEY,
    section_id TEXT NOT NULL,
    topic TEXT NOT NULL,
    difficulty TEXT NOT NULL DEFAULT 'medium',
    question_text TEXT NOT NULL,
    option_a TEXT NOT NULL,
    option_b TEXT NOT NULL,
    option_c TEXT NOT NULL,
    option_d TEXT NOT NULL,
    correct_answer TEXT NOT NULL CHECK(correct_answer IN ('A','B','C','D')),
    explanation TEXT,
    reference TEXT,
    year TEXT,
    FOREIGN KEY (section_id) REFERENCES railway_sections(id)
  );

  CREATE TABLE IF NOT EXISTS railway_attempts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    exam_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'in_progress' CHECK(status IN ('in_progress','submitted','terminated')),
    start_time TEXT DEFAULT (datetime('now')),
    end_time TEXT,
    violations INTEGER NOT NULL DEFAULT 0,
    violation_log TEXT DEFAULT '[]',
    total_score REAL DEFAULT 0,
    total_marks REAL DEFAULT 0,
    correct_count INTEGER DEFAULT 0,
    wrong_count INTEGER DEFAULT 0,
    skipped_count INTEGER DEFAULT 0,
    section_breakdown TEXT DEFAULT '[]',
    passed INTEGER DEFAULT 0,
    terminated INTEGER DEFAULT 0,
    question_order TEXT DEFAULT '[]',
    FOREIGN KEY (exam_id) REFERENCES railway_exams(id)
  );

  CREATE TABLE IF NOT EXISTS railway_responses (
    id TEXT PRIMARY KEY,
    attempt_id TEXT NOT NULL,
    question_id TEXT NOT NULL,
    selected_answer TEXT CHECK(selected_answer IN ('A','B','C','D', NULL)),
    marked_for_review INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (attempt_id) REFERENCES railway_attempts(id),
    FOREIGN KEY (question_id) REFERENCES railway_questions(id),
    UNIQUE(attempt_id, question_id)
  );
`);

// ─── Prepared statements ───
export const examStmts = {
  getAll: db.prepare('SELECT * FROM railway_exams WHERE is_active = 1'),
  getById: db.prepare('SELECT * FROM railway_exams WHERE id = ?'),
};

export const sectionStmts = {
  getByExam: db.prepare('SELECT * FROM railway_sections WHERE exam_id = ? ORDER BY sort_order'),
};

export const questionStmts = {
  getBySection: db.prepare('SELECT * FROM railway_questions WHERE section_id = ?'),
  getById: db.prepare('SELECT * FROM railway_questions WHERE id = ?'),
};

export const attemptStmts = {
  create: db.prepare('INSERT INTO railway_attempts (id, user_id, exam_id, question_order) VALUES (?, ?, ?, ?)'),
  getById: db.prepare('SELECT * FROM railway_attempts WHERE id = ?'),
  getActive: db.prepare("SELECT * FROM railway_attempts WHERE user_id = ? AND exam_id = ? AND status = 'in_progress' ORDER BY start_time DESC LIMIT 1"),
  updateStatus: db.prepare("UPDATE railway_attempts SET status = ?, end_time = datetime('now') WHERE id = ?"),
  updateScore: db.prepare('UPDATE railway_attempts SET total_score=?, total_marks=?, correct_count=?, wrong_count=?, skipped_count=?, section_breakdown=?, passed=?, terminated=? WHERE id = ?'),
  addViolation: db.prepare('UPDATE railway_attempts SET violations = violations + 1, violation_log = ? WHERE id = ?'),
  getByUser: db.prepare('SELECT * FROM railway_attempts WHERE user_id = ? ORDER BY start_time DESC'),
};

export const responseStmts = {
  upsert: db.prepare(`INSERT INTO railway_responses (id, attempt_id, question_id, selected_answer, marked_for_review)
    VALUES (?, ?, ?, ?, ?) ON CONFLICT(attempt_id, question_id) DO UPDATE SET
    selected_answer = excluded.selected_answer, marked_for_review = excluded.marked_for_review`),
  getByAttempt: db.prepare('SELECT * FROM railway_responses WHERE attempt_id = ?'),
  get: db.prepare('SELECT * FROM railway_responses WHERE attempt_id = ? AND question_id = ?'),
  clearAnswer: db.prepare('UPDATE railway_responses SET selected_answer = NULL WHERE attempt_id = ? AND question_id = ?'),
  toggleMark: db.prepare('UPDATE railway_responses SET marked_for_review = CASE WHEN marked_for_review = 1 THEN 0 ELSE 1 END WHERE attempt_id = ? AND question_id = ?'),
};

// ─── Seed data ───
const seed = () => {
  if (examStmts.getAll.all().length > 0) return;
  console.log('🌱 Seeding railway exam database...');

  const insExam = db.prepare('INSERT INTO railway_exams (id, title, description, duration_minutes, passing_percent, total_marks) VALUES (?, ?, ?, ?, ?, ?)');
  const insSec = db.prepare('INSERT INTO railway_sections (id, exam_id, name, total_questions, marks_per_question, negative_marks, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const insQ = db.prepare('INSERT INTO railway_questions (id, section_id, topic, difficulty, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, reference, year) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');

  // ── Exam 1: RRB NTPC ──
  insExam.run('exam-rrb-ntpc', 'RRB NTPC Recruitment Exam',
    'Railway Recruitment Board Non-Technical Popular Categories examination covering General Awareness, Railway Technical Knowledge, Safety, Signaling, and more.',
    90, 60, 42);

  const ntpcSections = [
    ['sec-ga', 'exam-rrb-ntpc', 'General Awareness', 10, 1, 0.33, 1],
    ['sec-rtk', 'exam-rrb-ntpc', 'Railway Technical Knowledge', 8, 1, 0.33, 2],
    ['sec-safety', 'exam-rrb-ntpc', 'Safety Regulations', 8, 1, 0.33, 3],
    ['sec-signal', 'exam-rrb-ntpc', 'Signaling & Operations', 6, 1, 0.33, 4],
    ['sec-mech', 'exam-rrb-ntpc', 'Mechanical / Electrical Basics', 5, 1, 0.33, 5],
    ['sec-policy', 'exam-rrb-ntpc', 'Current Railway Policies', 5, 1, 0.33, 6],
  ];
  ntpcSections.forEach(s => insSec.run(...s));

  // Helper to insert question
  const q = (secId, topic, diff, text, a, b, c, d, ans, exp, ref, year) =>
    insQ.run(uuid(), secId, topic, diff, text, a, b, c, d, ans, exp, ref, year || '2022');

  // General Awareness (10)
  q('sec-ga','Indian Railways History','easy','When was the first railway line in India opened?','1853','1857','1869','1901','A','The first railway line ran between Mumbai and Thane on April 16, 1853.','Indian Railways History','2019');
  q('sec-ga','Railway Geography','medium','Which is the longest railway platform in India?','Gorakhpur','Kharagpur','Hubballi','Kollam','C','Hubballi Railway Station in Karnataka has the longest platform at 1505.3 meters.','Railway Infrastructure Records','2020');
  q('sec-ga','General Knowledge','easy','The headquarters of Indian Railways is located in:','Mumbai','New Delhi','Kolkata','Chennai','B','The Railway Board headquarters is at Rail Bhawan, New Delhi.','Railway Board Structure','2018');
  q('sec-ga','Railway Zones','medium','How many railway zones are there in India (as of 2024)?','16','17','18','19','C','Indian Railways has 18 zones and 73 divisions.','Railway Organization','2021');
  q('sec-ga','Current Affairs','medium','Which train holds the record for the fastest train in India?','Rajdhani Express','Vande Bharat Express','Shatabdi Express','Gatimaan Express','B','Vande Bharat Express is the fastest train in India with max speed of 180 km/h.','Railway Speed Records','2022');
  q('sec-ga','Railway History','easy','Who is known as the "Father of Indian Railways"?','Mahatma Gandhi','Lord Dalhousie','Jawaharlal Nehru','Warren Hastings','B','Lord Dalhousie introduced the railway system in India.','Indian Railways History','2019');
  q('sec-ga','Famous Trains','medium','The "Palace on Wheels" luxury train operates in which state?','Kerala','Karnataka','Tamil Nadu','Rajasthan','D','Palace on Wheels is a luxury tourist train that travels through Rajasthan.','Indian Tourism Railways','2020');
  q('sec-ga','Railway Finance','hard','What is the primary source of revenue for Indian Railways?','Freight traffic','Passenger traffic','Catering services','Advertising','A','Freight traffic contributes approximately 65-70% of Indian Railways revenue.','Railway Budget Documents','2021');
  q('sec-ga','Technology','medium','IRCTC stands for:','Indian Railway Catering and Tourism Corporation','Indian Railway Central Ticket Counter','Indian Railway Commercial and Trading Company','Indian Railway Coaching and Transport Centre','A','IRCTC is Indian Railway Catering and Tourism Corporation Ltd.','Railway Organizations','2018');
  q('sec-ga','Railway Projects','hard','The Dedicated Freight Corridor (DFC) connects:','Delhi to Mumbai and Delhi to Kolkata','Mumbai to Chennai','Chennai to Kolkata','Delhi to Bengaluru','A','DFC has two corridors: Western (Delhi-Mumbai) and Eastern (Delhi-Kolkata).','DFC Project Documents','2022');

  // Railway Technical Knowledge (8)
  q('sec-rtk','Track Gauge','easy','What is the standard broad gauge width used in Indian Railways?','1676 mm','1435 mm','1000 mm','762 mm','A','1676 mm (5 ft 6 in) is the Indian broad gauge.','Railway Track Standards','2021');
  q('sec-rtk','Rolling Stock','medium','WAP-7 locomotive is used for:','Freight operations','Passenger operations','Shunting operations','Maintenance','B','WAP-7 is an electric locomotive designed for passenger train hauling with 6120 HP.','Locomotive Classification','2021');
  q('sec-rtk','Braking Systems','medium','The automatic vacuum brake system works on the principle of:','Hydraulic pressure','Air pressure difference','Electromagnetic force','Friction only','B','Vacuum brakes work by creating a pressure difference between atmosphere and vacuum.','Braking System Manual','2021');
  q('sec-rtk','Track Components','easy','Fishplates in railway tracks are used for:','Joining two rails end to end','Fixing rails to sleepers','Holding ballast','Track drainage','A','Fishplates (joint bars) are used to bolt two rails together at a rail joint.','Track Engineering','2021');
  q('sec-rtk','Electrification','medium','What voltage is used for AC traction in Indian Railways?','110V DC','750V DC','25kV AC','3.3kV DC','C','25kV AC single phase at 50Hz is the standard for Indian Railway electrification.','Railway Electrification Standards','2021');
  q('sec-rtk','Couplings','hard','The Centre Buffer Coupler (CBC) replaced which coupling in Indian Railways?','Screw coupling','Chain coupling','Automatic coupling','Link and pin coupling','A','CBC (tight-lock coupler) replaced screw coupling for improved safety.','Coupling Standards','2021');
  q('sec-rtk','Wheels','medium','The coning of wheels in railway vehicles is done to:','Reduce friction','Prevent derailment and maintain centering','Increase speed','Reduce noise','B','Coning provides self-centering action and helps navigate curves.','Vehicle Dynamics','2021');
  q('sec-rtk','Sleepers','easy','Prestressed concrete sleepers are preferred because they:','Are cheaper than wooden sleepers','Have longer life and better track stability','Are lighter','Conduct electricity better','B','PSC sleepers have 50+ year lifespan and better gauge holding.','Sleeper Specifications','2021');

  // Safety Regulations (8)
  q('sec-safety','Signal Safety','medium','A red signal in railway operations means:','Proceed with caution','Stop — danger ahead','Reduce speed','Track clear','B','Red signal is an absolute stop signal.','General Rules for Open Lines','2021');
  q('sec-safety','Fire Safety','medium','Where should fire extinguishers be placed in a railway coach?','Only in the engine','Near every exit and guard compartment','Only in AC coaches','Only in pantry car','B','Fire extinguishers must be accessible near exits per Railway Board guidelines.','Fire Safety Manual','2021');
  q('sec-safety','Level Crossing','easy','What is the purpose of a gate signal at a level crossing?','Speed restriction','Indicate level crossing gate is open or closed','Change track','Emergency stop','B','Gate signals indicate the level crossing gates are properly closed to road traffic.','Level Crossing Manual','2021');
  q('sec-safety','Emergency Protocol','hard','What is the correct procedure when a guard discovers a fire on a running train?','Wait for next station','Stop train immediately, inform driver, evacuate passengers','Only inform driver','Use fire extinguisher only','B','Guard must stop train, inform driver, and evacuate passengers from both sides.','Accident Manual Chapter VI','2021');
  q('sec-safety','Track Safety','medium','The maximum permitted speed through a turnout depends on:','Full line speed always','The train length','Turnout angle and type','Weather conditions only','C','Speed through turnouts depends on turnout number and track condition.','Track Safety Standards','2021');
  q('sec-safety','Fog Safety','medium','During foggy conditions, locomotives must:','Turn on headlights only','Use fog signal detonators and reduce speed','Continue at normal speed','Stop until fog clears','B','During fog, detonators are placed on rails and speed restrictions are imposed.','Fog Working Rules','2021');
  q('sec-safety','Derailment Protocol','hard','The first action of a Loco Pilot upon derailment is:','Inform station master only','Protect train from both ends, stop adjacent line traffic','Wait for instructions','Move train forward','B','Protection of train by placing detonators is the first priority.','Accident Manual Chapter III','2021');
  q('sec-safety','Passenger Safety','easy','The emergency alarm chain in passenger coaches is provided for:','Entertainment purposes','Stopping the train in case of emergency','Air conditioning control','Door locking','B','The alarm chain connects to the brake pipe to stop the train in emergencies.','Coaching Stock Safety','2021');

  // Signaling & Operations (6)
  q('sec-signal','Color Light Signals','medium','A double yellow aspect signal indicates:','Stop','Proceed — next signal may be at caution','All clear','Shunting movement','B','Double yellow = preliminary caution, next signal is at yellow.','Indian Railway Signal Engineering','2022');
  q('sec-signal','Interlocking','hard','The purpose of interlocking in railway signaling is to:','Speed up train movement','Prevent conflicting movements and ensure safe routes','Reduce manpower','Increase track capacity only','B','Interlocking ensures signals and points are set safely before routes are cleared.','Signal Engineering Manual','2022');
  q('sec-signal','Track Circuits','medium','A track circuit fails safe by:','Showing green signal','Showing red signal (most restrictive aspect)','Switching off','Showing yellow','B','Track circuits show the most restrictive aspect on failure for safety.','Track Circuit Design','2022');
  q('sec-signal','Operating Rules','easy','The Absolute Block System ensures that:','Multiple trains can occupy a block section','Only one train occupies a block section at a time','Trains run faster','Stations are unmanned','B','Absolute Block System ensures only one train in a block section.','General Rules','2022');
  q('sec-signal','Communication','medium','The control phone system connects:','Passengers to stations','Stations to central control office','Locomotive to guard van only','Workshop to headquarters','B','Control phone connects stations with the central traffic control office.','Telecom Engineering','2022');
  q('sec-signal','Modern Systems','hard','ETCS Level 2 relies on:','Lineside signals only','GSM-R radio communication with cab signaling','Manual token system','Track magnets only','B','ETCS Level 2 uses radio (GSM-R) to transmit movement authorities to the cab.','ETCS Specifications','2022');

  // Mechanical / Electrical Basics (5)
  q('sec-mech','Traction Motors','medium','The motor commonly used in modern electric locomotives is:','Stepper motor','3-phase AC induction motor','Synchronous motor','Universal motor','B','Modern electric locos use 3-phase AC induction motors.','Electric Traction Manual','2021');
  q('sec-mech','Diesel Engines','medium','In diesel-electric locomotives, the diesel engine drives:','Wheels directly','An alternator which powers traction motors','A hydraulic pump','A steam turbine','B','Diesel-electric: diesel engine → alternator → traction motors → wheels.','Diesel Locomotive Working','2021');
  q('sec-mech','Bogie Design','hard','The bolster spring in a railway bogie provides:','Track connection','Secondary suspension between bogie frame and car body','Wheel locking','Axle driving','B','Bolster springs are part of secondary suspension absorbing vertical and lateral forces.','Bogie Design Manual','2021');
  q('sec-mech','Power Systems','easy','The pantograph on an electric locomotive is used to:','Collect current from the overhead wire','Signal to other trains','Regulate speed','Cool the engine','A','The pantograph contacts the overhead catenary wire to collect current.','Electric Loco Components','2021');
  q('sec-mech','Air Brake','medium','Releasing the air brake is achieved by:','Reducing brake pipe pressure','Increasing brake pipe pressure','Cutting off air supply','Manual lever','B','To release brakes, brake pipe pressure is increased (charged).','Air Brake System Manual','2021');

  // Current Railway Policies (5)
  q('sec-policy','Mission Raftar','medium','Mission Raftar aims to increase the average speed of freight trains to:','50 km/h','75 km/h','100 km/h','25 km/h','A','Mission Raftar targets doubling freight train speeds.','Railway Board Circulars','2023');
  q('sec-policy','Green Initiatives','easy','Indian Railways target year for net-zero carbon emission is:','2025','2030','2040','2070','B','Indian Railways aims for net-zero by 2030 through 100% electrification.','Green Railway Policy','2023');
  q('sec-policy','Safety Reforms','medium','Rashtriya Rail Sanraksha Kosh (RRSK) was created for:','Building new stations','Funding critical safety infrastructure','Employee welfare','Tourism promotion','B','RRSK is a ₹1 lakh crore fund for safety works like track renewal and bridge repair.','Railway Safety Policy','2023');
  q('sec-policy','Digital Initiatives','easy','The One Station One Product scheme promotes:','Railway merchandise only','Local products and handicrafts at stations','Fast food chains','E-commerce delivery','B','OSOP showcases indigenous products at railway stations.','Indian Railways Initiatives','2023');
  q('sec-policy','Kavach System','hard','Kavach is an indigenously developed:','Ticketing system','Automatic Train Protection (ATP) system','Freight management system','Station redesign standard','B','Kavach can automatically apply brakes to prevent collisions.','RDSO Kavach Specifications','2023');

  // ── Exam 2: RRB ALP ──
  insExam.run('exam-rrb-alp', 'RRB ALP Technical Exam',
    'Assistant Loco Pilot technical examination covering locomotive systems, safety procedures, and operational knowledge.',
    60, 60, 20);

  insSec.run('sec-alp-tech', 'exam-rrb-alp', 'Technical Knowledge', 5, 2, 0.5, 1);
  insSec.run('sec-alp-safety', 'exam-rrb-alp', 'Safety & Operations', 5, 2, 0.5, 2);

  // ALP Technical (5)
  q('sec-alp-tech','Locomotive Systems','medium','The Hotel Load converter in a WAP-7 provides:','Traction power','Power supply to coaching stock (415V AC)','Braking force','Signaling interface','B','Hotel Load converter supplies 415V 3-phase AC for coach lighting and AC.','WAP-7 Technical Manual','2022');
  q('sec-alp-tech','Engine Components','easy','The governor in a diesel locomotive controls:','Wheel speed','Fuel injection to maintain desired RPM','Brake pressure','Horn volume','B','Governor regulates fuel supply to maintain constant engine RPM.','Diesel Engine Manual','2022');
  q('sec-alp-tech','Electrical Systems','medium','A traction transformer steps down voltage from:','25kV to 1500V','440V to 110V','25kV to 750V','110V to 24V','A','The traction transformer steps down 25kV OHE supply for traction motors.','Electric Traction Systems','2022');
  q('sec-alp-tech','Cooling Systems','medium','Radiator fans in diesel locomotives are driven by:','Battery power only','Engine-driven mechanical or electric motors','Solar panels','Compressed air','B','Radiator fans are driven mechanically or by electric motor systems.','Cooling System Manual','2022');
  q('sec-alp-tech','Control Systems','hard','Regenerative braking works by:','Using friction pads','Converting kinetic energy back to electrical energy fed to OHE','Using hydraulic fluid','Reverse gear mechanism','B','Traction motors act as generators, feeding energy back to overhead wire.','Regenerative Braking Technical Note','2022');

  // ALP Safety (5)
  q('sec-alp-safety','Loco Pilot Duties','medium','Before starting a train, the loco pilot must ensure:','Only fuel is sufficient','Brake continuity test is performed and signals are correctly read','Passengers are seated','No checks needed','B','Loco Pilot must perform brake continuity test and check signals.','G&SR Rule 4.05','2022');
  q('sec-alp-safety','Whistle Codes','easy','One long whistle + one short whistle indicates:','Train about to start','Guard to apply brakes','Approaching level crossing','Engine failure','A','This whistle code indicates the train is about to start.','Whistle Code Regulations','2022');
  q('sec-alp-safety','Speed Limits','medium','Maximum permitted speed for goods trains on broad gauge is:','60 km/h','75 km/h','100 km/h','120 km/h','B','General goods trains are limited to 75 km/h on BG.','Speed Restrictions Manual','2022');
  q('sec-alp-safety','Night Operations','hard','If a loco pilot observes an obstruction at night, the first action is:','Sound horn continuously','Apply emergency brake and protect the train','Flash headlight','Reduce speed only','B','Emergency brake followed by protection with detonators is mandatory.','Night Working Rules','2022');
  q('sec-alp-safety','Communication Protocol','medium','In case of radio communication failure, the train should:','Continue normally','Stop at the next station and report','Increase speed','Reverse to last station','B','Communication failure must be reported at the next stopping station.','Operating Manual','2022');

  console.log('✅ Railway exam database seeded (52 questions, 2 exams).');
};

seed();
export default db;
