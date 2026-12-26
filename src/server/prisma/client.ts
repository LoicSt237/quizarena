import { PrismaClient } from '@prisma/client';
import { env } from '../config/env';

let prismaInstance: PrismaClient | null = null;
let mysqlAvailable = false;

export async function initializePrisma(): Promise<{ client: PrismaClient | null; isMySqlConnected: boolean }> {
  if (!env.databaseUrl) {
    mysqlAvailable = false;
    return { client: null, isMySqlConnected: false };
  }

  try {
    if (!prismaInstance) {
      prismaInstance = new PrismaClient({
        log: env.isProduction ? ['error'] : ['warn', 'error'],
      });
    }
    await prismaInstance.$connect();
    await prismaInstance.$queryRaw`SELECT 1`;
    mysqlAvailable = true;
    return { client: prismaInstance, isMySqlConnected: true };
  } catch (err) {
    console.warn('[Prisma] MySQL indisponible, bascule sur le stockage serveur local (.data):', (err as Error).message);
    mysqlAvailable = false;
    return { client: null, isMySqlConnected: false };
  }
}

export function getPrismaClient(): PrismaClient | null {
  return mysqlAvailable ? prismaInstance : null;
}

export function isUsingMySql(): boolean {
  return mysqlAvailable && prismaInstance !== null;
}
