// One camera-distance policy for the original district LODs. Hysteresis avoids repeated loads.
export function templeLevel(id,previous,distance){
 if(!Number.isFinite(distance)||distance<0)return 0;
 const far=id==='grand-temple'?4500:440,exit=far+(id==='grand-temple'?250:40);
 if(distance<(previous===2?85:72))return 2;
 return distance<(previous>0?exit:far)?1:0;
}
