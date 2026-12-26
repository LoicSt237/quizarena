import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Crown, Swords, Trophy, UserPlus } from 'lucide-react';
import { ClubCrest } from '../components/ui/ClubCrest';
import { PlayerAvatar } from '../components/ui/PlayerAvatar';
import { PlayerCardFC, buildUserFCCard } from '../components/ui/PlayerCardFC';
import { TopFiveStandings } from '../components/ui/TopFiveStandings';
import { useApp } from '../context/AppContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { leaderboardApi, roomApi } from '../services/arenaApi';
import { LeaderboardEntry } from '../types/game';
import { playWhistleSound } from '../utils/soundEffects';

function entryToFCCard(entry: LeaderboardEntry) {
  return buildUserFCCard({
    username: entry.username,
    avatarId: entry.avatarId,
    jerseyNumber: entry.jerseyNumber,
    favoriteClub: entry.favoriteClub,
    customPhotoUrl: entry.photoUrl,
    level: entry.level,
    xp: entry.xp,
    stats: {
      matchesPlayed: Math.max(4, entry.wins + 4),
      wins: entry.wins,
      totalAnswered: 50,
      totalCorrect: Math.round(entry.accuracy * 0.5),
      bestStreak: entry.bestStreak,
      highestScore: 14500,
      fastAnswers: Math.min(12, entry.level),
      categoryCorrect: {},
      categoryPlayed: {},
      categoryBestScore: {},
    },
  });
}

export const LeaderboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthReady, preferences, updateUserProfile } = useApp();
  const isOnline = useOnlineStatus();
  const [scope, setScope] = useState<'friends' | 'global'>('friends');
  const [friendInput, setFriendInput] = useState('');
  const [allEntries, setAllEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState('');
  const [challenging, setChallenging] = useState<string | null>(null);

  const loadLeaderboard = async () => {
    setLoading(true);
    try {
      const entries = await leaderboardApi.getLeaderboard();
      setAllEntries(entries);
    } catch {
      // keep existing entries if transient failure
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthReady) return;
    void loadLeaderboard();
  }, [isAuthReady, user.friends.length, user.xp]);

  const displayed =
    scope === 'friends' ? allEntries.filter((e) => e.isFriend || e.isCurrentUser) : allEntries;

  const handleAddFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = friendInput.trim();
    if (!clean || user.friends.includes(clean)) return;
    setActionError('');
    try {
      await updateUserProfile({
        ...user,
        friends: [...user.friends, clean],
      });
      setFriendInput('');
      await loadLeaderboard();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Erreur lors de l’ajout');
    }
  };

  const handleChallenge = async (rivalName: string) => {
    if (!isOnline) {
      setActionError('Connexion requise pour créer un duel multijoueur.');
      return;
    }
    if (challenging) return;
    setActionError('');
    setChallenging(rivalName);
    try {
      playWhistleSound(preferences.soundEnabled);
      const room = await roomApi.createRoom({
        mode: 'multiplayer',
        roomName: `Duel vs ${rivalName}`,
        categories: ['clubs', 'joueurs', 'coupe-du-monde', 'ligue-des-champions'],
        difficulty: 'moyen',
        questionCount: 10,
        timePerQuestion: 15,
        maxPlayers: 4,
      });
      navigate(`/lobby/${room.code}`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Impossible de créer le duel');
    } finally {
      setChallenging(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-emerald-300">Tableau des scores</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
            Classements FC
          </h1>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#152544] border border-sky-300/20 self-start">
          <button
            type="button"
            onClick={() => setScope('friends')}
            className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
              scope === 'friends' ? 'bg-emerald-400 text-slate-950' : 'text-slate-200 hover:text-white'
            }`}
          >
            Entre amis
          </button>
          <button
            type="button"
            onClick={() => setScope('global')}
            className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
              scope === 'global' ? 'bg-sky-500 text-slate-950' : 'text-slate-200 hover:text-white'
            }`}
          >
            Ligue Globale
          </button>
        </div>
      </div>

      {actionError && (
        <div className="rounded-xl bg-rose-500/15 border border-rose-400/50 px-4 py-3 text-xs text-rose-200">
          {actionError}
        </div>
      )}

      {/* Top 3 FC 26/27 Card Showcase */}
      {loading && allEntries.length === 0 ? (
        <div className="rounded-2xl bg-[#152544] border border-sky-300/20 p-6 text-sm text-slate-300">
          Chargement du classement en ligne...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {displayed.slice(0, 3).map((entry, idx) => (
            <div
              key={entry.id}
              className={`rounded-2xl bg-[#152544] border p-5 flex items-center justify-between gap-4 ${
                idx === 0 ? 'border-amber-400/70' : 'border-sky-300/20'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  {idx === 0 ? (
                    <Crown className="w-4 h-4 text-amber-300 shrink-0" />
                  ) : (
                    <Trophy className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  )}
                  <span className="font-mono-nums text-xs font-bold text-amber-300">
                    #{idx + 1} · Niv. {entry.level}
                  </span>
                </div>
                <p className="font-display text-xl font-bold text-white truncate mt-1">
                  {entry.username}
                </p>
                <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                  <ClubCrest clubName={entry.favoriteClub} size="xs" />
                  <p className="text-xs text-slate-300 truncate">{entry.favoriteClub}</p>
                </div>
                <p className="text-xs font-mono-nums font-bold text-emerald-300 mt-2">
                  {entry.xp} XP · {entry.wins} victoires
                </p>
              </div>
              <PlayerCardFC card={entryToFCCard(entry)} avatarId={entry.avatarId} size="sm" />
            </div>
          ))}
        </div>
      )}

      {/* Add Friend Strip */}
      <form
        onSubmit={(e) => void handleAddFriend(e)}
        className="rounded-2xl bg-[#152544] border border-sky-300/20 p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3"
      >
        <p className="text-xs sm:text-sm text-slate-200">
          Ajoutez un ami par pseudo pour comparer vos cartes FC et le défier en duel.
        </p>
        <div className="flex gap-2">
          <input
            type="text"
            value={friendInput}
            onChange={(e) => setFriendInput(e.target.value)}
            placeholder="Pseudo de votre ami"
            className="rounded-xl bg-[#0d1930] border border-sky-300/20 px-3.5 py-2 text-xs sm:text-sm text-white min-h-[42px]"
          />
          <button
            type="submit"
            className="min-h-[42px] rounded-xl bg-[#1c3158] hover:bg-emerald-400 hover:text-slate-950 text-white text-xs sm:text-sm font-semibold px-4 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>Ajouter</span>
          </button>
        </div>
      </form>

      {/* Top 5 Standings + Personal Mobile Position Outside Top 5 */}
      <div className="rounded-2xl bg-[#152544] border border-sky-300/20 p-5 sm:p-6">
        <TopFiveStandings
          items={displayed.map((entry) => ({
            id: entry.id,
            username: entry.username,
            avatarId: entry.avatarId,
            photoUrl: entry.photoUrl,
            jerseyNumber: entry.jerseyNumber,
            score: entry.xp,
            subtitle: `${entry.favoriteClub} · ${entry.wins} victoires`,
            deltaLabel: `${entry.accuracy}% précision`,
            isCurrentUser: entry.isCurrentUser,
          }))}
          currentUserId={user.id}
          unitLabel="XP"
          phoneAlertsEnabled={preferences.phoneRankAlerts}
          title={scope === 'friends' ? 'Top 5 Entre Amis' : 'Top 5 Ligue Globale'}
          subtitle={`${displayed.length} joueurs classés`}
        />
      </div>

      {/* Challenge Rivals Strip (Top 5 Table with Duel Actions) */}
      <div className="rounded-2xl bg-[#152544] border border-sky-300/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-sky-300/15 text-xs text-slate-300">
                <th className="py-3.5 px-4 font-semibold">Rang</th>
                <th className="py-3.5 px-4 font-semibold">Joueur (Top 5)</th>
                <th className="py-3.5 px-4 font-semibold">Niv.</th>
                <th className="py-3.5 px-4 font-semibold">Victoires</th>
                <th className="py-3.5 px-4 font-semibold">Précision</th>
                <th className="py-3.5 px-4 font-semibold">XP</th>
                <th className="py-3.5 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-300/10 text-sm">
              {displayed.slice(0, 5).map((entry, idx) => (
                <tr
                  key={entry.id}
                  className={entry.isCurrentUser ? 'bg-emerald-400/10' : 'hover:bg-[#1c3158]/60'}
                >
                  <td className="py-3.5 px-4 font-mono-nums font-bold text-slate-200">
                    {idx + 1}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <PlayerAvatar
                        avatarId={entry.avatarId}
                        jerseyNumber={entry.jerseyNumber}
                        photoUrl={entry.photoUrl}
                        size="sm"
                      />
                      <div>
                        <p className="font-semibold text-white">
                          {entry.username} {entry.isCurrentUser ? '(Vous)' : ''}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <ClubCrest clubName={entry.favoriteClub} size="xs" />
                          <p className="text-xs text-slate-300">{entry.favoriteClub}</p>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-mono-nums text-slate-200">{entry.level}</td>
                  <td className="py-3.5 px-4 font-mono-nums text-slate-200">{entry.wins}</td>
                  <td className="py-3.5 px-4 font-mono-nums text-emerald-300">
                    {entry.accuracy}%
                  </td>
                  <td className="py-3.5 px-4 font-mono-nums font-bold text-white">{entry.xp}</td>
                  <td className="py-3.5 px-4 text-right">
                    {!entry.isCurrentUser && (
                      <button
                        type="button"
                        disabled={challenging === entry.username}
                        onClick={() => void handleChallenge(entry.username)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#1c3158] hover:bg-sky-500 hover:text-slate-950 disabled:opacity-60 text-xs font-semibold text-white px-3 py-2 min-h-[36px] transition-colors"
                      >
                        <Swords className="w-3.5 h-3.5" />
                        <span>Défier</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
