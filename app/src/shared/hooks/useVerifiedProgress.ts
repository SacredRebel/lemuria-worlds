// Verified progress is Playground's. Until the missions plug exposes a read endpoint for a community,
// Lemuria Worlds shows no verified numbers rather than inventing any.
import {useIdentity} from '../../plugs/identity';
export type Progress = {verifiedXp: number; rank: string; badges: string[]; completedCount: number; activeCount: number};
export type VerifiedProgress = Progress & {skills: Record<string, number>; streak: number; distinctDays: number};
export function useVerifiedProgress(): {data: VerifiedProgress | null; error: string; connected: boolean; signedIn: boolean} {
  const {session} = useIdentity();
  return {data: null, error: '', connected: false, signedIn: Boolean(session)};
}
