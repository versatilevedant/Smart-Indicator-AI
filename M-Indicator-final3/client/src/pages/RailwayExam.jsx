/**
 * RailwayExam.jsx — Full-screen Railway Recruitment Exam System
 *
 * Phases: select → instructions → exam → result
 * Matches reference design: dark theme, 2-column layouts, proctoring
 */
import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaTrain, FaDesktop, FaVideo, FaBox, FaLandmark, FaRocket, FaClipboardList, FaCamera, FaCircleCheck, FaCircleXmark, FaBookmark, FaFloppyDisk, FaArrowsRotate, FaTrophy, FaDumbbell, FaChartBar, FaLightbulb, FaChevronUp, FaChevronDown, FaClock, FaTriangleExclamation } from 'react-icons/fa6';
import useExamStore from '../store/examStore';
import useDeliveryStore from '../store/deliveryStore';

const fade = { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -16 }, transition: { duration: 0.25 } };
function fmt(s) { return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }

// ═══════════════════════════════════════════════════════════
//  ROOT — phase router + auth bootstrap
// ═══════════════════════════════════════════════════════════
export default function RailwayExam() {
  const dToken = useDeliveryStore(s => s.token);
  const dLogin = useDeliveryStore(s => s.login);
  const setToken = useExamStore(s => s.setToken);
  const phase = useExamStore(s => s.phase);
  const fetchExams = useExamStore(s => s.fetchExams);

  useEffect(() => { if (!dToken) dLogin(); }, [dToken, dLogin]);
  useEffect(() => { if (dToken) setToken(dToken); }, [dToken, setToken]);
  useEffect(() => { fetchExams(); }, [fetchExams]);

  switch (phase) {
    case 'select':       return <SelectPage />;
    case 'instructions': return <InstructionsPage />;
    case 'exam':         return <ExamScreen />;
    case 'result':       return <ResultDashboard />;
    default:             return <SelectPage />;
  }
}

// ═══════════════════════════════════════════════════════════
//  SELECT PAGE — choose exam
// ═══════════════════════════════════════════════════════════
function SelectPage() {
  const exams = useExamStore(s => s.exams);
  const selectExam = useExamStore(s => s.selectExam);

  return (
    <motion.div className="min-h-screen bg-gray-950 text-white" {...fade}>
      <div className="max-w-3xl mx-auto px-6 py-10">
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-2"><FaTrain className="text-blue-400" /> Railway Recruitment Exams</h1>
        <p className="text-gray-400 text-sm mb-8">Select an exam to view instructions and begin.</p>

        {exams.length === 0 ? (
          <p className="text-gray-500 text-center py-12">Loading available exams...</p>
        ) : (
          <div className="space-y-3">
            {exams.map(exam => (
              <button
                key={exam.id}
                onClick={() => selectExam(exam.id)}
                className="w-full text-left bg-gray-900 border border-gray-800 hover:border-gray-600 rounded-xl p-5 transition group"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <div className="text-lg font-semibold group-hover:text-blue-400 transition">{exam.title}</div>
                    <div className="text-gray-400 text-xs mt-1">{exam.duration_minutes} minutes · {exam.questionCount} Questions · Pass: {exam.passing_percent}%</div>
                    <p className="text-gray-500 text-xs mt-2 max-w-lg">{exam.description}</p>
                  </div>
                  <span className="text-gray-600 text-2xl group-hover:text-gray-400 transition">→</span>
                </div>
                {exam.sections && (
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {exam.sections.map(s => (
                      <span key={s.id} className="text-[11px] bg-gray-800 text-gray-400 px-2 py-0.5 rounded">
                        {s.name}
                      </span>
                    ))}
                  </div>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════
//  INSTRUCTIONS PAGE — rules + device check + exam pattern
//  Matches reference screenshot 1: 2-column layout
// ═══════════════════════════════════════════════════════════
function InstructionsPage() {
  const selectedExam = useExamStore(s => s.selectedExam);
  const startExam = useExamStore(s => s.startExam);
  const setPhase = useExamStore(s => s.setPhase);
  const loading = useExamStore(s => s.loading);
  const error = useExamStore(s => s.error);

  const [checks, setChecks] = useState({ fullscreen: null, webcam: null, js: true, storage: null });
  const [camStream, setCamStream] = useState(null);
  const [testing, setTesting] = useState(false);
  const vidRef = useRef(null);

  useEffect(() => () => { if (camStream) camStream.getTracks().forEach(t => t.stop()); }, [camStream]);

  const runChecks = async () => {
    setTesting(true);
    const c = { fullscreen: false, webcam: false, js: true, storage: false };
    c.fullscreen = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
    try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); c.storage = true; } catch { c.storage = false; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      c.webcam = true;
      setCamStream(stream);
      if (vidRef.current) vidRef.current.srcObject = stream;
    } catch { c.webcam = false; }
    setChecks(c);
    setTesting(false);
  };

  const testWebcam = async () => {
    if (camStream) { camStream.getTracks().forEach(t => t.stop()); setCamStream(null); }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      setCamStream(stream);
      setChecks(p => ({ ...p, webcam: true }));
      if (vidRef.current) vidRef.current.srcObject = stream;
    } catch { setChecks(p => ({ ...p, webcam: false })); }
  };

  const allPass = checks.fullscreen && checks.webcam && checks.js && checks.storage;

  const handleStart = async () => {
    if (camStream) { camStream.getTracks().forEach(t => t.stop()); setCamStream(null); }
    await startExam();
  };

  if (!selectedExam) return null;
  const exam = selectedExam;
  const totalQ = exam.questionCount || exam.sections?.reduce((s, sec) => s + sec.total_questions, 0) || 0;

  const rules = [
    ['Exam will run in', 'full-screen mode', '. Exiting will trigger a warning.'],
    ['', 'Webcam monitoring', ' is active throughout. Ensure good lighting.'],
    ['', 'Tab switching', ' is detected. 3 violations will auto-submit your exam.'],
    ['Copy / paste and right-click are', 'disabled', ' during the exam.'],
    ['Timer auto-submits when it reaches 00:00.'],
    ['You can', 'Mark for Review', ' and return to questions before final submission.'],
    ['Negative marking applies as per official exam pattern.'],
  ];

  return (
    <motion.div className="min-h-screen bg-gray-950 text-white" {...fade}>
      <div className="max-w-6xl mx-auto px-6 py-6">
        {/* Header */}
        <button onClick={() => setPhase('select')} className="text-gray-400 hover:text-white text-sm mb-4 flex items-center gap-1">← Back</button>
        <h1 className="text-2xl font-bold mb-0.5">{exam.title} — Instructions</h1>
        <p className="text-gray-500 text-sm mb-6">{exam.duration_minutes} minutes · {totalQ} Questions · Adaptive PYQ Selection</p>

        {error && <div className="bg-red-900/30 border border-red-600/40 rounded-lg p-3 mb-4 text-red-300 text-sm">{error}</div>}

        {/* Two-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5">
          {/* LEFT COLUMN */}
          <div className="space-y-5">
            {/* Exam Rules */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <h2 className="text-base font-semibold mb-4 flex items-center gap-2">
                <span className="text-red-400">⊘</span> Exam Rules
              </h2>
              <div className="space-y-3">
                {rules.map((parts, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <span className="w-2 h-2 mt-1.5 rounded-full bg-blue-500 shrink-0" />
                    <p className="text-gray-300 text-sm leading-relaxed">
                      {parts.map((p, j) => j % 2 === 1 ? <strong key={j} className="text-white">{p}</strong> : <span key={j}>{p}</span>)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Exam Pattern */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <h2 className="text-base font-semibold mb-4 flex items-center gap-2">
                <span className="text-blue-400">⊞</span> Exam Pattern
              </h2>
              <div className="space-y-2">
                {exam.sections?.map(s => (
                  <div key={s.id} className="bg-gray-800/60 rounded-lg px-4 py-2.5 flex justify-between items-center">
                    <span className="text-gray-200 text-sm font-medium">{s.name}</span>
                    <div className="flex items-center gap-3 text-sm">
                      <span className="text-gray-400">{s.total_questions} Qs</span>
                      <span className="text-green-400">+{s.marks_per_question}</span>
                      <span className="text-red-400">-{s.negative_marks}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div className="space-y-5">
            {/* Device Check */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <h2 className="text-base font-semibold mb-4 flex items-center gap-2">
                <span className="text-green-400">☑</span> Device Check
              </h2>
              {checks.fullscreen === null ? (
                <button onClick={runChecks} disabled={testing}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white text-sm font-medium py-2.5 rounded-lg mb-3">
                  {testing ? 'Checking...' : 'Run Device Check'}
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <DevChk label="Fullscreen" ok={checks.fullscreen} icon={<FaDesktop />} />
                  <DevChk label="Webcam" ok={checks.webcam} icon={<FaVideo />} />
                  <DevChk label="JavaScript" ok={checks.js} icon="✓" />
                  <DevChk label="Storage" ok={checks.storage} icon={<FaBox />} />
                </div>
              )}
              {/* Webcam preview / test */}
              {camStream && (
                <video ref={vidRef} autoPlay muted playsInline className="w-full h-32 object-cover rounded-lg border border-gray-700 bg-black mb-3" />
              )}
              <button onClick={testWebcam}
                className="w-full bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-300 text-sm py-2 rounded-lg transition">
                <FaVideo className="inline mr-1" /> Test Webcam
              </button>
            </div>

            {/* Legend */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <h2 className="text-base font-semibold mb-3 flex items-center gap-2">
                <span className="text-purple-400">⊗</span> Legend
              </h2>
              <div className="space-y-2 text-sm">
                <LegendItem color="bg-gray-600" label="Not Visited" />
                <LegendItem color="bg-green-500" label="Answered" />
                <LegendItem color="bg-orange-500" label="Marked for Review" />
                <LegendItem color="bg-yellow-500" label="Answered + Marked" />
              </div>
            </div>

            {/* Start Button */}
            <button
              onClick={handleStart}
              disabled={!allPass || loading}
              className={`w-full py-4 rounded-xl font-bold text-base transition ${
                allPass && !loading
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-lg shadow-purple-900/30'
                  : 'bg-gray-700 text-gray-500 cursor-not-allowed'
              }`}>
              {loading ? 'Starting...' : allPass ? '▶ Start Exam — Enter Fullscreen' : 'Complete Device Check First'}
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function DevChk({ label, ok, icon }) {
  return (
    <div className={`rounded-lg px-3 py-2 text-sm flex items-center gap-2 border ${
      ok ? 'border-green-700/50 bg-green-900/20 text-green-400' : 'border-red-700/50 bg-red-900/20 text-red-400'
    }`}>
      <span className="text-xs">{ok ? '✓' : '✗'}</span>
      <span>{icon}</span>
      <span className="font-medium">{label}</span>
    </div>
  );
}

function LegendItem({ color, label }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className={`w-4 h-4 rounded ${color}`} />
      <span className="text-gray-300">{label}</span>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  EXAM SCREEN — fullscreen proctored exam
//  Matches reference screenshot 2: top tabs, left question, right sidebar
// ═══════════════════════════════════════════════════════════
function ExamScreen() {
  const exam = useExamStore(s => s.exam);
  const questions = useExamStore(s => s.questions);
  const answers = useExamStore(s => s.answers);
  const marked = useExamStore(s => s.markedForReview);
  const idx = useExamStore(s => s.currentIndex);
  const time = useExamStore(s => s.timeRemaining);
  const violations = useExamStore(s => s.violations);
  const setAnswer = useExamStore(s => s.setAnswer);
  const clearAns = useExamStore(s => s.clearAnswer);
  const toggleRev = useExamStore(s => s.toggleReview);
  const setIdx = useExamStore(s => s.setCurrentIndex);
  const tick = useExamStore(s => s.tickTimer);
  const recViolation = useExamStore(s => s.recordViolation);
  const submitExam = useExamStore(s => s.submitExam);
  const ld = useExamStore(s => s.loading);

  const [confirm, setConfirm] = useState(false);
  const [vMsg, setVMsg] = useState(null);
  const [activeSection, setActiveSection] = useState(null);
  const [camActive, setCamActive] = useState(false);
  const vidRef = useRef(null);
  const streamRef = useRef(null);

  const q = questions[idx];
  const sections = exam?.sections || [];
  const answered = Object.keys(answers).length;

  // ── Fullscreen ──
  useEffect(() => {
    const enterFS = async () => {
      try {
        const el = document.documentElement;
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
      } catch {}
    };
    enterFS();
    const onFS = () => {
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        recViolation('fullscreen_exit').then(d => {
          if (d?.autoSubmitted) setVMsg('Exam auto-submitted due to 3 violations.');
          else if (d) { setVMsg(`Fullscreen exit! Violation ${d.violations}/3`); enterFS(); setTimeout(() => setVMsg(null), 4000); }
        });
      }
    };
    document.addEventListener('fullscreenchange', onFS);
    document.addEventListener('webkitfullscreenchange', onFS);
    return () => {
      document.removeEventListener('fullscreenchange', onFS);
      document.removeEventListener('webkitfullscreenchange', onFS);
      if (document.fullscreenElement) document.exitFullscreen?.();
    };
  }, [recViolation]);

  // ── Tab switch ──
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) {
        recViolation('tab_switch').then(d => {
          if (d?.autoSubmitted) setVMsg('Exam auto-submitted due to 3 violations.');
          else if (d) { setVMsg(`Tab switch detected! Violation ${d.violations}/3`); setTimeout(() => setVMsg(null), 4000); }
        });
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [recViolation]);

  // ── Anti-cheat ──
  useEffect(() => {
    const p = e => e.preventDefault();
    const k = e => {
      if (e.key === 'F12' || (e.ctrlKey && 'cvauspi'.includes(e.key.toLowerCase())) ||
          (e.ctrlKey && e.shiftKey && 'ijc'.includes(e.key.toLowerCase()))) e.preventDefault();
    };
    const events = [['contextmenu', p], ['copy', p], ['cut', p], ['paste', p], ['selectstart', p], ['keydown', k]];
    events.forEach(([e, h]) => document.addEventListener(e, h));
    return () => events.forEach(([e, h]) => document.removeEventListener(e, h));
  }, []);

  // ── Timer ──
  useEffect(() => { const t = setInterval(tick, 1000); return () => clearInterval(t); }, [tick]);
  useEffect(() => {
    if (time === 0 && exam) { document.fullscreenElement && document.exitFullscreen?.(); submitExam(); }
  }, [time, exam, submitExam]);

  // ── Webcam ──
  useEffect(() => {
    (async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: true });
        streamRef.current = s;
        if (vidRef.current) vidRef.current.srcObject = s;
        setCamActive(true);
      } catch { setCamActive(false); }
    })();
    return () => { streamRef.current?.getTracks().forEach(t => t.stop()); };
  }, []);

  // ── Section filtering ──
  const sectionQMap = useMemo(() => {
    const m = {};
    questions.forEach((q, i) => { if (!m[q.sectionId]) m[q.sectionId] = []; m[q.sectionId].push(i); });
    return m;
  }, [questions]);

  const paletteIndices = activeSection ? (sectionQMap[activeSection] || []) : questions.map((_, i) => i);

  const doSubmit = () => { document.fullscreenElement && document.exitFullscreen?.(); submitExam(); };

  if (!q) return <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center">Loading...</div>;

  return (
    <div className="h-screen bg-gray-950 text-white flex flex-col select-none" style={{ userSelect: 'none' }}>
      {/* Violation banner */}
      {vMsg && <div className="bg-red-600 text-center py-2 text-sm font-medium shrink-0">{vMsg}</div>}

      {/* ── Top bar with section tabs ── */}
      <div className="bg-gray-900 border-b border-gray-800 px-4 py-0 flex items-stretch shrink-0">
        {/* Exam name tab */}
        <button
          onClick={() => setActiveSection(null)}
          className={`px-4 py-3 text-sm font-bold flex items-center gap-1.5 border-b-2 transition ${
            !activeSection ? 'border-blue-500 text-blue-400' : 'border-transparent text-gray-400 hover:text-white'
          }`}>
          <FaLandmark className="inline mr-1" /> {exam?.title?.split(' ').slice(0, 2).join(' ')}
        </button>
        {sections.map(s => (
          <button key={s.id}
            onClick={() => setActiveSection(s.id === activeSection ? null : s.id)}
            className={`px-3 py-3 text-sm border-b-2 transition whitespace-nowrap ${
              activeSection === s.id ? 'border-blue-500 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'
            }`}>
            {s.name}
          </button>
        ))}
        <div className="flex-1" />
        {/* Timer */}
        <div className={`flex items-center gap-1.5 px-3 text-lg font-mono font-bold ${time < 300 ? 'text-red-400 animate-pulse' : 'text-green-400'}`}>
          <FaClock className="inline mr-1" /> {fmt(time)}
        </div>
        {/* Submit */}
        <button onClick={() => setConfirm(true)}
          className="my-1.5 px-4 rounded-lg text-sm font-bold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 transition">
          <FaRocket className="inline mr-1" /> Submit
        </button>
      </div>

      {/* ── Main area ── */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left — Question */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-8 py-6">
            {/* Meta */}
            <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
              <span><FaClipboardList className="inline mr-1" />{q.year && `RRB ${q.year}`}</span>
              <span>·</span>
              <span>{q.topic}</span>
              <span>·</span>
              <span className="uppercase">{q.difficulty}</span>
            </div>
            <div className="text-xs text-gray-500 mb-2 uppercase tracking-wide">
              Question {idx + 1} of {questions.length}
            </div>
            <h2 className="text-lg font-semibold mb-6 leading-relaxed max-w-3xl">{q.questionText}</h2>

            {/* Options */}
            <div className="space-y-3 max-w-3xl">
              {['A', 'B', 'C', 'D'].map(opt => {
                const sel = answers[q.id] === opt;
                return (
                  <button key={opt} onClick={() => setAnswer(q.id, opt)}
                    className={`w-full text-left px-4 py-3.5 rounded-xl border-2 text-sm transition flex items-center gap-3 ${
                      sel ? 'border-blue-500 bg-blue-900/30 text-white' : 'border-gray-700 bg-gray-900/50 hover:border-gray-600 text-gray-300'
                    }`}>
                    <span className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      sel ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400'
                    }`}>{opt}</span>
                    <span className="leading-relaxed">{q.options[opt]}</span>
                  </button>
                );
              })}
            </div>

            {/* Action buttons */}
            <div className="flex gap-3 mt-5 max-w-3xl">
              <button onClick={() => toggleRev(q.id)}
                className={`px-4 py-2 rounded-lg text-xs font-medium border transition ${
                  marked[q.id] ? 'border-orange-500 bg-orange-900/30 text-orange-300' : 'border-gray-700 text-gray-400 hover:text-white'
                }`}>
                {marked[q.id] ? '★ Marked for Review' : '☆ Mark for Review'}
              </button>
              <button onClick={() => clearAns(q.id)} disabled={!answers[q.id]}
                className="px-4 py-2 rounded-lg text-xs font-medium border border-gray-700 text-gray-400 hover:text-white disabled:opacity-30 transition">
                ✕ Clear Response
              </button>
            </div>
          </div>

          {/* Bottom nav */}
          <div className="bg-gray-900 border-t border-gray-800 px-6 py-3 flex items-center justify-between shrink-0">
            <button disabled={idx === 0} onClick={() => setIdx(Math.max(0, idx - 1))}
              className="px-5 py-2.5 rounded-xl text-sm font-medium bg-gray-800 hover:bg-gray-700 disabled:opacity-30 transition">
              ← Previous
            </button>
            <span className="text-gray-500 text-sm">{answered} answered</span>
            {idx < questions.length - 1 ? (
              <button onClick={() => setIdx(idx + 1)}
                className="px-5 py-2.5 rounded-xl text-sm font-medium bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 transition">
                Next →
              </button>
            ) : (
              <button onClick={() => setConfirm(true)}
                className="px-5 py-2.5 rounded-xl text-sm font-medium bg-green-600 hover:bg-green-700 transition">
                Submit ✓
              </button>
            )}
          </div>
        </div>

        {/* Right — Sidebar */}
        <div className="w-[280px] bg-gray-900 border-l border-gray-800 flex flex-col shrink-0 overflow-hidden">
          {/* Webcam */}
          <div className="p-3 border-b border-gray-800">
            <div className="relative w-full h-32 bg-black rounded-lg overflow-hidden">
              <video ref={vidRef} autoPlay muted playsInline className="w-full h-full object-cover" />
              {!camActive && (
                <div className="absolute inset-0 flex items-center justify-center text-gray-600 text-xs"><FaCamera className="inline mr-1" /> No camera</div>
              )}
            </div>
            <div className={`text-center text-[10px] mt-1.5 flex items-center justify-center gap-1 ${camActive ? 'text-green-400' : 'text-red-400'}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${camActive ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`} />
              {camActive ? 'Monitoring active' : 'Camera unavailable'}
            </div>
          </div>

          {/* Question Palette */}
          <div className="flex-1 overflow-y-auto p-3">
            <div className="text-[10px] text-gray-500 uppercase tracking-wider mb-2 font-semibold">Question Palette</div>
            <div className="grid grid-cols-5 gap-1.5">
              {paletteIndices.map(i => {
                const qItem = questions[i];
                const isAns = !!answers[qItem.id];
                const isMrk = !!marked[qItem.id];
                const isCur = i === idx;
                let bg = 'bg-gray-700 text-gray-400';
                if (isAns && isMrk) bg = 'bg-yellow-500 text-black';
                else if (isAns) bg = 'bg-green-500 text-white';
                else if (isMrk) bg = 'bg-orange-500 text-white';
                return (
                  <button key={qItem.id} onClick={() => setIdx(i)}
                    className={`w-9 h-9 rounded-lg text-xs font-bold ${bg} ${isCur ? 'ring-2 ring-blue-400' : ''} transition`}>
                    {i + 1}
                  </button>
                );
              })}
            </div>
            {/* Legend */}
            <div className="mt-4 space-y-1.5 text-[10px] text-gray-500">
              <div className="flex items-center gap-2"><span className="w-3 h-3 bg-green-500 rounded" /> Answered</div>
              <div className="flex items-center gap-2"><span className="w-3 h-3 bg-orange-500 rounded" /> Marked for Review</div>
              <div className="flex items-center gap-2"><span className="w-3 h-3 bg-gray-700 rounded" /> Not Answered</div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Submit confirmation ── */}
      {confirm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 max-w-sm w-full">
            <h3 className="text-lg font-bold mb-3">Submit Exam?</h3>
            <div className="text-sm text-gray-400 space-y-1.5 mb-5">
              <p><FaCircleCheck className="inline mr-1 text-green-400" /> Answered: <strong className="text-green-400">{answered}</strong> / {questions.length}</p>
              <p><FaCircleXmark className="inline mr-1 text-red-400" /> Unanswered: <strong className="text-red-400">{questions.length - answered}</strong></p>
              <p><FaBookmark className="inline mr-1 text-orange-400" /> Marked: <strong className="text-orange-400">{Object.keys(marked).length}</strong></p>
              <p><FaClock className="inline mr-1 text-blue-400" /> Time left: <strong className="text-blue-400">{fmt(time)}</strong></p>
              <p className="text-orange-300 text-xs mt-2">Once submitted, you cannot change answers.</p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setConfirm(false)} className="flex-1 py-2.5 rounded-xl bg-gray-800 hover:bg-gray-700 text-sm">
                Go Back
              </button>
              <button onClick={doSubmit} disabled={ld}
                className="flex-1 py-2.5 rounded-xl bg-green-600 hover:bg-green-500 text-sm font-bold">
                {ld ? 'Submitting...' : 'Confirm Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  RESULT DASHBOARD
//  Matches reference screenshots 3-4: score, sections, weak topics,
//  improvement plan, detailed expandable question review
// ═══════════════════════════════════════════════════════════
function ResultDashboard() {
  const result = useExamStore(s => s.result);
  const detail = useExamStore(s => s.detailedResult);
  const fetchDetail = useExamStore(s => s.fetchDetailedResult);
  const resetExam = useExamStore(s => s.resetExam);

  const [expanded, setExpanded] = useState({});
  const [filterSection, setFilterSection] = useState('all');

  useEffect(() => {
    if (result?.attemptId && !detail) fetchDetail(result.attemptId);
  }, [result, detail, fetchDetail]);

  if (!result) return <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center">Loading result...</div>;

  const r = result;
  const weakTopics = detail?.weakTopics || [];
  const allReview = detail?.questionReview || [];
  const sections = detail?.sections || [];

  const filteredReview = filterSection === 'all'
    ? allReview
    : filterSection === 'incorrect' ? allReview.filter(q => q.userAnswer && !q.isCorrect)
    : filterSection === 'skipped' ? allReview.filter(q => !q.userAnswer)
    : allReview.filter(q => q.sectionId === filterSection);

  const toggle = (qid) => setExpanded(p => ({ ...p, [qid]: !p[qid] }));

  const durMin = r.durationSeconds ? Math.floor(r.durationSeconds / 60) : 0;
  const passed = r.passed;

  return (
    <motion.div className="min-h-screen bg-gray-950 text-white" {...fade}>
      <div className="max-w-6xl mx-auto px-6 py-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">{r.examTitle} — Result</h1>
          <div className="flex gap-2">
            <button className="px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-sm text-gray-300 transition">
              <FaFloppyDisk className="inline mr-1" /> Save Report
            </button>
            <button onClick={resetExam}
              className="px-4 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-sm font-medium transition">
              <FaArrowsRotate className="inline mr-1" /> Attempt Again
            </button>
          </div>
        </div>

        {/* Score card */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6">
          <div className="flex items-start gap-6">
            {/* Percentage circle */}
            <div className="text-center shrink-0 w-20">
              <div className={`text-3xl font-bold ${passed ? 'text-green-400' : 'text-red-400'}`}>{r.scorePercent}%</div>
              <div className="text-gray-500 text-xs mt-0.5">Score</div>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-2xl">{passed ? <FaTrophy className="text-yellow-400" /> : <FaDumbbell className="text-blue-400" />}</span>
                <span className="text-xl font-bold">{passed ? 'Qualified for Railway Round' : 'Needs Improvement'}</span>
              </div>
              <div className="text-gray-400 text-sm mb-3">
                <span className={`text-lg font-bold ${passed ? 'text-green-400' : 'text-red-400'}`}>
                  {r.totalScore} / {r.totalMarks}
                </span>
                {' '}Marks · Time used: {durMin} min
              </div>
              <div className="flex flex-wrap gap-2">
                <Pill label={`${r.correctCount} Correct`} color="text-green-400 border-green-600/40" />
                <Pill label={`${r.wrongCount} Wrong`} color="text-red-400 border-red-600/40" />
                <Pill label={`${r.skippedCount} Skipped`} color="text-gray-400 border-gray-600" />
                <Pill label={`${r.attemptedPercent}% Attempted`} color="text-blue-400 border-blue-600/40" />
              </div>
            </div>
          </div>
          {r.violations > 0 && (
            <div className="text-xs text-yellow-400 mt-3 border-t border-gray-800 pt-2"><FaTriangleExclamation className="inline mr-1" /> Violations recorded: {r.violations}{r.terminated ? ' (Exam terminated)' : ''}</div>
          )}
        </div>

        {/* Two-column: Subject Performance + Weak Topics */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
          {/* Subject Performance */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
            <h3 className="text-base font-semibold mb-4 flex items-center gap-2">
              <FaChartBar className="text-blue-400" /> Subject Performance
            </h3>
            <div className="space-y-3">
              {r.sectionBreakdown?.map((sec, i) => (
                <div key={i}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm text-gray-300 max-w-[160px] leading-tight">{sec.sectionName}</span>
                    <div className="flex items-center gap-3 text-xs">
                      <span className={`font-bold ${sec.accuracy >= 50 ? 'text-green-400' : 'text-red-400'}`}>{sec.accuracy}%</span>
                      <span className="text-gray-500">{sec.correct}C {sec.wrong}W {sec.skipped}S</span>
                    </div>
                  </div>
                  <div className="h-2 bg-gray-800 rounded-full overflow-hidden flex">
                    <div className="bg-green-500 h-full" style={{ width: `${sec.totalQuestions > 0 ? (sec.correct / sec.totalQuestions) * 100 : 0}%` }} />
                    <div className="bg-red-500 h-full" style={{ width: `${sec.totalQuestions > 0 ? (sec.wrong / sec.totalQuestions) * 100 : 0}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Weak Topics */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
            <h3 className="text-base font-semibold mb-4 flex items-center gap-2">
              <FaTriangleExclamation className="text-yellow-400" /> Weak Topics (ML Analysis)
            </h3>
            {weakTopics.length === 0 ? (
              <p className="text-green-400 text-sm">No weak areas detected. Great performance!</p>
            ) : (
              <div className="space-y-2">
                {weakTopics.map((t, i) => (
                  <div key={i} className="bg-gray-800/60 rounded-lg px-4 py-2.5 flex justify-between items-center">
                    <div>
                      <div className="text-sm font-medium text-gray-200">{t.topic}</div>
                      <div className="text-xs text-gray-500">{t.section}</div>
                    </div>
                    <span className="text-red-400 font-bold text-sm">{t.accuracy}%</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Personalized Improvement Plan */}
        {weakTopics.length > 0 && (
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 mb-6">
            <h3 className="text-base font-semibold mb-3 flex items-center gap-2">
              <FaLightbulb className="text-yellow-300" /> Personalized Improvement Plan
            </h3>
            <div className="space-y-2 text-sm text-gray-300">
              {weakTopics.slice(0, 5).map((t, i) => (
                <p key={i}>
                  Revise <strong className="text-white">{t.topic}</strong> ({t.section}) — {t.accuracy}% accuracy. Focus on conceptual clarity and practice more questions in this area.
                </p>
              ))}
            </div>
          </div>
        )}

        {/* Detailed Review */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h3 className="text-base font-semibold mb-4 flex items-center gap-2">
            <span className="text-indigo-400"><FaClipboardList /></span> Detailed Review — {filterSection === 'all' ? 'All Questions' : filterSection === 'incorrect' ? 'Incorrect' : filterSection === 'skipped' ? 'Skipped' : sections.find(s => s.id === filterSection)?.name || 'Filtered'}
          </h3>

          {/* Filter bar */}
          <div className="flex gap-2 mb-4 flex-wrap">
            <FBtn label="All" active={filterSection === 'all'} onClick={() => setFilterSection('all')} />
            <FBtn label="Incorrect" active={filterSection === 'incorrect'} onClick={() => setFilterSection('incorrect')} />
            <FBtn label="Skipped" active={filterSection === 'skipped'} onClick={() => setFilterSection('skipped')} />
            {sections.map(s => (
              <FBtn key={s.id} label={s.name} active={filterSection === s.id} onClick={() => setFilterSection(s.id)} />
            ))}
          </div>

          {/* Expandable question rows */}
          <div className="space-y-1.5">
            {filteredReview.map((qr, i) => {
              const isExp = expanded[qr.questionId];
              const color = qr.isCorrect ? 'text-green-400' : qr.userAnswer ? 'text-red-400' : 'text-gray-500';
              const bg = qr.isCorrect ? 'bg-green-500' : qr.userAnswer ? 'bg-red-500' : 'bg-gray-600';
              return (
                <div key={qr.questionId}>
                  <button onClick={() => toggle(qr.questionId)}
                    className={`w-full text-left px-4 py-3 rounded-lg flex items-center gap-3 transition ${
                      isExp ? 'bg-gray-800' : 'bg-gray-800/50 hover:bg-gray-800'
                    }`}>
                    <span className={`w-3 h-3 rounded ${bg} shrink-0`} />
                    <span className="text-gray-500 text-xs font-mono w-10 shrink-0">[Q{allReview.indexOf(qr) + 1}]</span>
                    <span className="text-gray-200 text-sm truncate flex-1">{qr.questionText}</span>
                    <span className="text-gray-600 text-sm shrink-0">{isExp ? <FaChevronUp /> : <FaChevronDown />}</span>
                  </button>

                  {isExp && (
                    <div className="bg-gray-800/60 rounded-b-lg px-5 py-4 -mt-1 border-t border-gray-700/50">
                      <div className="text-xs text-gray-500 mb-2">{qr.section} · {qr.topic} · {qr.difficulty?.toUpperCase()} · {qr.year && `RRB ${qr.year}`}</div>
                      <p className="text-sm text-white mb-3 leading-relaxed">{qr.questionText}</p>
                      <div className="space-y-1.5 mb-3">
                        {['A', 'B', 'C', 'D'].map(opt => {
                          const isCor = qr.correctAnswer === opt;
                          const isUsr = qr.userAnswer === opt;
                          const isWrong = isUsr && !qr.isCorrect;
                          let cls = 'border-gray-700 text-gray-400';
                          if (isCor) cls = 'border-green-600 bg-green-900/30 text-green-300';
                          else if (isWrong) cls = 'border-red-600 bg-red-900/30 text-red-300';
                          return (
                            <div key={opt} className={`px-3 py-2 rounded border text-xs flex items-center gap-2 ${cls}`}>
                              <span className="font-bold">{opt}.</span>
                              <span className="flex-1">{qr.options[opt]}</span>
                              {isCor && <span className="text-green-400 text-[10px] font-semibold">✓ Correct</span>}
                              {isWrong && <span className="text-red-400 text-[10px] font-semibold">✗ Your answer</span>}
                            </div>
                          );
                        })}
                      </div>
                      {qr.explanation && (
                        <div className="bg-gray-800/80 rounded p-2.5 text-xs text-gray-300 leading-relaxed">
                          <span className="text-gray-500 font-semibold">Explanation:</span> {qr.explanation}
                          {qr.reference && <span className="text-gray-600 ml-1">— {qr.reference}</span>}
                        </div>
                      )}
                      <div className="text-xs text-gray-500 mt-2">
                        Marks: <span className={qr.marksAwarded > 0 ? 'text-green-400' : qr.marksAwarded < 0 ? 'text-red-400' : 'text-gray-500'}>
                          {qr.marksAwarded > 0 ? '+' : ''}{qr.marksAwarded}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function Pill({ label, color }) {
  return <span className={`text-xs px-2.5 py-1 rounded-full border ${color}`}>{label}</span>;
}

function FBtn({ label, active, onClick }) {
  return (
    <button onClick={onClick}
      className={`px-3 py-1 rounded text-xs font-medium transition ${
        active ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:text-white'
      }`}>{label}</button>
  );
}
