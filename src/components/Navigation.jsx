import { useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Calendar,
  Download,
  FileText,
  History,
  Home,
  Lightbulb,
  Menu,
  PenLine,
  X,
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import ThemeToggle from './ThemeToggle';
import './Navigation.css';

const pages = [
  { path: '/generator', label: 'Generator', icon: PenLine },
  { path: '/history', label: 'History', icon: History },
  { path: '/calendar', label: 'Calendar', icon: Calendar },
  { path: '/templates', label: 'Templates', icon: FileText },
  { path: '/suggestions', label: 'Suggestions', icon: Lightbulb },
  { path: '/insights', label: 'Insights', icon: BarChart3 },
  { path: '/export', label: 'Export', icon: Download },
  { path: '/', label: 'Home', icon: Home },
];

export default function Navigation() {
  const { isDarkMode } = useTheme();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const group = useRef(null);
  const trigger = useRef(null);
  const current = pages.find(({ path }) => path === location.pathname)?.label;

  useEffect(() => {
    setOpen(false);
  }, [location.key]);

  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia('(min-width: 64rem)');
    const close = () => setOpen(false);
    const closeOutside = (event) => {
      if (!group.current?.contains(event.target)) close();
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        close();
        trigger.current?.focus();
      }
    };

    desktop.addEventListener('change', close);
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      desktop.removeEventListener('change', close);
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <nav className="studio-nav" aria-label="Studio" data-mode={isDarkMode ? 'dark' : 'light'}>
      <div className="studio-nav__bar">
        <Link className="studio-nav__brand" to="/" aria-label="Content Spark home">
          <svg viewBox="0 0 40 40" width="36" height="36" fill="currentColor" aria-hidden="true">
            {Array.from({ length: 8 }, (_, i) => (
              <path key={i} transform={`rotate(${i * 45 + 12} 20 20)`} d="M17.7 1h6l-1.9 15.2L20 21l-2.2-4.8Z" />
            ))}
          </svg>
          Content Spark
        </Link>

        <div className="studio-nav__group" ref={group}>
          <button
            type="button"
            ref={trigger}
            className="studio-nav__trigger"
            aria-controls={menuId}
            aria-expanded={open}
            aria-label={`${open ? 'Close' : 'Open'} menu${current ? `, current page: ${current}` : ''}`}
            onClick={() => setOpen((value) => !value)}
          >
            <span>{current || 'Menu'}</span>
            {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>

          <ul id={menuId} className="studio-nav__pages" data-open={open}>
            {pages.map((page) => (
              <li key={page.path}>
                <NavLink
                  to={page.path}
                  end
                  className={page.path === '/' ? 'studio-nav__home' : 'studio-nav__link'}
                  aria-label={page.label}
                  title={page.path === '/' ? page.label : undefined}
                  onClick={() => {
                    if (open) {
                      setOpen(false);
                      trigger.current?.focus();
                    }
                  }}
                >
                  <page.icon size={17} aria-hidden="true" />
                  <span>{page.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </div>

        <div className="studio-nav__theme">
          <ThemeToggle />
        </div>
      </div>
    </nav>
  );
}
