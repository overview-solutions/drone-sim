/** Fictional exercise clock and tracks. No live forecast or observations. */
export const hurricaneTrack=[
 [-93.2,22],[-93.7,22.7],[-94.2,23.5],[-94.8,24.4],[-95.4,25.3],[-96,26.2],[-96.6,27],[-97.1,27.7],[-97.5,28.2],[-98,28.8],[-98.5,29.5],[-98.8,30.2],[-99,30.9],[-99.1,31.6],[-99,32.3],[-98.7,33],[-98.3,33.6]
];
export function hurricaneState(step:number){
 const index=Math.max(0,Math.min(hurricaneTrack.length-1,Math.round(step)));
 const observed=hurricaneTrack.slice(0,index+1).map(p=>[...p]);
 const forecast=hurricaneTrack.slice(index).map((p,i)=>{const offset=Math.min(i/8,1)*(index<5?1.2:index<9?.6:.25);return [p[0]+offset,p[1]+offset*.2];});
 const hours=index*6;const phase=hours<24?'Gulf formation':hours<42?'Gulf approach':hours<54?'Texas landfall':hours<78?'Inland weakening':'Remnant system';
 return {index,hours,phase,observed,forecast,current:[...hurricaneTrack[index]],windMph:[45,50,60,70,80,95,110,120,100,80,60,45,35,30,25,25,20][index]};
}
