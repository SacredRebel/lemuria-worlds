import {expect,it} from 'vitest';
import {home,LINES,MOST_ADDRESSES,Porch,WORLDS} from '../src/porch';
const w=(n:number)=>'world-'+n;
it('B6: invented worlds from one address end before a room is made; others are not touched by it',()=>{
 const p=new Porch();let made=0;for(let i=0;i<500;i++)if(p.may('1.2.3.4',w(i),1000+i))made++;expect(made).toBe(WORLDS);expect(p.may('1.2.3.4',w(0),2000),'a world they are in stays open to them').toBe(true);expect(p.may('5.6.7.8',w(900),2000)).toBe(true);expect(p.may('1.2.3.4',w(901),40_000),'and after a while another one').toBe(true)});
it('fifty friends under one roof come into one world, and an endless knocking is not answered',()=>{const p=new Porch();for(let i=0;i<50;i++)expect(p.may('1.2.3.4',w(1),1000)).toBe(true);let n=0;for(let i=0;i<LINES*2;i++)if(p.may('9.9.9.9',w(1),1000))n++;expect(n).toBe(LINES)});
it('a block of IPv6 addresses is one home',()=>{expect(home('2001:db8:1:2:3:4:5:6')).toBe(home('2001:0db8:1:2::9'));expect(home('2001:db8:1:3::1')).not.toBe(home('2001:db8:1:2::1'));expect(home('::ffff:1.2.3.4')).toBe('1.2.3.4');const p=new Porch();let n=0;for(let i=0;i<200;i++)if(p.may('2001:db8:1:2::'+i.toString(16),w(i),1000))n++;expect(n).toBe(WORLDS)});
it('it remembers a limited number of addresses',()=>{const p=new Porch();for(let i=0;i<MOST_ADDRESSES+50;i++)p.may('a'+i,w(1),1000);expect((p as unknown as {guests:Map<string,unknown>}).guests.size).toBe(MOST_ADDRESSES)});
