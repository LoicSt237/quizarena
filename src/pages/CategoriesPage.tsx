import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, PlusCircle, Search } from 'lucide-react';
import { ClubCrest } from '../components/ui/ClubCrest';
import { CompetitionCrest, NationBanner } from '../components/ui/NationBanner';
import { useApp } from '../context/AppContext';
import { FOOTBALL_CATEGORIES } from '../data/categories';
import { COMPETITION_ASSETS, NATION_ASSETS } from '../data/nations';
import { FOOTBALL_QUESTIONS } from '../data/questions';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { categoriesApi, roomApi } from '../services/arenaApi';
import { CategoryId, Question } from '../types/game';
import { playWhistleSound } from '../utils/soundEffects';

function renderCategoryEmblem(catId: CategoryId) {
  if (catId === 'football-camerounais') {
    const cmr = NATION_ASSETS.find((n) => n.id === 'cameroun');
    return cmr ? <NationBanner nation={cmr} size="sm" /> : null;
  }
  if (catId === 'can-selections') {
    const can = COMPETITION_ASSETS.find((c) => c.id === 'caf-can');
    const fra = NATION_ASSETS.find((n) => n.id === 'france');
    return (
      <div className="flex items-center gap-2">
        {can && <CompetitionCrest competition={can} size="sm" />}
        {fra && <NationBanner nation={fra} size="sm" />}
      </div>
    );
  }
  if (catId === 'coupe-du-monde') {
    const wc = COMPETITION_ASSETS.find((c) => c.id === 'coupe-du-monde');
    return wc ? <CompetitionCrest competition={wc} size="sm" /> : null;
  }
  if (catId === 'ligue-des-champions') {
    const ucl = COMPETITION_ASSETS.find((c) => c.id === 'uefa-ucl');
    return ucl ? <CompetitionCrest competition={ucl} size="sm" /> : null;
  }
  if (catId === 'football-africain') {
    const caf = COMPETITION_ASSETS.find((c) => c.id === 'caf-can');
    return caf ? <CompetitionCrest competition={caf} size="sm" /> : null;
  }
  if (catId === 'stades-competitions') {
    const fifa = COMPETITION_ASSETS.find((c) => c.id === 'fifa');
    return fifa ? <CompetitionCrest competition={fifa} size="sm" /> : null;
  }
  if (catId === 'clubs') {
    return <ClubCrest clubName="Real Madrid" size="sm" />;
  }
  if (catId === 'championnats-europeens') {
    return <ClubCrest clubName="Arsenal" size="sm" />;
  }
  return null;
}

export const CategoriesPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, preferences } = useApp();
  const isOnline = useOnlineStatus();
  const [search, setSearch] = useState('');
  const [officialQuestions, setOfficialQuestions] = useState<Question[]>(FOOTBALL_QUESTIONS);
  const [launchingCat, setLaunchingCat] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    categoriesApi
      .getOfficialQuestions()
      .then((qs) => {
        if (active && qs.length > 0) setOfficialQuestions(qs);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const filtered = FOOTBALL_CATEGORIES.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.description.toLowerCase().includes(search.toLowerCase()),
  );

  const handleSoloCategory = async (catId: CategoryId, name: string) => {
    if (!isOnline) {
      setErrorMsg('Connexion Internet requise pour lancer une session.');
      return;
    }
    if (launchingCat) return;
    setErrorMsg('');
    setLaunchingCat(catId);
    try {
      playWhistleSound(preferences.soundEnabled);
      const room = await roomApi.createRoom({
        mode: 'solo',
        roomName: `Spécial ${name}`,
        categories: [catId],
        difficulty: 'mix',
        questionCount: 5,
        timePerQuestion: 15,
        maxPlayers: 1,
      });
      navigate(`/game/${room.code}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur au lancement');
    } finally {
      setLaunchingCat(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-emerald-300">Bibliothèque thématique</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
            13 Catégories de Football
          </h1>
          <p className="text-sm text-slate-300 mt-1">
            Entraînez-vous sur un thème précis ou ouvrez un salon privé entre amis.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-300 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un thème..."
            className="w-full rounded-xl bg-[#152544] border border-sky-300/20 focus:border-emerald-400 focus:outline-none pl-10 pr-4 py-2.5 text-sm text-white min-h-[44px]"
          />
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-rose-500/15 border border-rose-400/50 px-4 py-3 text-xs text-rose-200">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((cat) => {
          const count = officialQuestions.filter((q) => q.category === cat.id).length;
          const correctInCat = user.stats.categoryCorrect[cat.id] ?? 0;
          const bestScore = user.stats.categoryBestScore[cat.id] ?? 0;
          const emblem = renderCategoryEmblem(cat.id);

          return (
            <article
              key={cat.id}
              className="rounded-2xl bg-[#152544] border border-sky-300/20 p-5 sm:p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 font-mono-nums">
                      <span style={{ color: cat.accentColor }} className="font-semibold">
                        {cat.featuredStat}
                      </span>
                      <span>· {count} questions</span>
                    </div>
                    <h2 className="font-display text-xl font-bold text-white mt-2">{cat.name}</h2>
                  </div>
                  {emblem && <div className="shrink-0">{emblem}</div>}
                </div>

                <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
                  {cat.description}
                </p>

                <p className="text-xs text-slate-400 mt-4 font-mono-nums">
                  {correctInCat} bonnes réponses · Record {bestScore} pts
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-sky-300/15 flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={launchingCat === cat.id}
                  onClick={() => void handleSoloCategory(cat.id, cat.shortName)}
                  className="flex-1 min-h-[44px] rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{launchingCat === cat.id ? 'Lancement...' : 'S’entraîner'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/create?mode=multiplayer&cat=${cat.id}`)}
                  className="min-h-[44px] rounded-xl border border-sky-300/25 hover:border-sky-400 text-white hover:text-sky-300 font-semibold text-xs sm:text-sm px-3.5 flex items-center justify-center gap-1.5 transition-colors"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Salon</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
