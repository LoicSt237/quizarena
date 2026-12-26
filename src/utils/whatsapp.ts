const ALLOWED_WHATSAPP_HOSTS = new Set([
  'call.whatsapp.com',
  'chat.whatsapp.com',
  'wa.me',
  'api.whatsapp.com',
]);

/**
 * Validates that a user-supplied URL is a safe HTTPS WhatsApp link.
 * Rejects javascript:, data:, http:, and non-WhatsApp hosts.
 */
export function normalizeWhatsAppUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.length > 320) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (!ALLOWED_WHATSAPP_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    if (parsed.username || parsed.password) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function isValidWhatsAppUrl(raw: string): boolean {
  return normalizeWhatsAppUrl(raw) !== null;
}

export function buildWhatsAppShareUrl(roomName: string, roomCode: string, inviteUrl: string): string {
  const text = `Rejoins mon salon "${roomName}" sur QuizArena Football !\nCode : ${roomCode}\nLien : ${inviteUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
