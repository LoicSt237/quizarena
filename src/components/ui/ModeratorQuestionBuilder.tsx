import React, { useState } from 'react';
import { Check, Edit3, Plus, Sparkles, Trash2 } from 'lucide-react';
import { FOOTBALL_CATEGORIES } from '../../data/categories';
import { customQuestionsApi } from '../../services/arenaApi';
import { CategoryId, Difficulty, Question } from '../../types/game';

interface ModeratorQuestionBuilderProps {
  questions: Question[];
  onChange: (updated: Question[]) => void;
  selectedIds?: string[];
  onToggleSelect?: (id: string) => void;
  authorName: string;
  compact?: boolean;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

const SAMPLE_MOD_QUESTIONS: Array<Omit<Question, 'id' | 'isCustom'>> = [
  {
    category: 'football-camerounais',
    difficulty: 'moyen',
    prompt: 'Quel gardien camerounais a brillé en Coupe du monde 1990 avec ses sorties spectaculaires ?',
    options: ['Thomas N’Kono', 'Joseph-Antoine Bell', 'Jacques Songo’o', 'Carlos Kameni'],
    correctIndex: 0,
    explanation: 'Thomas N’Kono a inspiré toute une génération, y compris Gianluigi Buffon.',
  },
  {
    category: 'ligue-des-champions',
    difficulty: 'facile',
    prompt: 'Quel club a remporté la Ligue des champions 2024 à Wembley ?',
    options: ['Borussia Dortmund', 'Real Madrid', 'Manchester City', 'Bayern Munich'],
    correctIndex: 1,
    explanation: 'Le Real Madrid a battu le Borussia Dortmund 2-0 grâce à Carvajal et Vinícius Jr.',
  },
  {
    category: 'can-selections',
    difficulty: 'moyen',
    prompt: 'Quel sélectionneur a mené la Côte d’Ivoire au sacre lors de la CAN 2023 ?',
    options: ['Hervé Renard', 'Emerse Faé', 'Aliou Cissé', 'Walid Regragui'],
    correctIndex: 1,
    explanation: 'Nommé en cours de tournoi, Emerse Faé a conduit les Éléphants jusqu’au trophée.',
  },
];

export const ModeratorQuestionBuilder: React.FC<ModeratorQuestionBuilderProps> = ({
  questions,
  onChange,
  selectedIds,
  onToggleSelect,
  authorName,
  compact = false,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [options, setOptions] = useState<[string, string, string, string]>(['', '', '', '']);
  const [correctIndex, setCorrectIndex] = useState<0 | 1 | 2 | 3>(0);
  const [category, setCategory] = useState<CategoryId>('clubs');
  const [difficulty, setDifficulty] = useState<Difficulty>('moyen');
  const [explanation, setExplanation] = useState('');
  const [formError, setFormError] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setPrompt('');
    setOptions(['', '', '', '']);
    setCorrectIndex(0);
    setCategory('clubs');
    setDifficulty('moyen');
    setExplanation('');
    setFormError('');
  };

  const handleEdit = (q: Question) => {
    setEditingId(q.id);
    setPrompt(q.prompt);
    setOptions([...q.options] as [string, string, string, string]);
    setCorrectIndex(q.correctIndex);
    setCategory(q.category);
    setDifficulty(q.difficulty);
    setExplanation(q.explanation);
    setFormError('');
  };

  const handleOptionChange = (idx: 0 | 1 | 2 | 3, value: string) => {
    setOptions((prev) => {
      const next = [...prev] as [string, string, string, string];
      next[idx] = value;
      return next;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanPrompt = prompt.trim();
    const cleanOptions = options.map((o) => o.trim()) as [string, string, string, string];

    if (cleanPrompt.length < 8) {
      setFormError('Rédigez une question d’au moins 8 caractères.');
      return;
    }
    if (cleanOptions.some((o) => o.length === 0)) {
      setFormError('Remplissez les 4 choix de réponse (A, B, C et D).');
      return;
    }

    try {
      const saved = await customQuestionsApi.saveQuestion({
        id: editingId ?? undefined,
        prompt: cleanPrompt,
        options: cleanOptions,
        correctIndex,
        category,
        difficulty,
        explanation:
          explanation.trim() ||
          `Bonne réponse définie par le modérateur (${authorName}) : ${cleanOptions[correctIndex]}.`,
        authorName,
      });

      const all = await customQuestionsApi.getAll();
      onChange(all);
      if (onToggleSelect && !editingId && selectedIds && !selectedIds.includes(saved.id)) {
        onToggleSelect(saved.id);
      }
      resetForm();
    } catch (err) {
      setFormError((err as Error).message || 'Impossible d’enregistrer cette question.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await customQuestionsApi.deleteQuestion(id);
      const next = await customQuestionsApi.getAll();
      onChange(next);
      if (editingId === id) resetForm();
    } catch (err) {
      setFormError((err as Error).message || 'Impossible de supprimer cette question.');
    }
  };

  const handleSeedExamples = async () => {
    try {
      for (const sample of SAMPLE_MOD_QUESTIONS) {
        const created = await customQuestionsApi.saveQuestion({
          ...sample,
          authorName,
        });
        if (onToggleSelect && selectedIds && !selectedIds.includes(created.id)) {
          onToggleSelect(created.id);
        }
      }
      const all = await customQuestionsApi.getAll();
      onChange(all);
    } catch (err) {
      setFormError((err as Error).message || 'Erreur lors du chargement des exemples.');
    }
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleSave}
        className="rounded-2xl bg-[#0d1930] border border-sky-300/20 p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base sm:text-lg font-bold text-white">
              {editingId ? 'Modifier la question' : 'Nouvelle question du modérateur'}
            </h3>
            <p className="text-xs text-slate-300">
              Saisissez votre question, ses 4 réponses et cochez la bonne réponse.
            </p>
          </div>
          {questions.length === 0 && (
            <button
              type="button"
              onClick={handleSeedExamples}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1c3158] hover:bg-sky-500 hover:text-slate-950 text-sky-200 text-xs font-semibold px-3 py-2 min-h-[38px] transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Charger 3 exemples</span>
            </button>
          )}
        </div>

        {formError && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-400/50 px-3.5 py-2.5 text-xs text-rose-200">
            {formError}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-200 mb-1.5">
            Intitulé de la question
          </label>
          <textarea
            rows={2}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ex: Quel club camerounais a remporté 3 Ligues des champions africaines ?"
            className="w-full rounded-xl bg-[#152544] border border-sky-300/20 focus:border-emerald-400 focus:outline-none px-3.5 py-2.5 text-sm text-white resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {([0, 1, 2, 3] as const).map((idx) => {
            const isCorrect = correctIndex === idx;
            return (
              <div
                key={idx}
                className={`rounded-xl border p-2.5 transition-colors ${
                  isCorrect
                    ? 'bg-emerald-500/15 border-emerald-400/70'
                    : 'bg-[#152544] border-sky-300/20'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-mono-nums font-bold text-sky-200">
                    Choix {OPTION_LETTERS[idx]}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCorrectIndex(idx)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                      isCorrect
                        ? 'bg-emerald-400 text-slate-950'
                        : 'bg-[#0d1930] text-slate-300 hover:text-white'
                    }`}
                  >
                    <Check className="w-3 h-3" />
                    <span>{isCorrect ? 'Bonne réponse' : 'Marquer juste'}</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={options[idx]}
                  onChange={(e) => handleOptionChange(idx, e.target.value)}
                  placeholder={`Réponse ${OPTION_LETTERS[idx]}`}
                  className="w-full rounded-lg bg-[#0d1930] border border-sky-300/15 focus:border-emerald-400 focus:outline-none px-3 py-2 text-xs sm:text-sm text-white min-h-[40px]"
                />
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-200 mb-1.5">Catégorie</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CategoryId)}
              className="w-full rounded-xl bg-[#152544] border border-sky-300/20 focus:border-emerald-400 focus:outline-none px-3 py-2.5 text-xs sm:text-sm text-white min-h-[42px]"
            >
              {FOOTBALL_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-200 mb-1.5">Difficulté</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Difficulty)}
              className="w-full rounded-xl bg-[#152544] border border-sky-300/20 focus:border-emerald-400 focus:outline-none px-3 py-2.5 text-xs sm:text-sm text-white min-h-[42px]"
            >
              <option value="facile">Facile</option>
              <option value="moyen">Moyen</option>
              <option value="difficile">Difficile</option>
              <option value="expert">Expert</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-200 mb-1.5">
            Explication affichée après la question (optionnel)
          </label>
          <input
            type="text"
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="Anecdote ou explication de la bonne réponse..."
            className="w-full rounded-xl bg-[#152544] border border-sky-300/20 focus:border-emerald-400 focus:outline-none px-3.5 py-2.5 text-xs sm:text-sm text-white min-h-[42px]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="submit"
            className="min-h-[44px] rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs sm:text-sm px-4 py-2.5 flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{editingId ? 'Mettre à jour la question' : 'Ajouter cette question'}</span>
          </button>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="min-h-[44px] rounded-xl border border-sky-300/25 text-slate-200 hover:text-white text-xs sm:text-sm font-semibold px-4 py-2.5"
            >
              Annuler
            </button>
          )}
        </div>
      </form>

      {/* Saved Custom Questions List */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs sm:text-sm font-display font-bold text-white">
            Questions créées ({questions.length})
          </p>
          {questions.length > 0 && selectedIds && (
            <span className="text-xs font-mono-nums text-emerald-300">
              {selectedIds.length} sélectionnée{selectedIds.length > 1 ? 's' : ''} pour ce défi
            </span>
          )}
        </div>

        {questions.length === 0 ? (
          <p className="rounded-xl bg-[#0d1930] border border-sky-300/15 p-4 text-xs text-slate-300">
            Aucune question personnalisée enregistrée pour le moment. Utilisez le formulaire ci-dessus pour créer votre propre quiz.
          </p>
        ) : (
          <div className={`space-y-2.5 ${compact ? 'max-h-72 overflow-y-auto pr-1' : ''}`}>
            {questions.map((q, idx) => {
              const isSelected = selectedIds ? selectedIds.includes(q.id) : true;
              const catName =
                FOOTBALL_CATEGORIES.find((c) => c.id === q.category)?.shortName || q.category;
              return (
                <div
                  key={q.id}
                  className={`rounded-xl border p-3.5 flex items-start justify-between gap-3 transition-colors ${
                    isSelected
                      ? 'bg-[#0d1930] border-emerald-400/45'
                      : 'bg-[#0d1930]/60 border-sky-300/15 opacity-75'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    {onToggleSelect && (
                      <button
                        type="button"
                        onClick={() => onToggleSelect(q.id)}
                        className={`mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-emerald-400 text-slate-950'
                            : 'bg-[#152544] border border-slate-500 text-transparent'
                        }`}
                        aria-label="Inclure cette question"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </button>
                    )}

                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-slate-300 font-mono-nums">
                        Q{idx + 1} · {catName} · {q.difficulty}
                      </p>
                      <p className="text-sm font-semibold text-white mt-0.5 leading-snug">
                        {q.prompt}
                      </p>
                      <p className="text-xs text-emerald-300 mt-1">
                        Bonne réponse ({OPTION_LETTERS[q.correctIndex]}) :{' '}
                        {q.options[q.correctIndex]}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEdit(q)}
                      className="min-h-[38px] min-w-[38px] rounded-lg bg-[#152544] hover:bg-sky-500 hover:text-slate-950 text-slate-200 flex items-center justify-center transition-colors"
                      aria-label="Modifier"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(q.id)}
                      className="min-h-[38px] min-w-[38px] rounded-lg bg-[#152544] hover:bg-rose-500 text-slate-200 hover:text-white flex items-center justify-center transition-colors"
                      aria-label="Supprimer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
