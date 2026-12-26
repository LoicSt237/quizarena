import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, Gamepad2, Home, Settings, Trophy, User } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PlayerAvatar } from './PlayerAvatar';
import { OfflineIndicator, PWAInstallButton } from './PWAInstallButton';

interface AppLayoutProps {
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useApp();

  const isSplash = location.pathname === '/';
  const isActiveGame = location.pathname.startsWith('/game/');

  if (isSplash) {
    return (
      <div className="min-h-screen bg-[#0d1930] text-slate-50">
        {children}
        <OfflineIndicator />
      </div>
    );
  }

  const navLinks = [
    { to: '/home', label: 'Accueil', icon: Home },
    { to: '/play', label: 'Jouer', icon: Gamepad2 },
    { to: '/categories', label: 'Catégories', icon: BookOpen },
    { to: '/leaderboard', label: 'Classements', icon: Trophy },
    { to: '/settings', label: 'Paramètres', icon: Settings },
  ];

  const isActive = (path: string) =>
    location.pathname === path ||
    (path === '/play' &&
      (location.pathname.startsWith('/create') || location.pathname.startsWith('/lobby')));

  return (
    <div className="min-h-screen flex flex-col bg-[#0d1930] text-slate-50 stadium-glow">
      {!isActiveGame && (
        <header className="sticky top-0 z-40 border-b border-sky-300/15 bg-[#0f1e3a]/95 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-8">
            <Link
              to="/home"
              className="font-display text-lg sm:text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 flex items-center gap-2.5"
            >
              <svg viewBox="0 0 32 32" className="w-7 h-7 shrink-0" aria-hidden="true">
                <path
                  d="M16 2 L28 7 V16 C28 23.5 22.8 29 16 31 C9.2 29 4 23.5 4 16 V7 Z"
                  fill="#152544"
                  stroke="#10B981"
                  strokeWidth="2.5"
                />
                <circle cx="16" cy="16" r="6" fill="#F8FAFC" />
                <polygon points="16,12.5 19,14.7 17.8,18.3 14.2,18.3 13,14.7" fill="#152544" />
              </svg>
              <span>QuizArena Football</span>
            </Link>

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
              {navLinks.map((item) => {
                const active = isActive(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                      active
                        ? 'text-emerald-400 border-emerald-400'
                        : 'text-slate-200 border-transparent hover:text-white hover:border-sky-400/50'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-3 shrink-0">
              <div className="hidden lg:block">
                <PWAInstallButton compact />
              </div>
              <button
                type="button"
                onClick={() => navigate('/profile')}
                className="inline-flex items-center gap-2.5 rounded-lg bg-[#17294d] border border-sky-300/20 hover:border-emerald-400/60 px-2.5 py-1.5 min-h-[40px] transition-colors whitespace-nowrap shrink-0"
              >
                <PlayerAvatar
                  avatarId={user.avatarId}
                  jerseyNumber={user.jerseyNumber}
                  photoUrl={user.customPhotoUrl}
                  size="sm"
                  className="w-7 h-7 text-[11px] rounded-md"
                />
                <span className="text-xs sm:text-sm font-semibold text-white max-w-[110px] truncate">
                  {user.username}
                </span>
              </button>
            </div>
          </div>
        </header>
      )}

      <main className={`flex-1 ${!isActiveGame ? 'pb-20 md:pb-8' : ''}`}>{children}</main>

      {!isActiveGame && (
        <nav
          aria-label="Navigation mobile"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-sky-300/15 bg-[#0f1e3a]/95 backdrop-blur-md pb-safe"
        >
          <div className="grid grid-cols-5 h-16 items-center">
            {[
              { to: '/home', label: 'Accueil', icon: Home },
              { to: '/play', label: 'Jouer', icon: Gamepad2 },
              { to: '/leaderboard', label: 'Top 5', icon: Trophy },
              { to: '/profile', label: 'Profil', icon: User },
              { to: '/settings', label: 'Paramètres', icon: Settings },
            ].map((tab) => {
              const Icon = tab.icon;
              const active =
                tab.to === '/profile'
                  ? location.pathname === '/profile' || location.pathname === '/auth'
                  : isActive(tab.to);
              return (
                <Link
                  key={tab.to}
                  to={tab.to}
                  className={`flex flex-col items-center justify-center min-h-[48px] transition-colors ${
                    active ? 'text-emerald-400' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px] font-medium mt-1 whitespace-nowrap">
                    {tab.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}

      <OfflineIndicator />
    </div>
  );
};
