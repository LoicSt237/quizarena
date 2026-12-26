import React, { useEffect, useState } from 'react';
import { Download, RefreshCw, Smartphone, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
          compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Installer l’app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-lg border border-sky-300/25 bg-[#1c3158] text-slate-100 hover:bg-[#243d6b] transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
            compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'
          }`}
        >
          <Smartphone className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Installer iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl bg-[#152544] border border-sky-300/20 p-6 shadow-2xl">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-display text-lg font-bold text-white">
                  Installer sur iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-[#1c3158]"
                  aria-label="Fermer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm text-slate-300">
                <li>1. Touchez le bouton <strong className="text-white">Partager</strong> dans la barre Safari.</li>
                <li>2. Faites défiler et sélectionnez <strong className="text-white">Sur l’écran d’accueil</strong>.</li>
                <li>3. Confirmez pour lancer QuizArena Football en plein écran.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors"
              >
                Compris
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [updateHandler, setUpdateHandler] = useState<((reloadPage?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    const onSwUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<(reloadPage?: boolean) => Promise<void>>;
      if (typeof customEvent.detail === 'function') {
        setUpdateHandler(() => customEvent.detail);
      }
    };
    window.addEventListener('quizarena-sw-update', onSwUpdate);
    return () => window.removeEventListener('quizarena-sw-update', onSwUpdate);
  }, []);

  return (
    <>
      {!isOnline && (
        <div className="fixed bottom-20 md:bottom-5 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2.5 text-xs font-semibold text-white shadow-lg border border-amber-300/40">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>Hors ligne — Multijoueur en ligne indisponible</span>
        </div>
      )}

      {updateHandler && (
        <div className="fixed bottom-20 md:bottom-5 right-4 z-50 flex items-center gap-3 rounded-xl bg-[#152544] border border-emerald-400/50 px-4 py-2.5 text-xs text-white shadow-xl">
          <span>Nouvelle version prête</span>
          <button
            type="button"
            onClick={() => void updateHandler(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold px-3 py-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Mettre à jour</span>
          </button>
          <button
            type="button"
            onClick={() => setUpdateHandler(null)}
            className="text-slate-300 hover:text-white"
            aria-label="Ignorer la mise à jour"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </>
  );
};
