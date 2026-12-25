// The one-line message at the bottom of the game. Pure.
export type Toast={text:string;id:number;at:number};
/** Messages of one moment are read together. An aside (an animal noticed) never wipes out the answer to what the player just did: it joins it. */
export const nextToast=(t:Toast|null,text:string,now:number,aside=false):Toast=>({text:t&&now-t.at<(aside?2500:120)&&t.text!==text?t.text+' '+text:text,id:(t?.id??0)+1,at:now});
