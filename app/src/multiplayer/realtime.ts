// Online capability gate for the restored Playground RPC transport. No raw room broadcasts.
// Disabled until the exact forward migration and independent authenticated acceptance pass AND are
// recorded in community/online-acceptance.json (see online-gate.ts).
import {playground} from '../plugs/playground-auth';
import {onlineAllowed, onlineStatusText} from './online-gate';
const flag = import.meta.env.VITE_SOCIAL_WORLD_BETA as string | undefined;
export const realtimeEnabled = onlineAllowed(flag, Boolean(playground), true);
export function onlineRoomsAvailable(signedIn: boolean): boolean {
  return onlineAllowed(flag, Boolean(playground), signedIn);
}
export function onlineRoomsStatus(signedIn: boolean): string {
  return onlineStatusText(flag, Boolean(playground), signedIn);
}
