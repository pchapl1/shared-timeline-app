import { API_HOST } from '@/services/api';

// Live updates use the same server as the API: https becomes wss.
export const WS_BASE_URL =
  process.env.EXPO_PUBLIC_WS_BASE_URL ??
  API_HOST.replace(/^http/, 'ws');

export const WEBSOCKET_CLOSE_CODES = {
  NORMAL: 1000,
  UNAUTHORIZED: 4001,
} as const;

export const WEBSOCKET_RECONNECT_DELAYS = [
  1000,
  2000,
  5000,
  10000,
] as const;