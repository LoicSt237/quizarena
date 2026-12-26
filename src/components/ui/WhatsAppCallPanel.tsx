import React, { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, MessageCircle, PhoneCall, Trash2 } from 'lucide-react';
import { buildWhatsAppShareUrl, normalizeWhatsAppUrl } from '../../utils/whatsapp';

interface WhatsAppCallPanelProps {
  roomCode: string;
  roomName: string;
  inviteUrl: string;
  whatsappLink?: string | null;
  isHost: boolean;
  onSaveLink: (link: string | null) => Promise<void>;
}

export const WhatsAppCallPanel: React.FC<WhatsAppCallPanelProps> = ({
  roomCode,
  roomName,
  inviteUrl,
  whatsappLink,
  isHost,
  onSaveLink,
}) => {
  const [draftLink, setDraftLink] = useState(whatsappLink || '');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  useEffect(() => {
    setDraftLink(whatsappLink || '');
  }, [whatsappLink]);

  const safeCallUrl = whatsappLink ? normalizeWhatsAppUrl(whatsappLink) : null;
  const shareWhatsAppUrl = buildWhatsAppShareUrl(roomName, roomCode, inviteUrl);
  const linkToCopy = safeCallUrl || inviteUrl;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isHost || saving) return;

    const trimmed = draftLink.trim();
    if (trimmed && !normalizeWhatsAppUrl(trimmed)) {
      setFeedback({
        type: 'error',
        text: 'Lien invalide. Utilisez un lien HTTPS WhatsApp officiel (call.whatsapp.com, chat.whatsapp.com ou wa.me).',
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      await onSaveLink(trimmed || null);
      setFeedback({
        type: 'ok',
        text: trimmed ? 'Lien WhatsApp enregistré et partagé au salon.' : 'Lien WhatsApp retiré.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Impossible d’enregistrer le lien WhatsApp.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleClear = async () => {
    if (!isHost || saving) return;
    setSaving(true);
    setFeedback(null);
    try {
      await onSaveLink(null);
      setDraftLink('');
      setFeedback({ type: 'ok', text: 'Lien WhatsApp retiré du salon.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Impossible de retirer le lien.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(linkToCopy);
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 1800);
    } catch {
      setFeedback({
        type: 'error',
        text: 'Copie automatique indisponible sur cet appareil.',
      });
    }
  };

  return (
    <div className="rounded-2xl bg-[#152544] border border-emerald-400/25 p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center text-emerald-300 shrink-0">
            <PhoneCall className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold text-white">
              Appel WhatsApp de groupe
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              {safeCallUrl
                ? 'Accessible uniquement aux joueurs autorisés de ce salon.'
                : isHost
                  ? 'Ajoutez le lien d’appel ou de groupe WhatsApp pour discuter en direct.'
                  : 'En attente du lien WhatsApp configuré par l’hôte.'}
            </p>
          </div>
        </div>
        {safeCallUrl && (
          <span className="text-[11px] font-semibold text-emerald-300 shrink-0">Actif</span>
        )}
      </div>

      {isHost && (
        <form onSubmit={(e) => void handleSave(e)} className="space-y-2">
          <label
            htmlFor="whatsapp-room-link"
            className="block text-[11px] font-semibold text-slate-200"
          >
            Lien d’invitation WhatsApp (appel ou groupe)
          </label>
          <div className="flex gap-2">
            <input
              id="whatsapp-room-link"
              type="url"
              maxLength={320}
              value={draftLink}
              onChange={(e) => {
                setDraftLink(e.target.value);
                if (feedback) setFeedback(null);
              }}
              placeholder="https://call.whatsapp.com/..."
              className="flex-1 min-w-0 rounded-xl bg-[#0d1930] border border-sky-300/20 focus:border-emerald-400 focus:outline-none px-3 py-2 text-xs text-white min-h-[42px]"
            />
            <button
              type="submit"
              disabled={saving}
              className="min-h-[42px] rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 text-slate-950 font-bold text-xs px-3.5 transition-colors whitespace-nowrap shrink-0"
            >
              {saving ? 'Envoi...' : 'Enregistrer'}
            </button>
            {safeCallUrl && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleClear()}
                aria-label="Retirer le lien WhatsApp"
                className="min-h-[42px] min-w-[42px] rounded-xl bg-[#0d1930] border border-sky-300/20 hover:border-rose-400/60 text-slate-300 hover:text-rose-300 flex items-center justify-center transition-colors shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>
      )}

      {feedback && (
        <p
          className={`text-xs rounded-lg px-3 py-2 border ${
            feedback.type === 'ok'
              ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
              : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
          }`}
        >
          {feedback.text}
        </p>
      )}

      <div className="space-y-2">
        {safeCallUrl ? (
          <a
            href={safeCallUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[44px] rounded-xl bg-[#25D366] hover:bg-[#1fb858] text-slate-950 font-bold text-xs sm:text-sm px-4 py-2.5 flex items-center justify-center gap-2 transition-colors"
          >
            <PhoneCall className="w-4 h-4 shrink-0" />
            <span>Rejoindre l’appel WhatsApp</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>
        ) : (
          <button
            type="button"
            disabled
            className="w-full min-h-[44px] rounded-xl bg-[#0d1930] border border-slate-700 text-slate-400 font-semibold text-xs sm:text-sm px-4 py-2.5 flex items-center justify-center gap-2 cursor-not-allowed"
          >
            <PhoneCall className="w-4 h-4 shrink-0" />
            <span>Rejoindre l’appel WhatsApp</span>
          </button>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <a
            href={shareWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[42px] rounded-xl bg-[#1c3158] hover:bg-emerald-400/20 border border-sky-300/20 hover:border-emerald-400/50 text-white text-xs font-semibold px-3 py-2 flex items-center justify-center gap-1.5 transition-colors text-center"
          >
            <MessageCircle className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>Partager sur WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={() => void handleCopyInvite()}
            className="min-h-[42px] rounded-xl bg-[#1c3158] hover:bg-sky-500/20 border border-sky-300/20 hover:border-sky-400/50 text-white text-xs font-semibold px-3 py-2 flex items-center justify-center gap-1.5 transition-colors"
          >
            {copiedInvite ? (
              <>
                <Check className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>Lien copié !</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-sky-300 shrink-0" />
                <span>Copier le lien d’invitation</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
