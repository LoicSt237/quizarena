import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  BellRing,
  Camera,
  CheckCircle2,
  Lock,
  LogOut,
  Mail,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  UserPlus,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ClubCrest } from '../components/ui/ClubCrest';
import { PlayerAvatar } from '../components/ui/PlayerAvatar';
import { PlayerCardFC, buildUserFCCard } from '../components/ui/PlayerCardFC';
import { PWAInstallButton } from '../components/ui/PWAInstallButton';
import { useApp } from '../context/AppContext';
import { AVATAR_OPTIONS, POPULAR_CLUBS } from '../data/categories';
import { calculateLevelFromXp } from '../services/gameEngine';
import { AvatarStyleId } from '../types/game';
import { playUiClick, playWhistleSound } from '../utils/soundEffects';

function resizeImageToDataUrl(file: File, maxSize = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Impossible de lire le fichier image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format d’image non pris en charge.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = maxSize;
        canvas.height = maxSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas indisponible.'));
          return;
        }
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, maxSize, maxSize);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, preferences, updatePreferences, updateUserProfile, registerUser, logout } = useApp();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [username, setUsername] = useState(user.username);
  const [email, setEmail] = useState(user.email ?? '');
  const [password, setPassword] = useState('');
  const [customPhotoUrl, setCustomPhotoUrl] = useState<string | undefined>(user.customPhotoUrl);
  const [avatarId, setAvatarId] = useState<AvatarStyleId>(user.avatarId);
  const [jerseyNumber, setJerseyNumber] = useState<number>(user.jerseyNumber || 10);
  const [favoriteClub, setFavoriteClub] = useState<string>(user.favoriteClub || POPULAR_CLUBS[0]);
  const [saving, setSaving] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [notifStatus, setNotifStatus] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported',
  );

  useEffect(() => {
    setUsername(user.username);
    setEmail(user.email ?? '');
    setCustomPhotoUrl(user.customPhotoUrl);
    setAvatarId(user.avatarId);
    setJerseyNumber(user.jerseyNumber || 10);
    setFavoriteClub(user.favoriteClub || POPULAR_CLUBS[0]);
  }, [user]);

  const lvlInfo = calculateLevelFromXp(user.xp);

  const liveCard = buildUserFCCard({
    username: username.trim() || user.username,
    avatarId,
    jerseyNumber,
    favoriteClub,
    customPhotoUrl,
    level: lvlInfo.level,
    xp: user.xp,
    stats: user.stats,
  });

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    try {
      const dataUrl = await resizeImageToDataUrl(file, 256);
      setCustomPhotoUrl(dataUrl);
      playUiClick(preferences.soundEnabled);
      setFeedback({
        type: 'success',
        text: 'Photo ajoutée ! Cliquez sur Enregistrer pour la sauvegarder sur votre profil.',
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'Impossible de charger cette photo. Essayez une image JPG ou PNG.',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveOrCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const cleanName = username.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) {
      setFeedback({
        type: 'error',
        text: 'Le nom / pseudo doit contenir au moins 2 caractères.',
      });
      return;
    }

    if (user.isGuest || cleanEmail.length > 0) {
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        setFeedback({
          type: 'error',
          text: 'Veuillez renseigner une adresse e-mail valide pour votre compte.',
        });
        return;
      }
    }

    if (user.isGuest && password.length < 8) {
      setFeedback({
        type: 'error',
        text: 'Définissez un mot de passe d’au moins 8 caractères pour créer votre compte.',
      });
      return;
    }

    setSaving(true);
    try {
      if (user.isGuest) {
        await registerUser({
          username: cleanName,
          email: cleanEmail,
          password,
          avatarId,
          favoriteClub,
          jerseyNumber,
          customPhotoUrl,
        });
        setPassword('');
        playWhistleSound(preferences.soundEnabled);
        setFeedback({
          type: 'success',
          text: 'Compte créé et synchronisé ! Vos statistiques, votre photo et vos points sont conservés.',
        });
      } else {
        await updateUserProfile({
          ...user,
          username: cleanName,
          email: cleanEmail || user.email,
          customPhotoUrl,
          avatarId,
          jerseyNumber,
          favoriteClub,
        });
        playWhistleSound(preferences.soundEnabled);
        setFeedback({
          type: 'success',
          text: 'Paramètres du compte enregistrés sur le serveur.',
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: (err as Error).message || 'Erreur lors de la sauvegarde du profil.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleEnablePhoneNotifs = async () => {
    playUiClick(preferences.soundEnabled);
    updatePreferences({ phoneRankAlerts: true });
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      try {
        const perm = await Notification.requestPermission();
        setNotifStatus(perm);
      } catch {
        // Ignore browser notification permission error
      }
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-emerald-300">
            Paramètres & Espace Joueur
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
            Paramètres du compte
          </h1>
          <p className="text-sm text-slate-300 mt-1">
            Ajoutez votre photo, votre nom et votre adresse e-mail pour créer ou gérer votre compte sur la plateforme.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <PWAInstallButton />
          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="min-h-[44px] rounded-xl border border-sky-300/25 hover:border-emerald-400 text-white hover:text-emerald-300 text-xs sm:text-sm font-semibold px-4 py-2 transition-colors"
          >
            Voir mes statistiques
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Live Player Card & Photo Upload */}
        <div className="lg:col-span-5 rounded-2xl bg-[#152544] border border-sky-300/20 p-6 space-y-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-sky-300">
                {user.isGuest ? 'Profil Invité' : 'Compte Officiel'}
              </p>
              <h2 className="font-display text-xl font-bold text-white mt-0.5">
                Photo & Carte FC
              </h2>
            </div>
            <PlayerAvatar
              avatarId={avatarId}
              jerseyNumber={jerseyNumber}
              photoUrl={customPhotoUrl}
              size="lg"
            />
          </div>

          <div className="flex justify-center py-2">
            <PlayerCardFC card={liveCard} avatarId={avatarId} size="lg" />
          </div>

          <div className="space-y-3 border-t border-sky-300/15 pt-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="hidden"
              id="profile-photo-upload"
            />
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 min-h-[46px] rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs sm:text-sm px-4 py-2.5 flex items-center justify-center gap-2 transition-colors"
              >
                <Camera className="w-4 h-4 shrink-0" />
                <span>{customPhotoUrl ? 'Changer ma photo' : 'Ajouter une photo'}</span>
              </button>

              {customPhotoUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomPhotoUrl(undefined);
                    playUiClick(preferences.soundEnabled);
                  }}
                  className="min-h-[46px] rounded-xl border border-rose-400/40 hover:bg-rose-500/15 text-rose-300 font-semibold text-xs px-3.5 py-2.5 flex items-center justify-center gap-1.5 transition-colors"
                  aria-label="Retirer la photo"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Retirer</span>
                </button>
              )}
            </div>
            <p className="text-xs text-slate-300">
              Votre photo s’affiche sur votre avatar dans les salons, le classement et votre carte joueur FC.
            </p>
          </div>
        </div>

        {/* Right: Account Form & App Preferences */}
        <div className="lg:col-span-7 space-y-6">
          <form
            onSubmit={handleSaveOrCreateAccount}
            className="rounded-2xl bg-[#152544] border border-sky-300/20 p-6 space-y-5"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
                {user.isGuest ? (
                  <UserPlus className="w-5 h-5 text-emerald-400" />
                ) : (
                  <User className="w-5 h-5 text-emerald-400" />
                )}
                <span>
                  {user.isGuest
                    ? 'Créer mon compte sur la plateforme'
                    : 'Informations du compte'}
                </span>
              </h2>
              <span className="text-xs font-mono-nums text-emerald-300">
                Niv. {lvlInfo.level} · {user.xp} XP
              </span>
            </div>

            {feedback && (
              <div
                className={`rounded-xl border px-4 py-3 text-xs sm:text-sm flex items-start gap-2.5 ${
                  feedback.type === 'success'
                    ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                    : 'bg-rose-500/15 border-rose-400/50 text-rose-200'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{feedback.text}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Nom / Pseudo sur le terrain
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    maxLength={22}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Ex: Samuel_Lions"
                    className="w-full rounded-xl bg-[#0d1930] border border-sky-300/20 focus:border-emerald-400 focus:outline-none pl-10 pr-4 py-3 text-sm text-white min-h-[46px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Adresse e-mail
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required={user.isGuest}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="vous@exemple.com"
                    className="w-full rounded-xl bg-[#0d1930] border border-sky-300/20 focus:border-emerald-400 focus:outline-none pl-10 pr-4 py-3 text-sm text-white min-h-[46px]"
                  />
                </div>
              </div>
            </div>

            {user.isGuest && (
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Mot de passe du compte (8 caractères minimum)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl bg-[#0d1930] border border-sky-300/20 focus:border-emerald-400 focus:outline-none pl-10 pr-4 py-3 text-sm text-white min-h-[46px]"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Club favori
                </label>
                <div className="flex items-center gap-2.5">
                  <ClubCrest clubName={favoriteClub} size="md" />
                  <select
                    value={favoriteClub}
                    onChange={(e) => setFavoriteClub(e.target.value)}
                    className="flex-1 rounded-xl bg-[#0d1930] border border-sky-300/20 focus:border-emerald-400 focus:outline-none px-3.5 py-3 text-sm text-white min-h-[46px]"
                  >
                    {POPULAR_CLUBS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Numéro de maillot
                </label>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={jerseyNumber}
                  onChange={(e) =>
                    setJerseyNumber(Math.min(99, Math.max(1, Number(e.target.value) || 10)))
                  }
                  className="w-full rounded-xl bg-[#0d1930] border border-sky-300/20 focus:border-emerald-400 focus:outline-none px-4 py-3 text-sm text-white font-mono-nums min-h-[46px]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-2">
                Poste & couleur du maillot (si aucune photo)
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {AVATAR_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAvatarId(opt.id)}
                    className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition-colors ${
                      avatarId === opt.id
                        ? 'border-emerald-400 bg-emerald-400/15'
                        : 'border-sky-300/15 bg-[#0d1930] hover:border-sky-300/35'
                    }`}
                  >
                    <PlayerAvatar avatarId={opt.id} jerseyNumber={jerseyNumber} size="sm" />
                    <span className="text-[10px] text-slate-200 truncate w-full text-center">
                      {opt.role}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 min-w-[200px] min-h-[48px] rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-slate-950 font-bold text-sm px-5 py-3 flex items-center justify-center gap-2 transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>
                  {saving
                    ? 'Enregistrement...'
                    : user.isGuest
                      ? 'Créer mon compte et enregistrer'
                      : 'Enregistrer les modifications'}
                </span>
              </button>

              {!user.isGuest && (
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    navigate('/auth');
                  }}
                  className="min-h-[48px] rounded-xl border border-sky-300/25 hover:border-rose-400/70 text-slate-200 hover:text-rose-300 font-semibold text-sm px-4 py-3 flex items-center gap-2 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Déconnexion</span>
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-sky-300/15 pt-4 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                Compte synchronisé sur le serveur QuizArena
              </span>
              <button
                type="button"
                onClick={() => navigate('/auth')}
                className="font-semibold text-sky-300 hover:text-sky-200 whitespace-nowrap"
              >
                Connexion autre compte →
              </button>
            </div>
          </form>

          {/* Mobile Rank Alerts & Stadium Comfort Settings */}
          <div className="rounded-2xl bg-[#152544] border border-sky-300/20 p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <BellRing className="w-5 h-5 text-sky-400" />
              <span>Classement mobile & Préférences</span>
            </h2>

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-white">
                  Recevoir mon classement sur le téléphone
                </p>
                <p className="text-xs text-slate-300">
                  Affiche votre rang exact et vos adversaires directs lorsque vous êtes en dehors du Top 5
                </p>
                {notifStatus === 'default' && (
                  <button
                    type="button"
                    onClick={handleEnablePhoneNotifs}
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 hover:text-sky-200"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>Autoriser aussi les notifications navigateur</span>
                  </button>
                )}
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.phoneRankAlerts}
                onClick={() =>
                  updatePreferences({ phoneRankAlerts: !preferences.phoneRankAlerts })
                }
                className={`min-h-[40px] px-4 rounded-lg text-xs font-bold transition-colors shrink-0 ${
                  preferences.phoneRankAlerts
                    ? 'bg-emerald-400 text-slate-950'
                    : 'bg-[#1c3158] text-slate-200'
                }`}
              >
                {preferences.phoneRankAlerts ? 'Activé' : 'Désactivé'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-sky-300/15 pt-4">
              <div className="flex items-center gap-2.5">
                {preferences.soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-400 shrink-0" />
                )}
                <div>
                  <p className="text-sm font-semibold text-white">Effets sonores du stade</p>
                  <p className="text-xs text-slate-300">
                    Coup de sifflet, célébrations de but et chronomètre
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.soundEnabled}
                onClick={() => updatePreferences({ soundEnabled: !preferences.soundEnabled })}
                className={`min-h-[40px] px-4 rounded-lg text-xs font-bold transition-colors shrink-0 ${
                  preferences.soundEnabled
                    ? 'bg-emerald-400 text-slate-950'
                    : 'bg-[#1c3158] text-slate-200'
                }`}
              >
                {preferences.soundEnabled ? 'Activé' : 'Coupé'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-sky-300/15 pt-4">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-violet-300 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-white">Réduire les animations</p>
                  <p className="text-xs text-slate-300">
                    Désactive la rotation 3D des cartes et allège les transitions
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.reducedMotion}
                onClick={() => updatePreferences({ reducedMotion: !preferences.reducedMotion })}
                className={`min-h-[40px] px-4 rounded-lg text-xs font-bold transition-colors shrink-0 ${
                  preferences.reducedMotion
                    ? 'bg-emerald-400 text-slate-950'
                    : 'bg-[#1c3158] text-slate-200'
                }`}
              >
                {preferences.reducedMotion ? 'Activé' : 'Désactivé'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
