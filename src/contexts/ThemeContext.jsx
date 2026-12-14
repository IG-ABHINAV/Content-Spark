import { createContext, useContext, useMemo, useState } from 'react';

const ThemeContext = createContext();

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

// The class names stay constant; the studio wrapper supplies the palette.
const studioColors = {
  backgroundSolid: 'bg-cs-bg',
  backgroundSecondary: 'bg-cs-subtle',

  card: 'bg-cs-card shadow-cs-panel',
  cardHover: 'hover:shadow-cs-lift',
  cardSecondary: 'bg-cs-subtle',
  surface: 'bg-cs-card',
  overlay: 'bg-[#150f0b]/55',
  border: 'border-cs-line',
  borderLight: 'border-cs-line/65',
  borderHover: 'border-cs-field',

  // Legacy aliases used by older studio panels.
  cardBg: 'bg-cs-card',
  cardBorder: 'border-cs-line',

  text: {
    primary: 'text-cs-ink',
    secondary: 'text-cs-secondary',
    muted: 'text-cs-muted',
    accent: 'text-cs-accent',
    success: 'text-cs-success',
    warning: 'text-cs-warning',
    error: 'text-cs-error',
  },

  button: {
    primary: 'bg-cs-ember text-white shadow-cs-key',
    primaryHover: 'hover:bg-[#8b3017]',
    secondary: 'bg-cs-subtle text-cs-ink border border-cs-line',
    secondaryHover: 'hover:bg-cs-hover hover:border-cs-field',
    hover: 'hover:shadow-cs-panel',
    ghost: 'text-cs-secondary hover:bg-cs-hover hover:text-cs-ink',
    danger: 'bg-[#ab312c] text-white hover:bg-[#8c201d]',
  },

  input: {
    background: 'bg-cs-card',
    border: 'border-cs-field',
    borderFocus: 'focus:border-cs-accent focus:ring-2 focus:ring-cs-accent/25',
    text: 'text-cs-ink placeholder:text-cs-muted',
    hover: 'hover:border-cs-muted',
  },

  nav: {
    background: 'bg-cs-card',
    border: 'border-cs-line',
    item: 'text-cs-secondary hover:text-cs-ink hover:bg-cs-subtle',
    itemActive: 'text-cs-accent bg-cs-accent/10 border-cs-accent/30',
  },

  status: {
    success: 'bg-cs-success/10 text-cs-success border-cs-success/30',
    warning: 'bg-cs-warning/10 text-cs-warning border-cs-warning/30',
    error: 'bg-cs-error/10 text-cs-error border-cs-error/30',
    info: 'bg-cs-accent/10 text-cs-accent border-cs-accent/30',
  },
};

function readDarkMode() {
  try {
    return window.localStorage.getItem('theme') === 'dark';
  } catch {
    return false;
  }
}

export const ThemeProvider = ({ children }) => {
  const [isDarkMode, setIsDarkMode] = useState(readDarkMode);

  const theme = useMemo(() => ({
    isDarkMode,
    toggleTheme() {
      setIsDarkMode(!isDarkMode);
      try {
        window.localStorage.setItem('theme', isDarkMode ? 'light' : 'dark');
      } catch {
        // Keep the toggle usable even when the browser blocks storage.
      }
    },
    colors: {
      ...studioColors,
      background: isDarkMode ? 'cs-studio cs-studio-dark' : 'cs-studio cs-studio-light',
    },
  }), [isDarkMode]);

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
};
