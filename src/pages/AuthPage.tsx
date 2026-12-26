import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, KeyRound, Lock, LogIn, ShieldCheck, UserPlus, Zap } from 'lucide-react';
import { PlayerAvatar } from '../components/ui/PlayerAvatar';
import { ClubCrest } from '../components/ui/ClubCrest';
import { PlayerCardFC, buildUserFCCard } from '../components/ui/PlayerCardFC';
import { useApp } from '../context/AppContext';
import { AVATAR_OPTIONS, POPULAR_CLUBS } from '../data/categories';
import { authApi } from '../services/arenaApi';
import { AvatarStyleId } from '../types/game';
import { playUiClick, playWhistleSound } from '../utils/soundEffects';

type AuthTab = 'guest' | 'register' | 'login' | 'forgot';

export const AuthPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, preferences, loginAsGuest, registerUser, loginExisting } = useApp();

  const [tab, setTab] = useState<AuthTab>('guest');
  const [guestName, setGuestName] = useState(user.isGuest ? user.username : '');
  const [avatarId, setAvatarId] = useState<AvatarStyleId>(user.avatarId);
  const [jerseyNumber, setJerseyNumber] = useState(user.jerseyNumber || 10);
  const [favoriteClub, setFavoriteClub] = useState(user.favoriteClub || POPULAR_CLUBS[0]);

  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [forgotEmail, setForgotEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetStep, setResetStep] = useState<'request' | 'confirm'>('request');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const previewName =
    tab === 'register' && regUsername.trim()
      ? regUsername.trim()
      : guestName.trim() || user.username;

  const previewCard = buildUserFCCard({
    username: previewName,
    avatarId,
    jerseyNumber,
    favoriteClub,
    customPhotoUrl: user.customPhotoUrl,
    level: user.level,
    xp: user.xp,
    stats: user.stats,
  });

  const handleGuestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      await loginAsGuest(guestName || 'Capitaine_Invité', avatarId);
      playWhistleSound(preferences.soundEnabled);
      navigate('/home');
    } catch (err) {
      setErrorMsg((err as Error).message || 'Impossible de démarrer une session invité.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (regUsername.trim().length < 2) {
      setErrorMsg('Le pseudo doit contenir au moins 2 caractères.');
      return;
    }
    if (!regEmail.includes('@')) {
      setErrorMsg('Veuillez saisir une adresse e-mail valide.');
      return;
    }
    if (regPassword.length < 8) {
      setErrorMsg('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    setLoading(true);
    try {
      await registerUser({
        username: regUsername.trim(),
        email: regEmail.trim(),
        password: regPassword,
        avatarId,
        favoriteClub,
        jerseyNumber,
        customPhotoUrl: user.customPhotoUrl,
      });
      playWhistleSound(preferences.soundEnabled);
      navigate('/profile');
    } catch (err) {
      setErrorMsg((err as Error).message || 'Impossible de créer le compte.');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!loginIdentifier.trim() || !loginPassword) {
      setErrorMsg('Veuillez saisir votre identifiant et votre mot de passe.');
      return;
    }
    setLoading(true);
    try {
      await loginExisting(loginIdentifier.trim(), loginPassword);
      playWhistleSound(preferences.soundEnabled);
      navigate('/home');
    } catch (err) {
      setErrorMsg((err as Error).message || 'Identifiants ou mot de passe incorrects.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);
    try {
      const res = await authApi.forgotPassword(forgotEmail.trim());
      setInfoMsg(
        res.devResetToken
          ? `${res.message} Jeton de test : ${res.devResetToken}`
          : res.message,
      );
      if (res.devResetToken) {
        setResetToken(res.devResetToken);
      }
      setResetStep('confirm');
    } catch (err) {
      setErrorMsg((err as Error).message || 'Erreur lors de la demande.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);
    try {
      const res = await authApi.resetPassword(resetToken.trim(), newPassword);
      setInfoMsg(res.message);
      setTab('login');
      setResetStep('request');
      setResetToken('');
      setNewPassword('');
    } catch (err) {
      setErrorMsg((err as Error).message || 'Jeton invalide ou expiré.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Live FC 26/27 Card Preview */}
        <div className="lg:col-span-5 rounded-2xl bg-[#152544] border border-sky-300/20 p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-emerald-300">Vestiaire & Carte FC</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
              Créez votre carte joueur
            </h1>
            <p className="text-sm text-slate-300 mt-2">
              Jouez en mode invité ou créez un compte sécurisé pour synchroniser votre note OVR, votre XP, vos badges et vos parties en ligne.
            </p>
          </div>

          <div className="my-6 flex flex-col items-center">
            <PlayerCardFC card={previewCard} avatarId={avatarId} size="lg" />
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-300">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>100% gratuit · Zéro publicité · Compte synchronisé</span>
          </div>
        </div>

        {/* Right Auth Forms */}
        <div className="lg:col-span-7 rounded-2xl bg-[#152544] border border-sky-300/20 p-6 sm:p-8">
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#0d1930] border border-sky-300/15">
            {(
              [
                { id: 'guest', label: 'Mode Invité', icon: Zap },
                { id: 'register', label: 'Inscription', icon: UserPlus },
                { id: 'login', label: 'Connexion', icon: LogIn },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id || (tab === 'forgot' && item.id === 'login');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    playUiClick(preferences.soundEnabled);
                    setErrorMsg('');
                    setInfoMsg('');
                    setTab(item.id);
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 px-2 text-xs sm:text-sm font-semibold transition-colors min-h-[44px] whitespace-nowrap ${
                    active ? 'bg-emerald-400 text-slate-950' : 'text-slate-200 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {errorMsg && (
            <div className="mt-4 rounded-xl bg-rose-500/15 border border-rose-400/50 px-4 py-3 text-xs sm:text-sm text-rose-200">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="mt-4 rounded-xl bg-emerald-500/15 border border-emerald-400/50 px-4 py-3 text-xs sm:text-sm text-emerald-200 break-all">
              {infoMsg}
            </div>
          )}

          {tab === 'guest' && (
            <form onSubmit={handleGuestSubmit} className="mt-6 space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-2">
                  Pseudo sur le terrain
                </label>
                <input
                  type="text"
                  maxLength={22}
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Ex: Striker_237"
                  className="w-full rounded-xl bg-[#0d1930] border border-sky-300/20 focus:border-emerald-400 focus:outline-none px-4 py-3 text-sm text-white min-h-[46px]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-2">
                  Poste & maillot
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                  {AVATAR_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAvatarId(opt.id)}
                      className={`p-2 rounded-xl border flex flex-col items-center gap-1.5 transition-colors ${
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

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <span>{loading ? 'Connexion au stade...' : 'Entrer en mode invité'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {tab === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Pseudo
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={22}
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    placeholder="LionsAce"
                    className="w-full rounded-xl bg-[#0d1930] border border-sky-300/20 focus:border-emerald-400 focus:outline-none px-4 py-3 text-sm text-white min-h-[46px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Adresse e-mail
                  </label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="vous@exemple.com"
                    className="w-full rounded-xl bg-[#0d1930] border border-sky-300/20 focus:border-emerald-400 focus:outline-none px-4 py-3 text-sm text-white min-h-[46px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Mot de passe (8 caractères minimum)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl bg-[#0d1930] border border-sky-300/20 focus:border-emerald-400 focus:outline-none pl-10 pr-4 py-3 text-sm text-white min-h-[46px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Club de cœur
                  </label>
                  <div className="flex items-center gap-2.5">
                    <ClubCrest clubName={favoriteClub} size="md" />
                    <select
                      value={favoriteClub}
                      onChange={(e) => setFavoriteClub(e.target.value)}
                      className="flex-1 rounded-xl bg-[#0d1930] border border-sky-300/20 focus:border-emerald-400 focus:outline-none px-4 py-3 text-sm text-white min-h-[46px]"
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
                  Poste & style de carte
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
                          : 'border-sky-300/15 bg-[#0d1930]'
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

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <span>{loading ? 'Création du compte...' : 'Créer mon compte joueur'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {tab === 'login' && (
            <form onSubmit={handleLoginSubmit} className="mt-6 space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-2">
                  Pseudo ou e-mail enregistré
                </label>
                <input
                  type="text"
                  required
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="vous@exemple.com ou LionsAce"
                  className="w-full rounded-xl bg-[#0d1930] border border-sky-300/20 focus:border-emerald-400 focus:outline-none px-4 py-3 text-sm text-white min-h-[46px]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-semibold text-slate-200">
                    Mot de passe
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg('');
                      setInfoMsg('');
                      setTab('forgot');
                      setResetStep('request');
                    }}
                    className="text-xs font-semibold text-sky-300 hover:text-sky-200"
                  >
                    Mot de passe oublié ?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl bg-[#0d1930] border border-sky-300/20 focus:border-emerald-400 focus:outline-none pl-10 pr-4 py-3 text-sm text-white min-h-[46px]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <span>{loading ? 'Connexion...' : 'Se connecter'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {tab === 'forgot' && (
            <div className="mt-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-amber-300" />
                  <span>Réinitialiser mon mot de passe</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('login')}
                  className="text-xs font-semibold text-sky-300 hover:text-sky-200"
                >
                  Retour connexion
                </button>
              </div>

              {resetStep === 'request' ? (
                <form onSubmit={handleForgotSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-200 mb-2">
                      Adresse e-mail de votre compte
                    </label>
                    <input
                      type="email"
                      required
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="vous@exemple.com"
                      className="w-full rounded-xl bg-[#0d1930] border border-sky-300/20 focus:border-emerald-400 focus:outline-none px-4 py-3 text-sm text-white min-h-[46px]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full min-h-[48px] rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>{loading ? 'Envoi...' : 'Recevoir un jeton de réinitialisation'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                      Jeton de réinitialisation
                    </label>
                    <input
                      type="text"
                      required
                      value={resetToken}
                      onChange={(e) => setResetToken(e.target.value)}
                      placeholder="Collez le jeton reçu"
                      className="w-full rounded-xl bg-[#0d1930] border border-sky-300/20 focus:border-emerald-400 focus:outline-none px-4 py-3 text-sm text-white font-mono-nums min-h-[46px]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                      Nouveau mot de passe (8 caractères min.)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl bg-[#0d1930] border border-sky-300/20 focus:border-emerald-400 focus:outline-none px-4 py-3 text-sm text-white min-h-[46px]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full min-h-[48px] rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>{loading ? 'Validation...' : 'Valider le nouveau mot de passe'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
