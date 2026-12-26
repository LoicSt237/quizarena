const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

let memoryAccessToken: string | null = null;
let refreshInFlight: Promise<string | null> | null = null;

export class ApiClientError extends Error {
  public readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'ApiClientError';
  }
}

export function setAccessToken(token: string | null): void {
  memoryAccessToken = token;
}

export function getAccessToken(): string | null {
  return memoryAccessToken;
}

export async function refreshAccessToken(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'QuizArena',
        },
      });
      if (!res.ok) {
        memoryAccessToken = null;
        return null;
      }
      const data = (await res.json()) as { accessToken?: string };
      memoryAccessToken = data.accessToken || null;
      return memoryAccessToken;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { skipAuthRefresh?: boolean } = {},
): Promise<T> {
  const { skipAuthRefresh, headers, ...rest } = options;

  const buildHeaders = (token: string | null): HeadersInit => ({
    'Content-Type': 'application/json',
    'X-Requested-With': 'QuizArena',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(headers || {}),
  });

  const url = `${API_BASE_URL}${path}`;
  let response = await fetch(url, {
    ...rest,
    credentials: 'include',
    headers: buildHeaders(memoryAccessToken),
  });

  if (response.status === 401 && !skipAuthRefresh) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      response = await fetch(url, {
        ...rest,
        credentials: 'include',
        headers: buildHeaders(newToken),
      });
    }
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const payload = isJson ? await response.json().catch(() => ({})) : {};

  if (!response.ok) {
    const msg =
      typeof (payload as { error?: string }).error === 'string'
        ? (payload as { error: string }).error
        : `Erreur réseau (${response.status})`;
    throw new ApiClientError(response.status, msg);
  }

  if (response.status !== 204 && !isJson) {
    throw new ApiClientError(response.status, 'Réponse serveur invalide (JSON attendu)');
  }

  return payload as T;
}
