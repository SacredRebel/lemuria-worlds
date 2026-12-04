// Mission records belong to Playground's missions engine; Lemuria Worlds does not read them directly yet.
import {useIdentity} from '../plugs/identity';
export type MissionRecord = {instanceId: string; mission: {id: string; version: number}; state: string};
export function useProjectMissionRecords(): {records: {uid: string; items: MissionRecord[]; partial: boolean} | null; error: boolean; signedIn: boolean} {
  const {session} = useIdentity();
  return {records: null, error: false, signedIn: Boolean(session)};
}
