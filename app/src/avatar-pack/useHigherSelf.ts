import {normalizeStyle,readStyle,styleKey} from './avatar-style';
import {useEffect,useState} from 'react';
import {useIdentity} from '../plugs/identity';
import {backend} from '../shared/client';
import {useCharacterRevision} from '../plugs/playground-links';
import {defaultSelf,readPreview,STORAGE,validateSelf,type HigherSelf} from './higher-self';
export function useHigherSelf(){
 const {session}=useIdentity();const uid=session?.user.id;const saved=useCharacterRevision();const [value,setValue]=useState<HigherSelf>(()=>backend?defaultSelf:readPreview());const [loading,setLoading]=useState(Boolean(backend&&uid));const [error,setError]=useState('');
 useEffect(()=>{let active=true;setError('');if(!backend){setValue(readPreview());return}setValue(defaultSelf);if(!uid){setLoading(false);return}setLoading(true);backend.from('higher_selves').select('name,skin,outfit,hair,path').eq('user_id',uid).maybeSingle().then(({data,error})=>{if(!active)return;if(error)setError(error.message);else if(data&&validateSelf(data as HigherSelf))setValue({...data as HigherSelf,style:readStyle(uid)});setLoading(false)});return()=>{active=false}},[uid,saved]);
 async function save(next:HigherSelf){const clean={...next,name:next.name.trim(),style:normalizeStyle(next.style)};if(!validateSelf(clean))throw Error('Enter a name and valid colors.');if(!backend){localStorage.setItem(STORAGE,JSON.stringify(clean));setValue(clean);return}if(!uid)throw Error('Sign in to save your Higher Self.');const {style,...accountFields}=clean;const {error}=await backend.from('higher_selves').upsert({user_id:uid,...accountFields});if(error)throw Error(error.message);try{localStorage.setItem(styleKey(uid),JSON.stringify(style))}catch{setValue(clean);throw Error('Account details saved; device appearance storage unavailable.')}setValue(clean)}
 return {value,setValue,loading,error,save,connected:Boolean(backend),signedIn:Boolean(uid)}
}
