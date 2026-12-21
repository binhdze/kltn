import { useEffect, useState, useCallback } from 'react';

/**
 * useTheme - Light mode only (dark mode disabled)
 *
 * Returns: { theme, setTheme, toggleTheme }
 *   - theme: always 'light'
 */
export default function useTheme() {
  const [theme, setThemeState] = useState('light');

  // Force light theme on mount
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', 'light');
    root.style.colorScheme = 'light';
    window.localStorage.setItem('vintravel:theme', 'light');
  }, []);

  const setTheme = useCallback(() => {
    setThemeState('light');
  }, []);

  const toggleTheme = useCallback(() => {
    // No-op: dark mode is disabled
  }, []);

  return { theme: 'light', setTheme, toggleTheme };
}
