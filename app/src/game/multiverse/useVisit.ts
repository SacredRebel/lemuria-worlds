// One visit to a fantasy world: whose it is, the storage it writes to, and when it has to begin again.
import {useEffect,useMemo,useState} from 'react';
import {useIdentity} from '../../plugs/identity';
import {useAccountSave} from '../../plugs/account-save';
import {worldEpoch,worldStore,type Passport,type WorldStore} from './passport';
const device=()=>{try{return localStorage}catch{return null}};
export type Visit={scope:string;account:boolean;store:WorldStore|null;/** Changes when the world must start again: another account, a journey started over, or progress brought from another device. */key:string};
/** Null while it is not yet known who is playing: nobody's save is opened before that. */
export function useVisit(passport:Passport):Visit|null{
 const {session,loading}=useIdentity(),{revision}=useAccountSave(),scope=session?.user.id??'guest',epoch=worldEpoch(device(),passport.id,scope),[turn,setTurn]=useState(0);
 const store=useMemo(()=>worldStore(device(),scope,passport),[scope,epoch,passport,turn]);// eslint-disable-line react-hooks/exhaustive-deps -- a new epoch or turn is a new visit
 useEffect(()=>{if(store?.behind())setTurn(t=>t+1)},[revision,store]);
 return loading?null:{scope,account:scope!=='guest',store,key:[passport.id,scope,epoch,turn].join(':')};
}
