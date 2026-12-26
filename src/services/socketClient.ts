import { io, type Socket } from 'socket.io-client';
import { getAccessToken, refreshAccessToken } from './apiClient';

const SOCKET_BASE_URL = (import.meta.env.VITE_SOCKET_URL || '').replace(/\/$/, '');

let socketInstance: Socket | null = null;

export function getSocket(): Socket {
  if (socketInstance) return socketInstance;

  socketInstance = io(SOCKET_BASE_URL || undefined, {
    autoConnect: false,
    withCredentials: true,
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 800,
    reconnectionDelayMax: 4000,
    auth: (cb) => {
      cb({ token: getAccessToken() || '' });
    },
  });

  socketInstance.on('connect_error', async (err) => {
    const msg = err?.message?.toLowerCase() || '';
    if (msg.includes('expir') || msg.includes('invalide') || msg.includes('requise')) {
      const nextToken = await refreshAccessToken();
      if (nextToken && socketInstance && !socketInstance.connected) {
        socketInstance.connect();
      }
    }
  });

  return socketInstance;
}

export async function ensureSocketConnected(): Promise<Socket> {
  const socket = getSocket();
  if (socket.connected) return socket;

  if (!getAccessToken()) {
    await refreshAccessToken();
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    const timeout = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        cleanup();
        reject(new Error('Délai de connexion Socket.IO dépassé'));
      }
    }, 8000);

    const onConnect = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timeout);
        cleanup();
        resolve(socket);
      }
    };

    const onError = (err: Error) => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timeout);
        cleanup();
        reject(err);
      }
    };

    const cleanup = () => {
      socket.off('connect', onConnect);
      socket.off('connect_error', onError);
    };

    socket.on('connect', onConnect);
    socket.on('connect_error', onError);
    socket.connect();
  });
}

export function disconnectSocket(): void {
  if (socketInstance) {
    socketInstance.disconnect();
  }
}
