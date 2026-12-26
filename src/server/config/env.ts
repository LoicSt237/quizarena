import crypto from 'crypto';
import 'dotenv/config';

const ephemeralAccessSecret = crypto.randomBytes(32).toString('hex');
const ephemeralRefreshSecret = crypto.randomBytes(32).toString('hex');

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT || 3000),
  databaseUrl: process.env.DATABASE_URL?.trim() || '',
  appUrl: process.env.APP_URL?.trim() || '',
  corsOrigins: (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET?.trim() || ephemeralAccessSecret,
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET?.trim() || ephemeralRefreshSecret,
  accessTokenTtl: '15m' as const,
  refreshTokenTtlDays: 14,
  refreshCookieName: 'qa_refresh_token',
};
