// The fixture keys of the disposable backend (stack.mjs), as NAME=value lines. They open nothing else.
import {createHmac} from 'node:crypto';
const secret='fixture-only-jwt-secret-with-more-than-32-characters',b=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
for(const[name,role]of[['ANON_KEY','anon'],['SERVICE_ROLE_KEY','service_role']]){const h=b({alg:'HS256',typ:'JWT'})+'.'+b({iss:'fixture',role,iat:1700000000,exp:4000000000});console.log(name+'='+h+'.'+createHmac('sha256',secret).update(h).digest('base64url'))}
