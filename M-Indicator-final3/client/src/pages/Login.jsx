import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  HiOutlineUser,
  HiOutlineLockClosed,
  HiOutlineEnvelope,
  HiOutlineEye,
  HiOutlineEyeSlash,
  HiOutlinePhone,
  HiOutlineCheck,
} from 'react-icons/hi2';
import { FaTrainSubway } from 'react-icons/fa6';
import useAuthStore from '../store/authStore';
import Toast from '../components/Toast';

const pageFade = {
  hidden: { opacity: 0, scale: 0.96 },
  show: { opacity: 1, scale: 1, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
};

const USERS_KEY = 'smart-indicator-users';

function getStoredUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
  } catch { return []; }
}
function storeUser(user) {
  const users = getStoredUsers();
  users.push(user);
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}
function findUser(email) {
  return getStoredUsers().find(u => u.email.toLowerCase() === email.toLowerCase());
}

export default function Login() {
  const navigate = useNavigate();
  const { login, isLoggedIn, user, logout } = useAuthStore();

  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [showPassword, setShowPassword] = useState(false);
  const [toast, setToast] = useState({ visible: false, message: '', type: 'info' });

  // Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});

  const showToast = (message, type = 'error') => {
    setToast({ visible: true, message, type });
    setTimeout(() => setToast(p => ({ ...p, visible: false })), 4000);
  };

  const validate = () => {
    const errs = {};
    if (mode === 'signup' && !name.trim()) errs.name = 'Name is required';
    if (!email.trim()) errs.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(email)) errs.email = 'Invalid email format';
    if (!password) errs.password = 'Password is required';
    else if (password.length < 6) errs.password = 'Min 6 characters';
    if (mode === 'signup' && password !== confirmPassword) errs.confirmPassword = 'Passwords do not match';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleLogin = () => {
    if (!validate()) return;
    const stored = findUser(email);
    if (!stored) { showToast('No account found. Please sign up first.'); return; }
    if (stored.password !== password) { showToast('Incorrect password.'); return; }

    login({ name: stored.name, email: stored.email, phone: stored.phone || '' });
    showToast(`Welcome back, ${stored.name}!`, 'success');
    setTimeout(() => navigate('/'), 1000);
  };

  const handleSignup = () => {
    if (!validate()) return;
    if (findUser(email)) { showToast('An account with this email already exists.'); return; }

    storeUser({ name: name.trim(), email: email.trim().toLowerCase(), phone: phone.trim(), password });
    login({ name: name.trim(), email: email.trim().toLowerCase(), phone: phone.trim() });
    showToast(`Account created! Welcome, ${name}!`, 'success');
    setTimeout(() => navigate('/'), 1000);
  };

  const handleLogout = () => {
    logout();
    showToast('Logged out successfully', 'info');
  };

  // If already logged in — show profile
  if (isLoggedIn && user) {
    return (
      <motion.section variants={pageFade} initial="hidden" animate="show" className="pb-12 flex items-center justify-center min-h-[60vh]">
        <div className="w-full max-w-md rounded-2xl glass-light dark:glass shadow-premium p-8 text-center space-y-6">
          {/* Avatar */}
          <div className="mx-auto w-20 h-20 rounded-full bg-gradient-to-br from-gradient-start to-gradient-end flex items-center justify-center text-3xl font-black text-white shadow-glow-red">
            {user.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>

          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{user.name}</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">{user.email}</p>
            {user.phone && <p className="text-xs text-gray-400">{user.phone}</p>}
          </div>

          <div className="rounded-xl bg-green-50 p-3 dark:bg-green-500/10">
            <p className="text-sm font-semibold text-green-700 dark:text-green-400"><HiOutlineCheck className="inline mr-1" />You are logged in</p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => navigate('/')}
              className="flex-1 rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow hover:bg-indigo-700 transition"
            >
              Go to Home
            </button>
            <button
              onClick={handleLogout}
              className="flex-1 rounded-xl border border-red-200 py-3 text-sm font-bold text-red-600 hover:bg-red-50 dark:border-red-500/20 dark:text-red-400 dark:hover:bg-red-500/10 transition"
            >
              Logout
            </button>
          </div>
        </div>
        <Toast message={toast.message} type={toast.type} visible={toast.visible} onClose={() => setToast(p => ({ ...p, visible: false }))} />
      </motion.section>
    );
  }

  return (
    <motion.section variants={pageFade} initial="hidden" animate="show" className="pb-12 flex items-center justify-center min-h-[60vh]">
      <div className="w-full max-w-md rounded-2xl glass-light dark:glass shadow-premium overflow-hidden">
        {/* Header with gradient */}
        <div className="bg-gradient-to-r from-gradient-start to-gradient-end px-8 py-6 text-center text-white">
          <FaTrainSubway className="text-4xl mx-auto mb-2 drop-shadow-lg" />
          <h1 className="text-2xl font-bold">Smart Indicator</h1>
          <p className="text-xs opacity-80 mt-1">Your Mumbai commute companion</p>
        </div>

        {/* Tab switcher */}
        <div className="flex border-b border-gray-200 dark:border-white/10">
          <button
            onClick={() => { setMode('login'); setErrors({}); }}
            className={`flex-1 py-3 text-sm font-bold transition-all ${
              mode === 'login'
                ? 'text-indigo-600 border-b-2 border-indigo-600 dark:text-indigo-400 dark:border-indigo-400'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'
            }`}
          >
            Login
          </button>
          <button
            onClick={() => { setMode('signup'); setErrors({}); }}
            className={`flex-1 py-3 text-sm font-bold transition-all ${
              mode === 'signup'
                ? 'text-indigo-600 border-b-2 border-indigo-600 dark:text-indigo-400 dark:border-indigo-400'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'
            }`}
          >
            Sign Up
          </button>
        </div>

        {/* Form */}
        <div className="p-6 space-y-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={{ opacity: 0, x: mode === 'login' ? -20 : 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: mode === 'login' ? 20 : -20 }}
              transition={{ duration: 0.25 }}
              className="space-y-4"
            >
              {/* Name (signup only) */}
              {mode === 'signup' && (
                <div>
                  <label className="text-[10px] uppercase font-bold text-gray-400 mb-0.5 block">Full Name</label>
                  <div className="relative">
                    <HiOutlineUser className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input value={name} onChange={e => setName(e.target.value)} placeholder="John Doe"
                      className={`w-full rounded-xl bg-gray-100 dark:bg-navy-700 border ${errors.name ? 'border-red-400' : 'border-gray-200 dark:border-white/10'} pl-10 pr-3 py-2.5 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/50`} />
                  </div>
                  {errors.name && <p className="text-[11px] text-red-500 mt-0.5">{errors.name}</p>}
                </div>
              )}

              {/* Email */}
              <div>
                <label className="text-[10px] uppercase font-bold text-gray-400 mb-0.5 block">Email</label>
                <div className="relative">
                  <HiOutlineEnvelope className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"
                    className={`w-full rounded-xl bg-gray-100 dark:bg-navy-700 border ${errors.email ? 'border-red-400' : 'border-gray-200 dark:border-white/10'} pl-10 pr-3 py-2.5 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/50`} />
                </div>
                {errors.email && <p className="text-[11px] text-red-500 mt-0.5">{errors.email}</p>}
              </div>

              {/* Phone (signup only) */}
              {mode === 'signup' && (
                <div>
                  <label className="text-[10px] uppercase font-bold text-gray-400 mb-0.5 block">Phone (optional)</label>
                  <div className="relative">
                    <HiOutlinePhone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91 98765 43210"
                      className="w-full rounded-xl bg-gray-100 dark:bg-navy-700 border border-gray-200 dark:border-white/10 pl-10 pr-3 py-2.5 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/50" />
                  </div>
                </div>
              )}

              {/* Password */}
              <div>
                <label className="text-[10px] uppercase font-bold text-gray-400 mb-0.5 block">Password</label>
                <div className="relative">
                  <HiOutlineLockClosed className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className={`w-full rounded-xl bg-gray-100 dark:bg-navy-700 border ${errors.password ? 'border-red-400' : 'border-gray-200 dark:border-white/10'} pl-10 pr-10 py-2.5 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/50`}
                  />
                  <button onClick={() => setShowPassword(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    {showPassword ? <HiOutlineEyeSlash /> : <HiOutlineEye />}
                  </button>
                </div>
                {errors.password && <p className="text-[11px] text-red-500 mt-0.5">{errors.password}</p>}
              </div>

              {/* Confirm password (signup only) */}
              {mode === 'signup' && (
                <div>
                  <label className="text-[10px] uppercase font-bold text-gray-400 mb-0.5 block">Confirm Password</label>
                  <div className="relative">
                    <HiOutlineLockClosed className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type={showPassword ? 'text' : 'password'} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className={`w-full rounded-xl bg-gray-100 dark:bg-navy-700 border ${errors.confirmPassword ? 'border-red-400' : 'border-gray-200 dark:border-white/10'} pl-10 pr-3 py-2.5 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/50`}
                    />
                  </div>
                  {errors.confirmPassword && <p className="text-[11px] text-red-500 mt-0.5">{errors.confirmPassword}</p>}
                </div>
              )}

              {/* Submit button */}
              <button
                onClick={mode === 'login' ? handleLogin : handleSignup}
                className="w-full rounded-xl bg-gradient-to-r from-gradient-start to-gradient-end py-3 text-sm font-bold text-white shadow-glow-red hover:shadow-glow-pink transition-all active:scale-[0.98]"
              >
                {mode === 'login' ? 'Login' : 'Create Account'}
              </button>

              {/* Footer text */}
              <p className="text-center text-[11px] text-gray-400">
                {mode === 'login' ? (
                  <>Don't have an account? <button onClick={() => setMode('signup')} className="text-indigo-500 font-semibold hover:underline">Sign up</button></>
                ) : (
                  <>Already have an account? <button onClick={() => setMode('login')} className="text-indigo-500 font-semibold hover:underline">Login</button></>
                )}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <Toast message={toast.message} type={toast.type} visible={toast.visible} onClose={() => setToast(p => ({ ...p, visible: false }))} />
    </motion.section>
  );
}
