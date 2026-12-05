// Online multiplayer gate. Online rooms need BOTH the deployment flag AND a recorded shared security
// acceptance (community/online-acceptance.json). Setting VITE_SOCIAL_WORLD_BETA alone cannot turn
// online rooms on. Pure and unit-tested.
import acceptance from '../../../community/online-acceptance.json';

export type Acceptance = {accepted: boolean; required: string[]; evidence: string | null; approvedBy: string | null; approvedAt: string | null; migration: string | null};
export const REQUIRED_CHECKS = ['two-independent-authenticated-accounts', 'unauthorized-outsider-denied', 'room-membership-enforced', 'server-owned-identity', 'access-revocation-while-connected', 'message-privacy', 'rate-limits', 'account-isolation', 'reconnect-room-switch-logout'];

/** Accepted only when every required check is listed and evidence, approver, date and migration are recorded. */
export function acceptancePassed(a: Partial<Acceptance> | null | undefined): boolean {
  if (!a || a.accepted !== true) return false;
  if (!Array.isArray(a.required) || !REQUIRED_CHECKS.every(c => a.required!.includes(c))) return false;
  if (typeof a.evidence !== 'string' || !/^https:\/\/github\.com\/SacredRebel\//.test(a.evidence)) return false;
  if (typeof a.approvedBy !== 'string' || !a.approvedBy.trim() || typeof a.approvedAt !== 'string' || Number.isNaN(Date.parse(a.approvedAt))) return false;
  return typeof a.migration === 'string' && /^[0-9a-f]{40}$/.test(a.migration);
}

export function onlineAllowed(flag: string | undefined, configured: boolean, signedIn: boolean, record: Partial<Acceptance> | null = acceptance as Partial<Acceptance>): boolean {
  return flag === 'true' && configured && signedIn && acceptancePassed(record);
}

export const onlineAcceptance = acceptance as Partial<Acceptance>;
export function onlineStatusText(flag: string | undefined, configured: boolean, signedIn: boolean): string {
  if (!acceptancePassed(onlineAcceptance)) return 'Online rooms are off until shared security acceptance passes. Solo exploration and the same-browser preview work now.';
  if (flag !== 'true') return 'Online rooms are not enabled for this deployment.';
  if (!configured) return 'Sign in with Playground is not configured for this deployment.';
  if (!signedIn) return 'Sign in with Playground and receive room access to join online rooms.';
  return 'Online rooms available to members with room access.';
}

/** Microphone access is only available in an explicitly enabled loopback test build. */
export function localVoiceAllowed(hostname:string, flag:string|undefined):boolean {
  return flag==='true' && ['localhost','127.0.0.1','[::1]'].includes(hostname);
}
