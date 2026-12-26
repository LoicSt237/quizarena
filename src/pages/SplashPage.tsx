import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { PlayerCardFC, buildUserFCCard } from '../components/ui/PlayerCardFC';
import { useApp } from '../context/AppContext';
import { playWhistleSound } from '../utils/soundEffects';

export const SplashPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, preferences } = useApp();
  const [progress, setProgress] = useState(0);

  const joinCode = searchParams.get('join');
  const userCard = buildUserFCCard(user);

  useEffect(() => {
    const target = joinCode ? `/lobby/${joinCode.toUpperCase()}` : '/home';
    const interval = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          window.clearInterval(interval);
          return 100;
        }
        return prev + 5;
      });
    }, 90);

    const timer = window.setTimeout(() => {
      navigate(target, { replace: true });
    }, 2100);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timer);
    };
  }, [navigate, joinCode]);

  const handleEnter = () => {
    playWhistleSound(preferences.soundEnabled);
    if (joinCode) {
      navigate(`/lobby/${joinCode.toUpperCase()}`, { replace: true });
    } else {
      navigate('/home', { replace: true });
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden bg-[#0d1930] px-6 py-10">
      <img
        src="/src/assets/images/splash_crest_arena_1797576297809.jpg"
        alt="Stade QuizArena Football illuminé"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-55"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0d1930]/80 via-[#0d1930]/65 to-[#0d1930]/95" />

      <motion.div
        initial={preferences.reducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="relative z-10 w-full max-w-md flex flex-col items-center text-center"
      >
        <div className="mb-5">
          <PlayerCardFC card={userCard} avatarId={user.avatarId} size="md" />
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300 tracking-wide mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Arène Esport Football · Sans publicité</span>
        </div>

        <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white">
          QuizArena <span className="text-emerald-400">Football</span>
        </h1>

        <p className="mt-3 text-sm sm:text-base text-slate-200 max-w-sm">
          Collectionnez les cartes de légendes, testez votre culture foot et affrontez vos amis jusqu’à 20 joueurs.
        </p>

        <div className="w-full max-w-xs mt-7">
          <div className="h-2 w-full rounded-full bg-slate-800/90 overflow-hidden border border-white/10">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 via-sky-400 to-amber-400 transition-all duration-100"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-300 font-mono-nums">
            <span>Entrée sur la pelouse</span>
            <span>{progress}%</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleEnter}
          className="mt-7 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold px-6 py-3 min-h-[48px] transition-colors shadow-lg shadow-emerald-500/25"
        >
          <span>Entrer dans le stade</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </motion.div>
    </div>
  );
};
