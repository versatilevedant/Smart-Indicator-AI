/**
 * ============================================================
 *  JobQuiz.jsx — Job-Linked Quiz Mode
 *
 *  - Select a job role or type a custom title
 *  - Get a curated 20-30 question quiz from PYQ bank
 *  - 30-minute relaxed timer (no strict proctoring)
 *  - Subject-wise results + study recommendations
 * ============================================================
 */
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaBuilding, FaTrain, FaGear, FaPenToSquare, FaRoad, FaBox, FaWrench, FaBolt, FaHandshake, FaCoins, FaTrafficLight, FaSuitcase, FaLock, FaBriefcase, FaChartBar, FaChevronUp, FaChevronDown, FaClock, FaCircleInfo, FaBullseye, FaLightbulb, FaCircleCheck, FaCircleXmark } from 'react-icons/fa6';
import useExamStore from '../store/examStore';
import useDeliveryStore from '../store/deliveryStore';

const pageTransition = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
  transition: { duration: 0.3 },
};

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// ═══════════════════════════════════════════════
//  MAIN COMPONENT
// ═══════════════════════════════════════════════
export default function JobQuiz() {
  const deliveryToken = useDeliveryStore((s) => s.token);
  const setToken = useExamStore((s) => s.setToken);

  useEffect(() => {
    if (deliveryToken) setToken(deliveryToken);
  }, [deliveryToken, setToken]);

  const activeQuiz = useExamStore((s) => s.activeQuiz);
  const quizResult = useExamStore((s) => s.quizResult);

  if (quizResult) return <QuizResultScreen />;
  if (activeQuiz) return <QuizScreen />;
  return <QuizLobby />;
}

// ═══════════════════════════════════════════════
//  QUIZ LOBBY — pick job role
// ═══════════════════════════════════════════════
function QuizLobby() {
  const token = useExamStore((s) => s.token);
  const startJobQuiz = useExamStore((s) => s.startJobQuiz);
  const loading = useExamStore((s) => s.loading);
  const error = useExamStore((s) => s.error);
  const myQuizResults = useExamStore((s) => s.myQuizResults);
  const fetchMyQuizResults = useExamStore((s) => s.fetchMyQuizResults);

  const [customTitle, setCustomTitle] = useState('');
  const [showHistory, setShowHistory] = useState(false);

  // Predefined popular roles
  const popularRoles = [
    { title: 'Station Master', Icon: FaBuilding, examType: 'RRB NTPC' },
    { title: 'Loco Pilot', Icon: FaTrain, examType: 'ALP' },
    { title: 'Junior Engineer', Icon: FaGear, examType: 'JE' },
    { title: 'Clerk', Icon: FaPenToSquare, examType: 'CLERK' },
    { title: 'Trackman', Icon: FaRoad, examType: 'Group D' },
    { title: 'Goods Guard', Icon: FaBox, examType: 'RRB NTPC' },
    { title: 'Technician', Icon: FaWrench, examType: 'JE' },
    { title: 'Electrician', Icon: FaBolt, examType: 'ALP' },
    { title: 'Helper', Icon: FaHandshake, examType: 'Group D' },
    { title: 'Accountant', Icon: FaCoins, examType: 'CLERK' },
    { title: 'Traffic Assistant', Icon: FaTrafficLight, examType: 'RRB NTPC' },
    { title: 'Porter', Icon: FaSuitcase, examType: 'Group D' },
  ];

  useEffect(() => {
    if (token) fetchMyQuizResults();
  }, [token, fetchMyQuizResults]);

  if (!token) {
    return (
      <motion.div className="p-4 text-center" {...pageTransition}>
        <div className="bg-yellow-900/30 border border-yellow-600/40 rounded-xl p-6 mt-8">
          <p className="text-yellow-300 text-lg"><FaLock className="inline mr-1" /> Please authenticate first</p>
          <p className="text-yellow-400/70 text-sm mt-2">
            Go to the Delivery tab and sign in to use the Job Quiz system.
          </p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div className="p-4 max-w-2xl mx-auto" {...pageTransition}>
      <h1 className="text-2xl font-bold text-white mb-2 flex items-center gap-2"><FaBriefcase className="text-blue-400" /> Job-Linked Quiz</h1>
      <p className="text-gray-400 text-sm mb-6">
        Select a railway job role to get a personalized quiz based on actual PYQs relevant to that position.
      </p>

      {error && (
        <div className="bg-red-900/30 border border-red-600/40 rounded-lg p-3 mb-4 text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Custom job title */}
      <div className="mb-6">
        <label className="text-gray-300 text-sm font-medium block mb-2">Enter Job Title</label>
        <div className="flex gap-2">
          <input
            type="text"
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            placeholder="e.g., Senior Section Engineer"
            className="flex-1 bg-gray-800/60 border border-gray-700/50 text-white rounded-xl px-4 py-2.5 text-sm placeholder:text-gray-500 focus:border-blue-500 outline-none"
          />
          <button
            onClick={() => customTitle.trim() && startJobQuiz(customTitle.trim())}
            disabled={loading || !customTitle.trim()}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white text-sm px-5 py-2.5 rounded-xl font-medium"
          >
            {loading ? '...' : 'Start'}
          </button>
        </div>
      </div>

      {/* Popular roles grid */}
      <div className="mb-6">
        <h3 className="text-gray-300 text-sm font-medium mb-3">Popular Railway Roles</h3>
        <div className="grid grid-cols-2 gap-2">
          {popularRoles.map((role) => (
            <motion.button
              key={role.title}
              onClick={() => startJobQuiz(role.title)}
              disabled={loading}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="bg-gray-800/60 border border-gray-700/50 hover:border-blue-500/50 rounded-xl p-3 text-left transition-colors"
            >
              <div className="flex items-center gap-2 mb-1">
                <role.Icon className="text-lg text-blue-400" />
                <span className="text-white text-sm font-medium">{role.title}</span>
              </div>
              <p className="text-gray-500 text-xs">{role.examType}</p>
            </motion.button>
          ))}
        </div>
      </div>

      {/* How it works */}
      <div className="bg-blue-900/20 border border-blue-600/30 rounded-xl p-4 mb-6">
        <h4 className="text-blue-300 font-semibold text-sm mb-2"><FaCircleInfo className="inline mr-1" /> How it works</h4>
        <ul className="text-blue-400/80 text-xs space-y-1">
          <li>• Your job title is matched to the most relevant RRB exam pattern</li>
          <li>• 20-30 questions are pulled from real PYQs across relevant subjects</li>
          <li>• Timer: 25-35 minutes depending on question count</li>
          <li>• No strict proctoring — learn at your own pace</li>
          <li>• Get personalized recommendations based on results</li>
        </ul>
      </div>

      {/* Quiz history */}
      {myQuizResults.length > 0 && (
        <div>
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="text-blue-400 text-sm font-medium mb-3 flex items-center gap-1"
          >
            <FaChartBar className="inline mr-1" /> My Quiz Results ({myQuizResults.length})
            <span className="text-xs">{showHistory ? <FaChevronUp className="inline" /> : <FaChevronDown className="inline" />}</span>
          </button>
          {showHistory && (
            <div className="space-y-2">
              {myQuizResults.map((r, i) => (
                <div key={i} className="bg-gray-800/40 border border-gray-700/30 rounded-lg p-3">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-white text-sm font-medium">{r.job_title}</span>
                    <span className={`text-sm font-bold ${r.accuracy >= 60 ? 'text-green-400' : r.accuracy >= 40 ? 'text-yellow-400' : 'text-red-400'}`}>
                      {r.accuracy}%
                    </span>
                  </div>
                  <p className="text-gray-400 text-xs">
                    Score: {r.score}/{r.total} · {r.exam_type} · {new Date(r.created_at).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}

// ═══════════════════════════════════════════════
//  QUIZ SCREEN — active quiz with timer
// ═══════════════════════════════════════════════
function QuizScreen() {
  const activeQuiz = useExamStore((s) => s.activeQuiz);
  const quizAnswers = useExamStore((s) => s.quizAnswers);
  const quizTimeRemaining = useExamStore((s) => s.quizTimeRemaining);
  const quizCurrentIndex = useExamStore((s) => s.quizCurrentIndex);
  const setQuizAnswer = useExamStore((s) => s.setQuizAnswer);
  const clearQuizAnswer = useExamStore((s) => s.clearQuizAnswer);
  const setQuizCurrentIndex = useExamStore((s) => s.setQuizCurrentIndex);
  const tickQuizTimer = useExamStore((s) => s.tickQuizTimer);
  const submitJobQuiz = useExamStore((s) => s.submitJobQuiz);
  const loading = useExamStore((s) => s.loading);

  const [showConfirm, setShowConfirm] = useState(false);
  const timerRef = useRef(null);

  const questions = activeQuiz?.questions || [];
  const question = questions[quizCurrentIndex];

  // Timer
  useEffect(() => {
    timerRef.current = setInterval(tickQuizTimer, 1000);
    return () => clearInterval(timerRef.current);
  }, [tickQuizTimer]);

  // Auto-submit on expiry
  useEffect(() => {
    if (quizTimeRemaining === 0 && activeQuiz) {
      submitJobQuiz();
    }
  }, [quizTimeRemaining, activeQuiz, submitJobQuiz]);

  if (!question) return null;

  const answered = Object.keys(quizAnswers).length;
  const isUrgent = quizTimeRemaining < 120;

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      {/* Header */}
      <div className="bg-gray-900 border-b border-gray-800 px-4 py-3 flex items-center justify-between shrink-0">
        <div>
          <span className="text-white font-semibold text-sm"><FaBriefcase className="inline mr-1" />{activeQuiz.jobTitle}</span>
          <p className="text-gray-400 text-xs">
            Q {quizCurrentIndex + 1}/{questions.length} · {activeQuiz.matchedAs}
          </p>
        </div>
        <div className={`font-mono text-lg font-bold ${isUrgent ? 'text-red-400 animate-pulse' : 'text-blue-400'}`}>
          <FaClock className="inline mr-1" />{formatTime(quizTimeRemaining)}
        </div>
      </div>

      {/* Question */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="max-w-2xl mx-auto">
          <div className="flex gap-2 mb-2">
            <span className="text-xs bg-blue-900/40 text-blue-300 px-2 py-0.5 rounded">
              {question.subject}
            </span>
            <span className="text-xs bg-gray-700/40 text-gray-400 px-2 py-0.5 rounded">
              {question.examSource}
            </span>
          </div>

          <h2 className="text-white text-lg font-medium mb-6 leading-relaxed">
            {quizCurrentIndex + 1}. {question.question}
          </h2>

          <div className="space-y-3">
            {Object.entries(question.options).map(([key, value]) => {
              const isSelected = quizAnswers[question.id] === key;
              return (
                <motion.button
                  key={key}
                  onClick={() => setQuizAnswer(question.id, key)}
                  whileTap={{ scale: 0.98 }}
                  className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                    isSelected
                      ? 'border-blue-500 bg-blue-900/30 text-white'
                      : 'border-gray-700/50 bg-gray-800/40 text-gray-300 hover:border-gray-600'
                  }`}
                >
                  <span className={`font-bold mr-3 ${isSelected ? 'text-blue-400' : 'text-gray-500'}`}>
                    {key}.
                  </span>
                  {value}
                </motion.button>
              );
            })}
          </div>

          <button
            onClick={() => clearQuizAnswer(question.id)}
            className="mt-4 bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm py-2 px-4 rounded-lg"
          >
            Clear Answer
          </button>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="bg-gray-900 border-t border-gray-800 px-4 py-3 flex items-center justify-between shrink-0">
        <button
          onClick={() => setQuizCurrentIndex(Math.max(0, quizCurrentIndex - 1))}
          disabled={quizCurrentIndex === 0}
          className="bg-gray-800 hover:bg-gray-700 disabled:opacity-40 text-white text-sm px-4 py-2 rounded-lg"
        >
          ← Prev
        </button>

        <div className="flex gap-1.5 overflow-x-auto max-w-40">
          {questions.map((q, i) => (
            <button
              key={q.id}
              onClick={() => setQuizCurrentIndex(i)}
              className={`w-6 h-6 rounded text-xs font-medium shrink-0 ${
                quizAnswers[q.id]
                  ? 'bg-green-600 text-white'
                  : i === quizCurrentIndex
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-700 text-gray-400'
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>

        {quizCurrentIndex < questions.length - 1 ? (
          <button
            onClick={() => setQuizCurrentIndex(quizCurrentIndex + 1)}
            className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2 rounded-lg"
          >
            Next →
          </button>
        ) : (
          <button
            onClick={() => setShowConfirm(true)}
            disabled={loading}
            className="bg-green-600 hover:bg-green-700 text-white text-sm px-4 py-2 rounded-lg font-medium"
          >
            Submit ✓
          </button>
        )}
      </div>

      {/* Confirm modal */}
      <AnimatePresence>
        {showConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-gray-900 border border-gray-700 rounded-2xl p-6 max-w-sm w-full"
            >
              <h3 className="text-white font-bold text-lg mb-2">Submit Quiz?</h3>
              <p className="text-gray-400 text-sm mb-4">
                Answered: <strong className="text-green-400">{answered}</strong> / {questions.length}
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowConfirm(false)}
                  className="flex-1 bg-gray-800 text-gray-300 py-2 rounded-lg text-sm"
                >
                  Go Back
                </button>
                <button
                  onClick={() => { setShowConfirm(false); submitJobQuiz(); }}
                  className="flex-1 bg-green-600 text-white py-2 rounded-lg text-sm font-medium"
                >
                  Confirm Submit
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ═══════════════════════════════════════════════
//  QUIZ RESULT SCREEN
// ═══════════════════════════════════════════════
function QuizResultScreen() {
  const quizResult = useExamStore((s) => s.quizResult);
  const resetQuiz = useExamStore((s) => s.resetQuiz);

  if (!quizResult) return null;

  const { jobTitle, score, total, attempted, accuracy, subjectBreakdown, weakAreas, recommendedExam, recommendations } = quizResult;

  let grade = 'Excellent!';
  let gradeColor = 'text-green-400';
  if (accuracy < 30) { grade = 'Needs Improvement'; gradeColor = 'text-red-400'; }
  else if (accuracy < 50) { grade = 'Keep Practicing'; gradeColor = 'text-yellow-400'; }
  else if (accuracy < 70) { grade = 'Good Effort'; gradeColor = 'text-blue-400'; }

  return (
    <motion.div className="p-4 max-w-2xl mx-auto" {...pageTransition}>
      <div className="text-center mb-6">
        <h1 className={`text-3xl font-bold ${gradeColor} mb-1`}>{grade}</h1>
        <p className="text-gray-400 text-sm">Quiz Result for: <strong className="text-white">{jobTitle}</strong></p>
      </div>

      {/* Score card */}
      <div className="bg-gray-800/60 border border-gray-700/50 rounded-2xl p-6 mb-6">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-3xl font-bold text-white">{score}</p>
            <p className="text-gray-400 text-xs">Correct</p>
          </div>
          <div>
            <p className="text-3xl font-bold text-blue-400">{accuracy}%</p>
            <p className="text-gray-400 text-xs">Accuracy</p>
          </div>
          <div>
            <p className="text-3xl font-bold text-gray-300">{attempted}/{total}</p>
            <p className="text-gray-400 text-xs">Attempted</p>
          </div>
        </div>
      </div>

      {/* Subject breakdown */}
      {subjectBreakdown && (
        <div className="mb-6">
          <h3 className="text-white font-semibold mb-3"><FaChartBar className="inline mr-1" /> Subject Breakdown</h3>
          <div className="space-y-2">
            {Object.entries(subjectBreakdown).map(([subject, data]) => (
              <div key={subject} className="bg-gray-800/40 border border-gray-700/30 rounded-xl p-3">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-white text-sm font-medium">{subject}</span>
                  <span className={`text-sm font-bold ${
                    (data.accuracy || 0) >= 60 ? 'text-green-400' : (data.accuracy || 0) >= 40 ? 'text-yellow-400' : 'text-red-400'
                  }`}>
                    {data.accuracy || 0}%
                  </span>
                </div>
                <div className="flex gap-4 text-xs text-gray-400">
                  <span><FaCircleCheck className="inline mr-0.5 text-green-400" /> {data.correct}</span>
                  <span><FaCircleXmark className="inline mr-0.5 text-red-400" /> {data.wrong}</span>
                  <span>{data.skipped} skipped</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-1.5 mt-2">
                  <div
                    className={`h-1.5 rounded-full ${
                      (data.accuracy || 0) >= 60 ? 'bg-green-500' : (data.accuracy || 0) >= 40 ? 'bg-yellow-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${data.accuracy || 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommendations */}
      {recommendations && recommendations.length > 0 && (
        <div className="bg-blue-900/20 border border-blue-600/30 rounded-xl p-4 mb-4">
          <h4 className="text-blue-300 font-semibold text-sm mb-2"><FaLightbulb className="inline mr-1" /> Study Recommendations</h4>
          <ul className="text-blue-400/80 text-xs space-y-1.5">
            {recommendations.map((rec, i) => (
              <li key={i}>• {rec}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Recommended exam */}
      {recommendedExam && (
        <div className="bg-green-900/20 border border-green-600/30 rounded-xl p-4 mb-6">
          <p className="text-green-300 text-sm">
            <FaBullseye className="inline mr-1" /> Recommended full exam: <strong>{recommendedExam}</strong>
          </p>
          <p className="text-green-400/60 text-xs mt-1">
            Go to Railway Exam Mode to attempt the full-length exam
          </p>
        </div>
      )}

      <button
        onClick={resetQuiz}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-medium"
      >
        Back to Job Quiz
      </button>
    </motion.div>
  );
}
