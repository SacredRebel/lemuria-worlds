
import React, { useContext, useState } from 'react';
import { motion } from 'framer-motion';
import { ThemeToggle } from './ThemeToggle';
import { Menu, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useIdentity } from '../plugs/identity';
import MenuDrawer from './MenuDrawer';
import { InPanel } from './in-panel';

interface UniversalHeaderProps {
  showOnHomePage?: boolean;
}

export function UniversalHeader({ showOnHomePage = false }: UniversalHeaderProps) {
  const { profile } = useIdentity();
  const [menuOpen, setMenuOpen] = useState(false);
  const inPanel = useContext(InPanel);

  // Don't show on home page unless explicitly requested
  if (inPanel || !showOnHomePage && window.location.pathname === '/') {
    return null;
  }

  const handleMenuClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setMenuOpen(true);
  };

  return (
    <>
      <div className="lemuria-topbar fixed top-4 left-4 right-4 sm:top-6 sm:left-6 sm:right-6 flex justify-between items-center z-50 pointer-events-none">
        <motion.button
          className="p-3 rounded-full bg-primary text-primary-foreground shadow-md pointer-events-auto"
          aria-label="Open menu"
          onClick={handleMenuClick}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          <Menu className="h-5 w-5" aria-hidden/>
        </motion.button>
        <Link to="/" aria-label="Playground home" className="pointer-events-auto rounded-full border bg-background/90 px-3 py-2 text-sm font-semibold tracking-wide shadow-sm focus-visible:ring-2 focus-visible:ring-ring">Playground</Link><div className="pointer-events-auto flex items-center gap-2">
          <Link to="/account" aria-label="My account" className="rounded-full border bg-background p-2">{profile?.avatar_url ? <img referrerPolicy="no-referrer" src={profile.avatar_url} alt="" className="h-6 w-6 rounded-full" /> : <UserRound className="h-6 w-6" aria-hidden/>}</Link>
          <ThemeToggle />
        </div>
      </div>
      
      <MenuDrawer isOpen={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}
