import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  History,
  LogOut,
  Save,
  Settings,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ClubCrest } from '../components/ui/ClubCrest';
import { PlayerAvatar } from '../components/ui/PlayerAvatar';
import { PlayerCardFC, buildUserFCCard } from '../components/ui/PlayerCardFC';
import { PWAInstallButton } from '../components/ui/PWAInstallButton';
import { useApp } from '../context/AppContext';
import { AVATAR_OPTIONS, BADGE_DEFINITIONS, POPULAR_CLUBS } from '../data/categories';
import { calculateLevelFromXp, getBadgeMetricValue } from '../services/gameEngine';
import { AvatarStyleId } from '../types/game';
import { playUiClick } from '../utils/soundEffects';

export const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { user, preferences, updatePreferences, updateUserProfile, logout } = useApp();

  const [editUsername, setEditUsername] = useState(user.username);
  const [editAvatar, setEditAvatar] = useState<AvatarStyleId>(user.avatarId);
  const [editNumber, setEditNumber] = useState(user.jerseyNumber);
  const [editClub, setEditClub] = useState(user.favoriteClub);
  const [savedNotice, setSavedNotice] = useState(false);
  const [saveError, setSaveError] = useState('');

  React.useEffect(() => {
    setEditUsername(user.username);
    setEditAvatar(user.avatarId);
    setEditNumber(user.jerseyNumber);
    setEditClub(user.favoriteClub);
  }, [user]);

  const lvlInfo = calculateLevelFromXp(user.xp);
  const accuracy =
    user.stats.totalAnswered > 0
      ? Math.round((user.stats.totalCorrect / user.stats.totalAnswered) * 100)
      : 0;

  const liveCard = buildUserFCCard({
    username: editUsername || user.username,
    avatarId: editAvatar,
    jerseyNumber: editNumber,
    favoriteClub: editClub,
    customPhotoUrl: user.customPhotoUrl,
    level: lvlInfo.level,
    xp: user.xp,
    stats: user.stats,
  });

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError('');
    playUiClick(preferences.soundEnabled);
    try {
      await updateUserProfile({
        ...user,
        username: editUsername.trim() || user.username,
        avatarId: editAvatar,
        jerseyNumber: editNumber,
        favoriteClub: editClub,
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
    } catch (err) {
      setSaveError((err as Error).message || 'Erreur lors de la sauvegarde.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Profile Hero with Full FC 26/27 Card */}
      <div className="rounded-2xl bg-[#152544] border border-sky-300/20 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <PlayerCardFC card={liveCard} avatarId={editAvatar} size="md" />
          <div className="text-center sm:text-left">
            <p className="text-xs font-semibold text-emerald-300 inline-flex items-center gap-1.5 justify-center sm:justify-start">
              <span>{user.isGuest ? 'Compte Invité' : 'Membre Officiel'} ·</span>
              <ClubCrest clubName={user.favoriteClub} size="xs" />
              <span>{user.favoriteClub}</span>
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
              {user.username}
            </h1>
            <div className="mt-3 flex items-center justify-center sm:justify-start gap-3">
              <span className="font-mono-nums text-xs font-bold text-white">
                Niveau {lvlInfo.level}
              </span>
              <div className="w-36 sm:w-48 h-2 rounded-full bg-[#0d1930] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-400 to-sky-400"
                  style={{ width: `${lvlInfo.progressPercent}%` }}
                />
              </div>
              <span className="font-mono-nums text-xs text-slate-300">{user.xp} XP</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center md:justify-end gap-2.5">
          <PWAInstallButton />
          <button
            type="button"
            onClick={() => navigate('/settings')}
            className="min-h-[44px] rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs sm:text-sm font-bold px-4 py-2 flex items-center gap-2 transition-colors"
          >
            <Settings className="w-4 h-4" />
            <span>Photo & Paramètres</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/auth')}
            className="min-h-[44px] rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs sm:text-sm font-bold px-4 py-2 flex items-center gap-2 transition-colors"
          >
            <UserCheck className="w-4 h-4" />
            <span>{user.isGuest ? 'Créer un compte' : 'Changer de compte'}</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/auth');
            }}
            className="min-h-[44px] rounded-xl border border-sky-300/25 hover:border-rose-400/70 text-slate-200 hover:text-rose-300 text-xs sm:text-sm font-semibold px-3.5 py-2 flex items-center gap-2 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Déconnexion</span>
          </button>
        </div>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#152544] border border-sky-300/15 p-5">
          <p className="text-xs text-slate-300">Matchs joués</p>
          <p className="font-mono-nums text-2xl font-bold text-white mt-1">
            {user.stats.matchesPlayed}
          </p>
        </div>
        <div className="rounded-2xl bg-[#152544] border border-sky-300/15 p-5">
          <p className="text-xs text-slate-300">Victoires</p>
          <p className="font-mono-nums text-2xl font-bold text-emerald-300 mt-1">
            {user.stats.wins}
          </p>
        </div>
        <div className="rounded-2xl bg-[#152544] border border-sky-300/15 p-5">
          <p className="text-xs text-slate-300">Précision globale</p>
          <p className="font-mono-nums text-2xl font-bold text-sky-300 mt-1">{accuracy}%</p>
        </div>
        <div className="rounded-2xl bg-[#152544] border border-sky-300/15 p-5">
          <p className="text-xs text-slate-300">Meilleure série</p>
          <p className="font-mono-nums text-2xl font-bold text-amber-300 mt-1">
            {user.stats.bestStreak}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-6">
          <form
            onSubmit={handleSaveProfile}
            className="rounded-2xl bg-[#152544] border border-sky-300/20 p-5 sm:p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-white">Personnaliser ma carte FC</h2>
            {saveError && (
              <p className="rounded-xl bg-rose-500/15 border border-rose-400/50 px-3 py-2 text-xs text-rose-200">
                {saveError}
              </p>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Pseudo</label>
                <input
                  type="text"
                  maxLength={18}
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  className="w-full rounded-xl bg-[#0d1930] border border-sky-300/20 px-3 py-2.5 text-sm text-white min-h-[42px]"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Numéro</label>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={editNumber}
                  onChange={(e) =>
                    setEditNumber(Math.min(99, Math.max(1, Number(e.target.value) || 10)))
                  }
                  className="w-full rounded-xl bg-[#0d1930] border border-sky-300/20 px-3 py-2.5 text-sm text-white font-mono-nums min-h-[42px]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Club favori</label>
              <div className="flex items-center gap-2.5">
                <ClubCrest clubName={editClub} size="sm" />
                <select
                  value={editClub}
                  onChange={(e) => setEditClub(e.target.value)}
                  className="flex-1 rounded-xl bg-[#0d1930] border border-sky-300/20 px-3 py-2.5 text-sm text-white min-h-[42px]"
                >
                  {POPULAR_CLUBS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {AVATAR_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setEditAvatar(opt.id)}
                  className={`p-2 rounded-xl border flex flex-col items-center gap-1 ${
                    editAvatar === opt.id
                      ? 'border-emerald-400 bg-emerald-400/15'
                      : 'border-sky-300/15 bg-[#0d1930]'
                  }`}
                >
                  <PlayerAvatar avatarId={opt.id} jerseyNumber={editNumber} size="sm" />
                </button>
              ))}
            </div>

            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>{savedNotice ? 'Carte mise à jour !' : 'Enregistrer'}</span>
            </button>
          </form>

          <div className="rounded-2xl bg-[#152544] border border-sky-300/20 p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <Settings className="w-4 h-4 text-sky-400" />
              <span>Confort & Accessibilité</span>
            </h2>

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-white">Réduire les animations</p>
                <p className="text-xs text-slate-300">Allège les transitions de l’interface</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.reducedMotion}
                onClick={() => updatePreferences({ reducedMotion: !preferences.reducedMotion })}
                className={`min-h-[36px] px-3.5 rounded-lg text-xs font-bold transition-colors ${
                  preferences.reducedMotion
                    ? 'bg-emerald-400 text-slate-950'
                    : 'bg-[#1c3158] text-slate-200'
                }`}
              >
                {preferences.reducedMotion ? 'Activé' : 'Désactivé'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-sky-300/15 pt-4">
              <div className="flex items-center gap-2">
                {preferences.soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-400" />
                )}
                <div>
                  <p className="text-sm font-semibold text-white">Effets sonores du stade</p>
                  <p className="text-xs text-slate-300">Coup de sifflet, célébrations et chrono</p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.soundEnabled}
                onClick={() => updatePreferences({ soundEnabled: !preferences.soundEnabled })}
                className={`min-h-[36px] px-3.5 rounded-lg text-xs font-bold transition-colors ${
                  preferences.soundEnabled
                    ? 'bg-emerald-400 text-slate-950'
                    : 'bg-[#1c3158] text-slate-200'
                }`}
              >
                {preferences.soundEnabled ? 'Activé' : 'Coupé'}
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl bg-[#152544] border border-sky-300/20 p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-white flex items-center gap-2 mb-4">
              <Award className="w-5 h-5 text-amber-400" />
              <span>
                Trophées & Badges ({user.unlockedBadges.length}/{BADGE_DEFINITIONS.length})
              </span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {BADGE_DEFINITIONS.map((b) => {
                const unlocked = user.unlockedBadges.includes(b.id);
                const progress = Math.min(b.targetValue, getBadgeMetricValue(user, b.metricKey));
                const pct = Math.round((progress / b.targetValue) * 100);
                return (
                  <div
                    key={b.id}
                    className={`rounded-xl p-4 border ${
                      unlocked
                        ? 'bg-emerald-400/15 border-emerald-400/50'
                        : 'bg-[#0d1930] border-sky-300/15'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-sm text-white">{b.name}</p>
                      <span
                        className={`text-[11px] font-semibold ${
                          unlocked ? 'text-emerald-300' : 'text-slate-400'
                        }`}
                      >
                        {unlocked ? 'Débloqué' : `${progress}/${b.targetValue}`}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1">{b.description}</p>
                    <div className="mt-2.5 h-1.5 w-full rounded-full bg-slate-700/80 overflow-hidden">
                      <div
                        className="h-full transition-all"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: unlocked ? '#34D399' : b.accentColor,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-[#152544] border border-sky-300/20 p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-white flex items-center gap-2 mb-4">
              <History className="w-5 h-5 text-sky-400" />
              <span>Historique des rencontres</span>
            </h2>
            {user.history.length === 0 ? (
              <p className="text-sm text-slate-300">
                Aucune rencontre enregistrée pour l’instant. Lancez votre premier match !
              </p>
            ) : (
              <div className="divide-y divide-sky-300/10">
                {user.history.slice(0, 8).map((h) => (
                  <div key={h.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">
                        {h.mode === 'solo' ? 'Entraînement Solo' : `Salon ${h.roomCode}`} ·{' '}
                        <span className="font-mono-nums text-emerald-300">{h.score} pts</span>
                      </p>
                      <p className="text-xs text-slate-300 mt-0.5 font-mono-nums">
                        {h.correctCount}/{h.totalQuestions} exactes · +{h.xpEarned} XP ·{' '}
                        {new Date(h.playedAt).toLocaleDateString('fr-FR')}
                      </p>
                    </div>
                    <span className="font-mono-nums text-xs font-bold text-slate-200 shrink-0">
                      {h.mode === 'multiplayer' ? `${h.rank}e/${h.playerCount}` : 'Solo'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
