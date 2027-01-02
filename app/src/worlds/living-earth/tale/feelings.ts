// How each line of the story feels, kept beside the words (talk.ts) and not in them. A line without a feeling is said with the
// friendly face that everyone talks with.
import type {Mood} from '../../../avatar-pack/moods';
import type {PersonId} from './places';
const LINES:Record<Mood,string>={
 happy:'ar-hello ar-h4 ar-wren ar-w1 ar-i1 ar-evening ar-e1 ar-e2 ar-cass ar-n4 ar-a2 ar-t2 o-1c o-s3 o-s4 o-v2 o-f1 o-l1 o-long i-1a i-4 i-c2 i-soil w-1b w-street w-street2 w-s2 w-k1 w-m1 w-market w-court w-table w-t1 w-many2 w-o3 w-e1 k-1a k-hand k-earth2 k-l2 k-t1 t-3 t-c1 t-creek s-1b s-t1 s-t2 s-hello m-hello m-1b m-3 m-s1 m-u1 m-t1 a-3 a-h3 a-w1 a-e1 a-e2 k-d1 i-company i-c1',
 surprised:'ar-w2 ar-c1 ar-nerin o-hello o-song i-oak w-hello w-kind w-d1 k-earth s-breath s-still m-1a m-seeds2 i-b1 i-cover2 w-s1 a-hello o-refuge',
 worried:'ar-c2 o-dry o-d1 i-dry i-d2 w-dry t-1a t-1b i-o1 w-many s-host i-2 w-evening',
 thoughtful:'ar-h1 ar-h3 ar-n1 ar-n2 ar-after ar-a1 ar-a3 ar-whole ar-w8 o-1a o-1b o-3 o-s1 o-s2 o-v1 o-seven o-choose o-c3 o-far i-1b i-3 i-m1 i-m2 i-o2 w-2 w-3 w-oak k-2 k-3 k-3b k-l1 k-lights k-t2 t-rain t-rain2 s-1a s-2 s-3 s-sky s-h1 m-2 m-mind m-seeds m-t2 a-1a a-1b a-2 a-3b a-shelter a-hill a-o1 a-eight',
 stern:'ar-h2 ar-idris ar-i2 ar-n3 ar-tamsin ar-t1 ar-w9 o-c1 i-hello i-cover w-1a k-hello t-hello t-reeds o-r1 a-wall a-h1 a-h2 i-d1',
 sad:'o-2 o-3b o-g1 o-g2 o-c2 s-host2 a-oak a-o2 w-o1',
};
export const FEELS:ReadonlyMap<string,Mood>=new Map((Object.entries(LINES) as [Mood,string][]).flatMap(([m,l])=>l.split(' ').map(n=>[n,m] as const)));
/** The feeling of a line by the name of its place in the talk; ordinary hellos are glad ones. */
export const feels=(node:string):Mood|null=>FEELS.get(node)??(node.startsWith('hub-')?'happy':null);
/** What a gift does to a face. */
export const GLAD:Record<PersonId,Mood>={oriel:'surprised',idris:'stern',wren:'happy',kofi:'thoughtful',tamsin:'happy',sol:'happy',maren:'surprised',anouk:'thoughtful',ilan:'happy',nerin:'thoughtful',cass:'surprised'};
/** The last evening in the circle. */
export const TONIGHT:Record<PersonId,Mood>={oriel:'sad',idris:'thoughtful',tamsin:'happy',kofi:'happy',anouk:'thoughtful',sol:'happy',maren:'happy',wren:'happy',ilan:'happy',nerin:'thoughtful',cass:'happy'};
