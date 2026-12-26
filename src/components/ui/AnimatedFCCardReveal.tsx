import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { RotateCw } from 'lucide-react';
import { FootballPlayerCardData } from '../../data/playerCards';
import { ClubCrest } from './ClubCrest';
import { PlayerCardFC } from './PlayerCardFC';

interface AnimatedFCCardRevealProps {
  card: FootballPlayerCardData;
  reducedMotion?: boolean;
}

const RARITY_LABELS: Record<FootballPlayerCardData['rarity'], string> = {
  gold: 'Or Standard',
  hero: 'Héros',
  toty: 'Équipe de l’année',
  icon: 'Icône Légende',
  future: 'Étoile Montante',
};

const STAT_META: Array<{ key: keyof FootballPlayerCardData['stats']; label: string }> = [
  { key: 'vit', label: 'VIT' },
  { key: 'tir', label: 'TIR' },
  { key: 'pas', label: 'PAS' },
  { key: 'dri', label: 'DRI' },
  { key: 'def', label: 'DÉF' },
  { key: 'phy', label: 'PHY' },
];

export const AnimatedFCCardReveal: React.FC<AnimatedFCCardRevealProps> = ({
  card,
  reducedMotion = false,
}) => {
  const [spinBurst, setSpinBurst] = useState(0);

  const displayOvr = card.renderz?.renderzOvr ?? card.ovr;
  const displayPos = card.renderz?.renderzPos ?? card.position;

  return (
    <div className="rounded-2xl bg-[#0d1930]/90 border border-amber-300/30 p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-5 shadow-[0_0_40px_rgba(251,191,36,0.12)]">
      {/* 3D Spinning Card Stage */}
      <div className="flex flex-col items-center gap-2 shrink-0" style={{ perspective: '1100px' }}>
        <motion.div
          key={`${card.name}-${spinBurst}`}
          initial={
            reducedMotion
              ? { opacity: 1 }
              : { opacity: 0, scale: 0.48, rotateY: -540 }
          }
          animate={
            reducedMotion
              ? { opacity: 1 }
              : {
                  opacity: 1,
                  scale: 1,
                  rotateY: [0, 360, 348, 372, 360],
                }
          }
          transition={{
            duration: reducedMotion ? 0.01 : 2.1,
            ease: [0.16, 1, 0.3, 1],
          }}
          style={{ transformStyle: 'preserve-3d' }}
          className="relative"
        >
          <div className={reducedMotion ? '' : 'animate-[fcTurntable_5.5s_ease-in-out_infinite]'}>
            <PlayerCardFC card={card} size="lg" />
          </div>
        </motion.div>

        {!reducedMotion && (
          <button
            type="button"
            onClick={() => setSpinBurst((c) => c + 1)}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-300 hover:text-amber-200 px-2.5 py-1 rounded-lg bg-amber-400/10 border border-amber-300/25 transition-colors"
          >
            <RotateCw className="w-3 h-3" />
            <span>Faire tourner la carte</span>
          </button>
        )}
      </div>

      {/* Full Detailed FIFA / RenderZ Card Breakdown */}
      <motion.div
        initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: reducedMotion ? 0 : 0.25 }}
        className="flex-1 w-full min-w-0 space-y-3.5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sky-300/15 pb-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-amber-300">
              Carte FC · {RARITY_LABELS[card.rarity]} · Maillot #{card.jerseyNumber}
            </p>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-white truncate mt-0.5">
              {card.name}
            </h3>
            <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <ClubCrest clubName={card.club} size="xs" />
                <span>{card.club}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {card.nationFlag} {card.nationCode}
              </span>
            </div>
          </div>

          <div className="text-right shrink-0">
            <p className="font-mono-nums text-2xl sm:text-3xl font-extrabold text-amber-300 leading-none">
              {displayOvr}
            </p>
            <p className="text-[11px] font-display font-bold text-sky-200 mt-1">
              {displayPos}
            </p>
          </div>
        </div>

        {/* 6 Core FIFA Attributes */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {STAT_META.map((item) => {
            const val = card.stats[item.key];
            const barColor =
              val >= 90
                ? 'bg-emerald-400'
                : val >= 78
                  ? 'bg-sky-400'
                  : val >= 60
                    ? 'bg-amber-400'
                    : 'bg-slate-400';
            return (
              <div
                key={item.key}
                className="rounded-xl bg-[#152544] border border-sky-300/15 px-3 py-2"
              >
                <div className="flex items-center justify-between text-xs font-mono-nums">
                  <span className="text-slate-300 font-semibold">{item.label}</span>
                  <span className="font-bold text-white">{val}</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#0d1930] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                    style={{ width: `${Math.min(100, val)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
};
