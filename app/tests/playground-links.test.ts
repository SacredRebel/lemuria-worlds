import {describe,it,expect} from 'vitest';
import {backFromPlayground,leaveForPlayground,playgroundUrl} from '../src/plugs/playground-links';
import {isWorldInputPaused,setLocalWorldInputPaused} from '../src/plugs/world-input';
import {playgroundHome} from '../src/plugs/missions';
describe('what lives on Playground',()=>{
 it('is one plain link away: no session, token or name goes along',()=>{
  expect(playgroundUrl('character','https://playground.example')).toBe('https://playground.example/avatar');
  expect(playgroundUrl('wallet','https://playground.example')).toBe('https://playground.example/wallet');
  for(const p of ['character','wallet','account'] as const)expect(new URL(playgroundUrl(p)).search+new URL(playgroundUrl(p)).hash).toBe('');
 });
 it('falls back to the live Playground address, not the old one',()=>{expect(playgroundHome).not.toContain('kappa-orpin')});
 it('reads the character again only after a visit that began here',()=>{
  expect(backFromPlayground(true)).toBe(false);leaveForPlayground();expect(backFromPlayground(false)).toBe(false);expect(backFromPlayground(true)).toBe(true);expect(backFromPlayground(true)).toBe(false);
 });
 it('pauses walking while the menu is open and resumes on close',()=>{
  expect(isWorldInputPaused()).toBe(false);
  setLocalWorldInputPaused(true);expect(isWorldInputPaused()).toBe(true);
  setLocalWorldInputPaused(false);expect(isWorldInputPaused()).toBe(false);
 });
});
