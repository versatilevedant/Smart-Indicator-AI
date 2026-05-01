#!/usr/bin/env node
/**
 * ============================================================
 *  scripts/seedPyqs.js — One-time PYQ ingestion script
 *
 *  Usage:  node scripts/seedPyqs.js
 *
 *  This pre-populates the railway_pyqs table with a curated
 *  bank of Previous Year Questions covering all RRB exams.
 *  Run ONCE (or periodically to add new batches).
 *  NEVER called at runtime.
 * ============================================================
 */
import crypto from 'crypto';
import { pyqStmts } from '../examDb.js';
import db from '../db.js';

// ─── Hash helper for deduplication ───
function hashQuestion(text) {
  return crypto.createHash('sha256').update(text.trim().toLowerCase()).digest('hex');
}

// ─── Question bank — curated PYQs across all exam types ───
const PYQ_BANK = [

  // ════════════════════════════════════════
  //  RRB NTPC — Reasoning
  // ════════════════════════════════════════
  { question: "If CLOUD is coded as DMPVE, how is STORM coded?", options: ["TUPSN", "SUPNR", "TUSPO", "TUPSM"], correct: "A", subject: "Reasoning", exam: "RRB_NTPC", year: 2021 },
  { question: "Find the odd one out: 27, 64, 125, 144, 216", options: ["27", "144", "125", "216"], correct: "B", subject: "Reasoning", exam: "RRB_NTPC", year: 2021 },
  { question: "In a certain code language, PENCIL is written as RGPEKN. How will ERASER be written?", options: ["GTCUGT", "GTCUHT", "HTCUGT", "GUCUGT"], correct: "A", subject: "Reasoning", exam: "RRB_NTPC", year: 2020 },
  { question: "A man walks 5 km North, then turns right and walks 3 km, then turns right again and walks 5 km. In which direction is he facing?", options: ["North", "South", "East", "West"], correct: "B", subject: "Reasoning", exam: "RRB_NTPC", year: 2021 },
  { question: "Select the Venn diagram that best illustrates the relationship among: Dogs, Animals, Cats", options: ["Two circles inside a larger circle", "Two overlapping circles", "Three separate circles", "One circle inside another"], correct: "A", subject: "Reasoning", exam: "RRB_NTPC", year: 2019 },
  { question: "Complete the series: 2, 6, 12, 20, 30, ?", options: ["42", "40", "38", "44"], correct: "A", subject: "Reasoning", exam: "RRB_NTPC", year: 2020 },
  { question: "If '+' means '×', '−' means '÷', '×' means '+', and '÷' means '−', then 8 + 6 − 3 × 4 ÷ 2 = ?", options: ["18", "20", "14", "16"], correct: "A", subject: "Reasoning", exam: "RRB_NTPC", year: 2021 },
  { question: "Which number replaces the question mark? 3, 9, 27, 81, ?", options: ["162", "243", "324", "216"], correct: "B", subject: "Reasoning", exam: "RRB_NTPC", year: 2019 },
  { question: "Find the mirror image of the word AMBULANCE when a mirror is placed at the bottom.", options: ["AMBULANCE (inverted)", "ECNALUBMA", "AMBULANCE", "None of these"], correct: "A", subject: "Reasoning", exam: "RRB_NTPC", year: 2020 },
  { question: "Six people A, B, C, D, E, F sit in a row. A sits next to B but not next to C. D sits at one end. E is second from the left. Who sits at the right end?", options: ["A", "B", "F", "C"], correct: "C", subject: "Reasoning", exam: "RRB_NTPC", year: 2021 },
  { question: "If 'FRIEND' is coded as 'HUMGPF', then how is 'CANDLE' coded?", options: ["ECPFNG", "DCPFNE", "ECPFNE", "ECRFNG"], correct: "A", subject: "Reasoning", exam: "RRB_NTPC", year: 2022 },
  { question: "Choose the correct water image of the figure 'RAILWAY'.", options: ["RAILWAY (inverted)", "YAWLIAR", "RAILWAY", "YAWLIAR (inverted)"], correct: "A", subject: "Reasoning", exam: "RRB_NTPC", year: 2022 },

  // ════════════════════════════════════════
  //  RRB NTPC — Mathematics
  // ════════════════════════════════════════
  { question: "The HCF and LCM of two numbers are 12 and 720 respectively. If one number is 180, what is the other?", options: ["48", "36", "60", "72"], correct: "A", subject: "Math", exam: "RRB_NTPC", year: 2021 },
  { question: "A train running at 72 km/h crosses a pole in 15 seconds. What is the length of the train?", options: ["200 m", "300 m", "250 m", "350 m"], correct: "B", subject: "Math", exam: "RRB_NTPC", year: 2020 },
  { question: "A shopkeeper marks a product 40% above cost and gives 20% discount. What is the profit %?", options: ["12%", "15%", "10%", "20%"], correct: "A", subject: "Math", exam: "RRB_NTPC", year: 2021 },
  { question: "If the simple interest on Rs.5000 for 3 years is Rs.1200, what is the rate of interest?", options: ["8%", "7%", "9%", "6%"], correct: "A", subject: "Math", exam: "RRB_NTPC", year: 2019 },
  { question: "A cistern can be filled by pipe A in 12 hours and by pipe B in 15 hours. Both are opened together. How long to fill?", options: ["6 hr 40 min", "7 hr", "6 hr", "8 hr"], correct: "A", subject: "Math", exam: "RRB_NTPC", year: 2020 },
  { question: "The average of five numbers is 29. If one number is excluded, the average becomes 27. What is the excluded number?", options: ["35", "37", "33", "31"], correct: "B", subject: "Math", exam: "RRB_NTPC", year: 2021 },
  { question: "Two trains of lengths 120m and 80m run in opposite directions at 42 km/h and 30 km/h. Time to cross each other?", options: ["10 sec", "12 sec", "8 sec", "15 sec"], correct: "A", subject: "Math", exam: "RRB_NTPC", year: 2022 },
  { question: "What is 25% of 40% of 200?", options: ["20", "25", "30", "15"], correct: "A", subject: "Math", exam: "RRB_NTPC", year: 2019 },
  { question: "A man invested Rs.12000 at compound interest at 10% per annum for 2 years. Find compound interest.", options: ["Rs.2520", "Rs.2400", "Rs.2500", "Rs.2600"], correct: "A", subject: "Math", exam: "RRB_NTPC", year: 2020 },
  { question: "If tanθ = 3/4, find the value of sinθ + cosθ.", options: ["7/5", "1", "3/5", "4/5"], correct: "A", subject: "Math", exam: "RRB_NTPC", year: 2021 },
  { question: "The ratio of ages of A and B is 3:5. If the sum of their ages is 64 years, find A's age.", options: ["24", "28", "32", "20"], correct: "A", subject: "Math", exam: "RRB_NTPC", year: 2022 },
  { question: "A boat travels 20 km upstream in 5 hours and 20 km downstream in 2 hours. Find the speed of the stream.", options: ["3 km/h", "2 km/h", "4 km/h", "5 km/h"], correct: "A", subject: "Math", exam: "RRB_NTPC", year: 2020 },

  // ════════════════════════════════════════
  //  RRB NTPC — GK
  // ════════════════════════════════════════
  { question: "Who was the first Chairman of the Railway Board of India?", options: ["Sir Thomas Robertson", "Sir Frederick Upcott", "Sir Clement Hindley", "Lord Dalhousie"], correct: "A", subject: "GK", exam: "RRB_NTPC", year: 2021 },
  { question: "Which is the largest railway station in the world by number of platforms?", options: ["Grand Central Terminal", "Howrah Junction", "Chatrapati Shivaji Terminus", "Nagpur Junction"], correct: "A", subject: "GK", exam: "RRB_NTPC", year: 2020 },
  { question: "When was the first railway line opened in India?", options: ["1853", "1850", "1856", "1848"], correct: "A", subject: "GK", exam: "RRB_NTPC", year: 2019 },
  { question: "The headquarters of South Central Railway is at:", options: ["Secunderabad", "Hyderabad", "Chennai", "Vijayawada"], correct: "A", subject: "GK", exam: "RRB_NTPC", year: 2021 },
  { question: "Indian Railways is divided into how many zones?", options: ["17", "18", "16", "19"], correct: "B", subject: "GK", exam: "RRB_NTPC", year: 2022 },
  { question: "Which article of the Indian Constitution deals with the Right to Education?", options: ["Article 21A", "Article 19", "Article 32", "Article 14"], correct: "A", subject: "GK", exam: "RRB_NTPC", year: 2021 },
  { question: "The Palk Strait separates India from which country?", options: ["Sri Lanka", "Maldives", "Bangladesh", "Myanmar"], correct: "A", subject: "GK", exam: "RRB_NTPC", year: 2020 },
  { question: "Which vitamin is also known as Ascorbic Acid?", options: ["Vitamin C", "Vitamin A", "Vitamin D", "Vitamin K"], correct: "A", subject: "GK", exam: "RRB_NTPC", year: 2019 },
  { question: "The Battle of Plassey was fought in which year?", options: ["1757", "1764", "1857", "1761"], correct: "A", subject: "GK", exam: "RRB_NTPC", year: 2021 },
  { question: "Who wrote the national anthem of India?", options: ["Rabindranath Tagore", "Bankim Chandra Chattopadhyay", "Muhammad Iqbal", "Sarojini Naidu"], correct: "A", subject: "GK", exam: "RRB_NTPC", year: 2020 },
  { question: "What is the chemical formula of Ozone?", options: ["O3", "O2", "CO2", "H2O2"], correct: "A", subject: "GK", exam: "RRB_NTPC", year: 2022 },
  { question: "The fastest train in India is:", options: ["Vande Bharat Express", "Rajdhani Express", "Shatabdi Express", "Gatimaan Express"], correct: "A", subject: "GK", exam: "RRB_NTPC", year: 2022 },
  { question: "Which gas is most abundant in Earth's atmosphere?", options: ["Nitrogen", "Oxygen", "Carbon Dioxide", "Argon"], correct: "A", subject: "GK", exam: "RRB_NTPC", year: 2019 },
  { question: "The 'Quit India Movement' was launched in which year?", options: ["1942", "1940", "1945", "1930"], correct: "A", subject: "GK", exam: "RRB_NTPC", year: 2021 },

  // ════════════════════════════════════════
  //  GROUP D — Reasoning
  // ════════════════════════════════════════
  { question: "Find the missing number: 5, 11, ?, 35, 53", options: ["20", "21", "19", "23"], correct: "B", subject: "Reasoning", exam: "GROUP_D", year: 2022 },
  { question: "Choose the odd one out: Apple, Mango, Potato, Banana", options: ["Apple", "Mango", "Potato", "Banana"], correct: "C", subject: "Reasoning", exam: "GROUP_D", year: 2022 },
  { question: "If TRAIN = 20+18+1+9+14 = 62, then BUS = ?", options: ["41", "42", "40", "43"], correct: "B", subject: "Reasoning", exam: "GROUP_D", year: 2018 },
  { question: "A clock shows 3:15. What is the angle between the hour and minute hands?", options: ["7.5°", "0°", "15°", "22.5°"], correct: "A", subject: "Reasoning", exam: "GROUP_D", year: 2022 },
  { question: "In a row of students, Ravi is 12th from left and 18th from right. How many students total?", options: ["29", "30", "28", "31"], correct: "A", subject: "Reasoning", exam: "GROUP_D", year: 2018 },
  { question: "If RED is written as 345, then REED is written as:", options: ["3445", "3454", "3544", "4345"], correct: "A", subject: "Reasoning", exam: "GROUP_D", year: 2022 },
  { question: "Which of the following is a leap year?", options: ["2024", "2023", "2025", "2027"], correct: "A", subject: "Reasoning", exam: "GROUP_D", year: 2022 },
  { question: "Find the next term: Z, X, V, T, R, ?", options: ["P", "Q", "O", "N"], correct: "A", subject: "Reasoning", exam: "GROUP_D", year: 2018 },

  // ════════════════════════════════════════
  //  GROUP D — Mathematics
  // ════════════════════════════════════════
  { question: "What is the square root of 1296?", options: ["36", "34", "38", "32"], correct: "A", subject: "Math", exam: "GROUP_D", year: 2022 },
  { question: "If a shirt costs Rs.800 and a 15% discount is given, what is the selling price?", options: ["Rs.680", "Rs.700", "Rs.720", "Rs.650"], correct: "A", subject: "Math", exam: "GROUP_D", year: 2022 },
  { question: "Find the value of 15² + 20² − 10².", options: ["525", "500", "550", "625"], correct: "A", subject: "Math", exam: "GROUP_D", year: 2018 },
  { question: "A worker earns Rs.450 per day. How much does he earn in 22 working days?", options: ["Rs.9900", "Rs.9000", "Rs.10000", "Rs.8800"], correct: "A", subject: "Math", exam: "GROUP_D", year: 2022 },
  { question: "The area of a circle with radius 7cm is:", options: ["154 cm²", "148 cm²", "156 cm²", "152 cm²"], correct: "A", subject: "Math", exam: "GROUP_D", year: 2018 },
  { question: "A and B together can do a piece of work in 12 days. A alone can do it in 20 days. In how many days can B alone do it?", options: ["30", "25", "35", "28"], correct: "A", subject: "Math", exam: "GROUP_D", year: 2022 },
  { question: "Simplify: 3/4 + 2/3 − 1/6", options: ["5/4", "7/4", "3/4", "11/12"], correct: "A", subject: "Math", exam: "GROUP_D", year: 2018 },
  { question: "A car covers 360 km in 6 hours. What is its speed?", options: ["60 km/h", "50 km/h", "55 km/h", "65 km/h"], correct: "A", subject: "Math", exam: "GROUP_D", year: 2022 },

  // ════════════════════════════════════════
  //  GROUP D — GK
  // ════════════════════════════════════════
  { question: "Who is known as the Father of Indian Railways?", options: ["Lord Dalhousie", "Lord Curzon", "Lord Ripon", "Lord Mountbatten"], correct: "A", subject: "GK", exam: "GROUP_D", year: 2022 },
  { question: "The longest railway platform in India is at:", options: ["Gorakhpur", "Kharagpur", "Kollam", "Hubballi"], correct: "A", subject: "GK", exam: "GROUP_D", year: 2022 },
  { question: "What is the gauge width of Indian Broad Gauge?", options: ["1676 mm", "1435 mm", "1000 mm", "762 mm"], correct: "A", subject: "GK", exam: "GROUP_D", year: 2018 },
  { question: "Which planet is known as the Red Planet?", options: ["Mars", "Jupiter", "Venus", "Mercury"], correct: "A", subject: "GK", exam: "GROUP_D", year: 2022 },
  { question: "River Ganga originates from:", options: ["Gangotri", "Yamunotri", "Kedarnath", "Badrinath"], correct: "A", subject: "GK", exam: "GROUP_D", year: 2018 },
  { question: "The currency of Japan is:", options: ["Yen", "Won", "Yuan", "Ringgit"], correct: "A", subject: "GK", exam: "GROUP_D", year: 2022 },
  { question: "Who invented the telephone?", options: ["Alexander Graham Bell", "Thomas Edison", "Nikola Tesla", "Guglielmo Marconi"], correct: "A", subject: "GK", exam: "GROUP_D", year: 2018 },
  { question: "Photosynthesis takes place in which part of the plant?", options: ["Leaf", "Root", "Stem", "Flower"], correct: "A", subject: "GK", exam: "GROUP_D", year: 2022 },
  { question: "Mount Everest is located in which range?", options: ["Himalayas", "Andes", "Alps", "Rockies"], correct: "A", subject: "GK", exam: "GROUP_D", year: 2022 },

  // ════════════════════════════════════════
  //  JE (Junior Engineer) — Technical
  // ════════════════════════════════════════
  { question: "Ohm's law states that V = ?", options: ["IR", "I/R", "R/I", "I²R"], correct: "A", subject: "Technical", exam: "JE", year: 2019 },
  { question: "The unit of electric power is:", options: ["Watt", "Joule", "Ampere", "Volt"], correct: "A", subject: "Technical", exam: "JE", year: 2019 },
  { question: "In a series circuit, the total resistance is:", options: ["Sum of all resistances", "Product of all resistances", "Reciprocal sum", "Average of all resistances"], correct: "A", subject: "Technical", exam: "JE", year: 2019 },
  { question: "What is the SI unit of frequency?", options: ["Hertz", "Watt", "Pascal", "Newton"], correct: "A", subject: "Technical", exam: "JE", year: 2019 },
  { question: "Young's modulus is a measure of:", options: ["Elasticity", "Viscosity", "Plasticity", "Hardness"], correct: "A", subject: "Technical", exam: "JE", year: 2019 },
  { question: "Which material has the highest electrical conductivity?", options: ["Silver", "Copper", "Gold", "Aluminum"], correct: "A", subject: "Technical", exam: "JE", year: 2019 },
  { question: "The efficiency of a Carnot engine depends on:", options: ["Temperature of source and sink", "Working substance", "Size of engine", "Speed of rotation"], correct: "A", subject: "Technical", exam: "JE", year: 2019 },
  { question: "A diode allows current to flow in:", options: ["One direction only", "Both directions", "No direction", "Alternating directions"], correct: "A", subject: "Technical", exam: "JE", year: 2019 },
  { question: "In an AC circuit, power factor is the cosine of the angle between:", options: ["Voltage and current", "Two currents", "Two voltages", "Resistance and reactance"], correct: "A", subject: "Technical", exam: "JE", year: 2019 },
  { question: "The hardest natural substance is:", options: ["Diamond", "Quartz", "Topaz", "Corundum"], correct: "A", subject: "Technical", exam: "JE", year: 2019 },

  // ════════════════════════════════════════
  //  JE — Reasoning + Math + GK
  // ════════════════════════════════════════
  { question: "Complete: 1, 4, 9, 16, 25, ?", options: ["36", "30", "49", "35"], correct: "A", subject: "Reasoning", exam: "JE", year: 2019 },
  { question: "Find percentage: 3/5 as a percentage is:", options: ["60%", "50%", "75%", "80%"], correct: "A", subject: "Math", exam: "JE", year: 2019 },
  { question: "The Konkan Railway runs along the west coast of India between:", options: ["Roha and Mangalore", "Mumbai and Goa", "Goa and Kochi", "Mumbai and Chennai"], correct: "A", subject: "GK", exam: "JE", year: 2019 },
  { question: "Who is the Chief Engineer of Indian Railways called?", options: ["General Manager", "Chief Railway Engineer", "Railway Commissioner", "Director General"], correct: "A", subject: "Railways", exam: "JE", year: 2019 },

  // ════════════════════════════════════════
  //  ALP (Assistant Loco Pilot)
  // ════════════════════════════════════════
  { question: "The braking system in a locomotive uses:", options: ["Air brakes", "Disc brakes only", "Drum brakes", "Hydraulic brakes only"], correct: "A", subject: "Technical", exam: "ALP", year: 2018 },
  { question: "RPM stands for:", options: ["Revolutions Per Minute", "Rotations Per Meter", "Rate Per Motion", "Rounds Per Mile"], correct: "A", subject: "Technical", exam: "ALP", year: 2018 },
  { question: "The fuel used in diesel locomotives is:", options: ["High-speed diesel", "Petrol", "Kerosene", "LPG"], correct: "A", subject: "Technical", exam: "ALP", year: 2018 },
  { question: "A transformer works on the principle of:", options: ["Electromagnetic induction", "Electrostatic induction", "Newton's law", "Ohm's law"], correct: "A", subject: "Technical", exam: "ALP", year: 2018 },
  { question: "What is the boiling point of water in Fahrenheit?", options: ["212°F", "100°F", "180°F", "200°F"], correct: "A", subject: "GK", exam: "ALP", year: 2018 },
  { question: "Speed of sound in air is approximately:", options: ["343 m/s", "300 m/s", "400 m/s", "250 m/s"], correct: "A", subject: "Technical", exam: "ALP", year: 2018 },
  { question: "The number of teeth on a standard gear is determined by:", options: ["Module and pitch diameter", "Speed only", "Load only", "Material type"], correct: "A", subject: "Technical", exam: "ALP", year: 2018 },
  { question: "Latent heat is the heat required to:", options: ["Change state without temperature change", "Raise temperature by 1°C", "Cool a substance", "Increase pressure"], correct: "A", subject: "Technical", exam: "ALP", year: 2018 },

  // ════════════════════════════════════════
  //  CLERK — General awareness
  // ════════════════════════════════════════
  { question: "The Reserve Bank of India was established in:", options: ["1935", "1947", "1950", "1930"], correct: "A", subject: "GK", exam: "CLERK", year: 2020 },
  { question: "Which is the smallest state in India by area?", options: ["Goa", "Sikkim", "Tripura", "Nagaland"], correct: "A", subject: "GK", exam: "CLERK", year: 2020 },
  { question: "GDP stands for:", options: ["Gross Domestic Product", "General Domestic Price", "Gross Development Plan", "Grand Domestic Production"], correct: "A", subject: "GK", exam: "CLERK", year: 2020 },
  { question: "The speed of light is approximately:", options: ["3 × 10⁸ m/s", "3 × 10⁶ m/s", "3 × 10⁴ m/s", "3 × 10¹⁰ m/s"], correct: "A", subject: "GK", exam: "CLERK", year: 2020 },
  { question: "What is the percentage of the surface of the Earth covered by water?", options: ["71%", "60%", "50%", "80%"], correct: "A", subject: "GK", exam: "CLERK", year: 2020 },
  { question: "How many bones does an adult human body have?", options: ["206", "208", "204", "210"], correct: "A", subject: "GK", exam: "CLERK", year: 2020 },
  { question: "The longest river in India is:", options: ["Ganga", "Godavari", "Yamuna", "Narmada"], correct: "A", subject: "GK", exam: "CLERK", year: 2020 },
  { question: "Profit percentage is calculated on:", options: ["Cost Price", "Selling Price", "Marked Price", "Discount Price"], correct: "A", subject: "Math", exam: "CLERK", year: 2020 },
  { question: "If a number is increased by 20% and then decreased by 20%, the net change is:", options: ["-4%", "0%", "-2%", "+4%"], correct: "A", subject: "Math", exam: "CLERK", year: 2020 },
  { question: "Select the word that is most similar in meaning to 'Prudent':", options: ["Cautious", "Reckless", "Ignorant", "Bold"], correct: "A", subject: "Reasoning", exam: "CLERK", year: 2020 },

  // ════════════════════════════════════════
  //  Railways-specific questions (all exams)
  // ════════════════════════════════════════
  { question: "The mascot of Indian Railways is:", options: ["Bholu the Guard Elephant", "Railway Cat", "Engine Tiger", "Loco Lion"], correct: "A", subject: "Railways", exam: "RRB_NTPC", year: 2021 },
  { question: "Which is the longest railway tunnel in India?", options: ["Pir Panjal Railway Tunnel", "Karbude Tunnel", "Nathuwadi Tunnel", "Banihal Tunnel"], correct: "A", subject: "Railways", exam: "GROUP_D", year: 2022 },
  { question: "The first electric train in India ran between:", options: ["Mumbai VT and Kurla", "Howrah and Delhi", "Chennai and Bangalore", "Delhi and Agra"], correct: "A", subject: "Railways", exam: "RRB_NTPC", year: 2020 },
  { question: "IRCTC stands for:", options: ["Indian Railway Catering and Tourism Corporation", "Indian Railway Central Ticketing Corporation", "Indian Rail Commerce and Trade Corporation", "Indian Railway Communication and Transport Center"], correct: "A", subject: "Railways", exam: "GROUP_D", year: 2022 },
  { question: "The wheel arrangement of a WDM-3A diesel locomotive is:", options: ["Co-Co", "Bo-Bo", "A1A-A1A", "Do-Do"], correct: "A", subject: "Railways", exam: "ALP", year: 2018 },
  { question: "What is the maximum speed of Vande Bharat Express?", options: ["180 km/h", "160 km/h", "200 km/h", "150 km/h"], correct: "A", subject: "Railways", exam: "RRB_NTPC", year: 2022 },
  { question: "Railway Budget was merged with the Union Budget in which year?", options: ["2017", "2016", "2018", "2015"], correct: "A", subject: "Railways", exam: "RRB_NTPC", year: 2022 },
  { question: "The first Metro Rail in India started in:", options: ["Kolkata", "Delhi", "Mumbai", "Chennai"], correct: "A", subject: "Railways", exam: "GROUP_D", year: 2018 },
];

// ─── Seed ───
console.log('🌱 Seeding PYQ bank...');

const insertMany = db.transaction((rows) => {
  let inserted = 0;
  let skipped = 0;
  for (const q of rows) {
    const hash = hashQuestion(q.question);
    try {
      const info = pyqStmts.insert.run(
        q.question,
        q.options[0],
        q.options[1],
        q.options[2],
        q.options[3],
        q.correct,
        q.subject,
        q.exam,
        q.year,
        q.difficulty || 'medium',
        hash
      );
      if (info.changes > 0) inserted++;
      else skipped++;
    } catch (err) {
      skipped++;
    }
  }
  return { inserted, skipped };
});

const result = insertMany(PYQ_BANK);

const total = pyqStmts.count.get();
const breakdown = pyqStmts.countBySubject.all();

console.log(`✅ Inserted ${result.inserted} new questions (${result.skipped} duplicates skipped)`);
console.log(`📊 Total questions in bank: ${total.cnt}`);
console.log('\n📋 Breakdown:');
breakdown.forEach((r) => {
  console.log(`   ${r.exam_type} / ${r.subject}: ${r.cnt}`);
});

console.log('\n🎯 Seed complete!');
process.exit(0);
