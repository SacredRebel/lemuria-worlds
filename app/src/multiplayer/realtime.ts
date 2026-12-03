// Online rooms over Supabase Realtime *private* broadcast channels on Playground's project.
// Private channels are refused by the server unless the signed-in user passes the Realtime
// Authorization policy (docs/design/realtime-rooms-policy.sql, applied only with Paul's approval).
import type {RealtimeChannel} from '@supabase/supabase-js';
import {playground} from '../plugs/playground-auth';

export const realtimeEnabled = import.meta.env.VITE_LEMURIA_REALTIME === 'true';
export function onlineRoomsAvailable(signedIn: boolean): boolean {
  return Boolean(playground && realtimeEnabled && signedIn);
}
const roomName = /^[a-z0-9][a-z0-9:-]{2,62}$/;
export function onlineTopic(room: string): string {
  if (!roomName.test(room)) throw Error('Invalid room');
  return 'lemuria-world:' + room;
}

export type RoomStatus = 'connecting' | 'online' | 'refused' | 'closed';
export function openRealtimeRoom(room: string, onEvent: (payload: unknown) => void, onStatus: (s: RoomStatus) => void) {
  if (!playground) throw Error('Sign in with Playground is not configured');
  const client = playground;
  const channel: RealtimeChannel = client.channel(onlineTopic(room), {config: {private: true, broadcast: {self: false, ack: false}}});
  channel.on('broadcast', {event: 'room'}, ({payload}) => onEvent(payload));
  onStatus('connecting');
  // Send the signed-in user's token to Realtime so the private-channel policy can check it.
  void client.realtime.setAuth().then(() => channel.subscribe((status) => {
    if (status === 'SUBSCRIBED') onStatus('online');
    else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') onStatus('refused');
    else if (status === 'CLOSED') onStatus('closed');
  })).catch(() => onStatus('refused'));
  return {
    send: (payload: unknown) => { void channel.send({type: 'broadcast', event: 'room', payload}); },
    close: () => { void client.removeChannel(channel); },
  };
}
