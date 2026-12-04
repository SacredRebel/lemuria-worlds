// Online capability gate for the restored Playground RPC transport. No raw room broadcasts.
// Keep disabled until the exact forward migration and independent authenticated acceptance pass.
import {playground} from '../plugs/playground-auth';
export const realtimeEnabled = import.meta.env.VITE_SOCIAL_WORLD_BETA === 'true';
export function onlineRoomsAvailable(signedIn: boolean): boolean {
  return Boolean(playground && realtimeEnabled && signedIn);
}
