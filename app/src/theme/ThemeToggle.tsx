
import React from 'react';
import { motion } from 'framer-motion';
import { useTheme } from './ThemeContext';

export function ThemeToggle() {
  const { dark, toggle } = useTheme();

  return (
    <motion.button
      onClick={toggle}
      className="p-3 rounded-full bg-primary shadow-md z-50"
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      style={{ boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}
    >
      {dark ? '☀️' : '🌙'}
    </motion.button>
  );
}
