// Only reviewed, public, stationary events are eligible. No URL overrides,
// no background watches, no navigation toward a site or coordinate storage.
export type Site={latitude:number;longitude:number;radius:number;opens:number;closes:number;approval:string};
export const approvedSite:Site|null=null;

type Fix=Pick<GeolocationCoordinates,'latitude'|'longitude'|'speed'|'accuracy'>;
function geographic(p:Pick<Fix,'latitude'|'longitude'>){
 return Math.abs(p.latitude)<=90&&Math.abs(p.longitude)<=180;
}
export function available(site:Site|null,now:number):site is Site{
 return !!site&&!!site.approval.trim()&&geographic(site)&&site.radius>0&&site.radius<=100&&
  Number.isFinite(site.opens)&&Number.isFinite(site.closes)&&site.opens<=now&&now<site.closes;
}

export function discover(site:Site|null,fix:Fix,at:number,now:number){
 if(!available(site,now)||!geographic(fix)||!Number.isFinite(at)||now<at||now-at>10000||
    !(fix.accuracy>0&&fix.accuracy<=15)||fix.speed!==null&&!(fix.speed>=0&&fix.speed<=.5))return false;
 const rad=Math.PI/180;
 const h=Math.sin((fix.latitude-site.latitude)*rad/2)**2+
  Math.cos(site.latitude*rad)*Math.cos(fix.latitude*rad)*Math.sin((fix.longitude-site.longitude)*rad/2)**2;
 const metres=12742000*Math.asin(Math.sqrt(Math.min(1,h)));
 return metres+fix.accuracy<=site.radius;
}
