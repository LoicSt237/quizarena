import { repository } from '../prisma/repository';

const ROOM_MAX_INACTIVE_MS = 2 * 60 * 60 * 1000; // 2 hours
const CLEANUP_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes

let cleanupTimer: ReturnType<typeof setInterval> | null = null;

export function startRoomCleanupJob(onPruneRooms?: () => void): void {
  if (cleanupTimer) return;
  cleanupTimer = setInterval(async () => {
    try {
      const removed = await repository.deleteInactiveRooms(ROOM_MAX_INACTIVE_MS);
      if (removed > 0) {
        console.log(`[Cleanup] ${removed} salon(s) inactif(s) supprimé(s).`);
      }
      onPruneRooms?.();
    } catch (err) {
      console.error('[Cleanup Error]', err instanceof Error ? err.message : err);
    }
  }, CLEANUP_INTERVAL_MS);
  cleanupTimer.unref?.();
}
