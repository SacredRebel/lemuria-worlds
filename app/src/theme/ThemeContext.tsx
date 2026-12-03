
import React, { createContext, useState, useEffect, useContext } from 'react';

interface ThemeContextType {
  dark: boolean;
  toggle: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Get saved theme state from localStorage or use system preference as default
  const [dark, setDark] = useState(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) {
      return savedTheme === 'dark';
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  
  // Apply theme when it changes
  useEffect(() => {
    const body = document.body;
    const html = document.documentElement;
    
    if (dark) {
      html.classList.add('dark');
      body.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      html.classList.remove('dark');
      body.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
    
    // Force a repaint to ensure background changes
    body.style.display = 'none';
    void body.offsetHeight; // Trigger reflow
    body.style.display = '';
  }, [dark]);
  
  return (
    <ThemeContext.Provider value={{ 
      dark, 
      toggle: () => setDark(prevDark => !prevDark) 
    }}>
      {children}
    </ThemeContext.Provider>
  );
}
