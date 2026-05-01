/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: '#ff3b30',
        'dark-bg': '#0b0f1a',
        'dark-surface': '#111827',
        'dark-card': 'rgba(255,255,255,0.04)',
        'light-bg': '#faf8f6',
        'light-surface': '#ffffff',
        'gradient-start': '#ff512f',
        'gradient-end': '#dd2476',
        'neon-red': '#ff3b30',
        'neon-pink': '#e91e8c',
        'neon-purple': '#9b59b6',
        navy: {
          900: '#0b0f1a',
          800: '#0f1629',
          700: '#131d38',
          600: '#182648',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'premium': '0 8px 32px rgba(0,0,0,0.2)',
        'premium-lg': '0 20px 60px rgba(0,0,0,0.25)',
        'glow-red': '0 0 30px rgba(255,59,48,0.35)',
        'glow-pink': '0 0 30px rgba(233,30,140,0.3)',
        'glow-sm': '0 0 12px rgba(255,59,48,0.2)',
        'inner-glow': 'inset 0 1px 1px rgba(255,255,255,0.06)',
        'card-dark': '0 4px 24px rgba(0,0,0,0.5), inset 0 1px 1px rgba(255,255,255,0.05)',
        'card-light': '0 4px 24px rgba(0,0,0,0.06), inset 0 1px 1px rgba(255,255,255,0.8)',
      },
      backgroundImage: {
        'gradient-primary': 'linear-gradient(135deg, #ff512f 0%, #dd2476 100%)',
        'gradient-radial-red': 'radial-gradient(circle at 50% 40%, rgba(255,59,48,0.15) 0%, rgba(221,36,118,0.08) 40%, transparent 70%)',
        'gradient-radial-light': 'radial-gradient(circle at 50% 40%, rgba(255,59,48,0.06) 0%, rgba(221,36,118,0.03) 40%, transparent 70%)',
        'grid-pattern': `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 0h60v60H0z' fill='none'/%3E%3Cpath d='M0 0h60M0 60h60M0 0v60M60 0v60' stroke='rgba(255,255,255,0.03)' stroke-width='0.5'/%3E%3C/svg%3E")`,
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 6s ease-in-out infinite',
        'float-slow': 'float-slow 10s ease-in-out infinite',
        'shimmer': 'shimmer 2.5s linear infinite',
        'counter': 'counter-up 1.5s ease-out forwards',
        'grid-move': 'grid-move 20s linear infinite',
        'glow-pulse': 'glow-pulse 3s ease-in-out infinite',
        'streak': 'streak 4s ease-in-out infinite',
        'blink': 'blink 1.5s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-16px)' },
        },
        'float-slow': {
          '0%, 100%': { transform: 'translate(0, 0) scale(1)' },
          '33%': { transform: 'translate(30px, -20px) scale(1.05)' },
          '66%': { transform: 'translate(-20px, 15px) scale(0.97)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'grid-move': {
          '0%': { transform: 'translate(0, 0)' },
          '100%': { transform: 'translate(60px, 60px)' },
        },
        'glow-pulse': {
          '0%, 100%': { opacity: 0.4, transform: 'scale(1)' },
          '50%': { opacity: 0.8, transform: 'scale(1.15)' },
        },
        streak: {
          '0%': { left: '-30%', opacity: 0 },
          '50%': { opacity: 0.6 },
          '100%': { left: '130%', opacity: 0 },
        },
        blink: {
          '0%, 100%': { opacity: 1 },
          '50%': { opacity: 0.3 },
        },
      },
    },
  },
  plugins: [],
};
