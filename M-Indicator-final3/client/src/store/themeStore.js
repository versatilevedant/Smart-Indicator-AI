import { create } from 'zustand';

const getInitialTheme = () => {
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem('smart-indicator-theme');
    if (stored) return stored;
  }
  return 'light';
};

const useThemeStore = create((set) => ({
  theme: getInitialTheme(),

  toggleTheme: () =>
    set((state) => {
      const next = state.theme === 'light' ? 'dark' : 'light';
      console.log('🎨 Theme toggling from', state.theme, 'to', next);
      localStorage.setItem('smart-indicator-theme', next);

      // Apply the class to <html> for Tailwind dark mode
      if (next === 'dark') {
        document.documentElement.classList.add('dark');
        document.documentElement.setAttribute('data-theme', 'dark');
        console.log('✅ Dark class added to HTML');
      } else {
        document.documentElement.classList.remove('dark');
        document.documentElement.setAttribute('data-theme', 'light');
        console.log('✅ Dark class removed from HTML');
      }

      console.log('HTML classes:', document.documentElement.className);
      return { theme: next };
    }),

  // Call once on app mount to sync DOM with stored theme
  hydrate: () => {
    const theme = getInitialTheme();
    console.log('💧 Hydrating theme:', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
      console.log('✅ Initial dark mode applied');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.setAttribute('data-theme', 'light');
      console.log('✅ Initial light mode applied');
    }
    console.log('HTML classes after hydrate:', document.documentElement.className);
  },
}));

export default useThemeStore;
