import {NavLink} from 'react-router-dom';
import {Globe,UserRound,Leaf,Orbit,Network,Wallet,ShieldCheck,Settings} from 'lucide-react';
import {Sheet,SheetContent,SheetHeader,SheetTitle,SheetDescription} from '../shared/ui/sheet';
import {useIdentity} from '../plugs/identity';
import {FINANCE_PAGES} from '../shared/flags';
import {destinations} from '../shared/navigation';
const icons={globe:Globe,user:UserRound,leaf:Leaf,worlds:Orbit,projects:Network,wallet:Wallet,shield:ShieldCheck,settings:Settings};
export default function MenuDrawer({isOpen,onClose}:{isOpen:boolean;onClose:()=>void}){
 const {role,profile}=useIdentity();
 return <Sheet open={isOpen} onOpenChange={v=>{if(!v)onClose()}}><SheetContent side="left" className="z-[100] w-[min(90vw,340px)] overflow-y-auto p-5"><SheetHeader className="pr-5 text-left"><SheetTitle className="text-2xl">Playground</SheetTitle><SheetDescription>{profile?.display_name?'Welcome, '+profile.display_name:'One world. Many ways to contribute.'}</SheetDescription></SheetHeader><nav aria-label="Primary destinations" className="mt-6 space-y-1">{destinations(role,FINANCE_PAGES).map(item=>{const Icon=icons[item.icon];return <NavLink key={item.path} end={item.path==='/'} to={item.path} onClick={onClose} className={({isActive})=>'flex min-h-14 items-center gap-3 rounded-xl p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring '+(isActive?'bg-primary text-primary-foreground':'hover:bg-accent')}><Icon className="h-5 w-5 shrink-0" aria-hidden/><span className="min-w-0"><span className="block font-semibold">{item.label}</span><span className="block text-xs opacity-80">{item.detail}</span></span></NavLink>})}</nav><NavLink to="/help" onClick={onClose} className="mt-4 block rounded-lg p-3 text-sm underline focus-visible:ring-2 focus-visible:ring-ring">Help and safety</NavLink></SheetContent></Sheet>
}
