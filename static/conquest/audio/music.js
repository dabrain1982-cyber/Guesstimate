// Long-form original compositions, independently selectable from effects.
export const MUSIC_TRACKS={
  klassisch:{label:'Regulär',title:'Zwischen den Fronten',file:'music-klassisch-v2.ogg',duration:137.142857},
  fantasy:{label:'Fantasy',title:'Heerzug der Schatten',file:'music-fantasy-v2.ogg',duration:160},
};
export const MUSIC_ASSETS=Object.fromEntries(Object.entries(MUSIC_TRACKS).map(([id,t])=>['music-'+id,t.file]));
