export const ASSETS={
  bell:'old-door-bell-v6.ogg',tavern:'tavern-entry-v5.ogg',
  ogre:'ogre-call-v3.ogg',ogreB:'ogre-call-b-v3.ogg',wheels:'wooden-wheels-mud-v2.ogg',
  advance:'troops-advance-v5.ogg',advanceWolves:'troops-wolves-v4.ogg',advanceCart:'troops-cart-v4.ogg',
  wolves:'wolf-pack-v3.ogg',battle:'battle-scene-v3.ogg',battleB:'battle-scene-b-v3.ogg',intro:'army-departure-v3.ogg',
  battleC:'battle-scene-c-v4.ogg',battleD:'battle-scene-d-v4.ogg',battleE:'battle-scene-e-v4.ogg',battleF:'battle-scene-f-v4.ogg',
  classicFoot:'classic-infantry-v1.ogg',classicHorse:'classic-cavalry-v1.ogg',classicCart:'classic-artillery-v1.ogg',
  musket:'classic-musket-v1.ogg',cannon:'classic-cannon-v1.ogg',classicIntro:'classic-departure-v1.ogg',
  classicBattle:'classic-battle-v1.ogg',classicBattleB:'classic-battle-b-v1.ogg',classicBattleC:'classic-battle-c-v1.ogg',classicBattleD:'classic-battle-d-v1.ogg',
  chipPlace:'chip-place-v1.ogg',chipMove:'chip-move-v1.ogg',chipBattle:'chip-battle-v1.ogg',chipIntro:'chip-departure-v1.ogg',
  dice:'dice.wav',piece:'piece.wav',card:'card-move.wav',deal:'card-place.wav',shuffle:'shuffle.wav',button:'wood-light.ogg',
};
// These complete scenes are mastered together offline. Preserve their timing,
// dynamic range and balance instead of normalizing/trimming them again.
export const BATTLE_VARIANTS=[
  {asset:'battle',duration:2.65},{asset:'battleC',duration:.7},{asset:'battleD',duration:1.05},
  {asset:'battleB',duration:2.65},{asset:'battleE',duration:1.45},{asset:'battleF',duration:1.9},
];
export const SOUND_SETS={fantasy:'Fantasy',klassisch:'Klassischer Krieg',chips:'Spielchips'};
export const BATTLES_BY_SET={fantasy:BATTLE_VARIANTS,klassisch:[
  {asset:'classicBattle',duration:.75},{asset:'classicBattleB',duration:1.1},{asset:'classicBattleC',duration:1.6},{asset:'classicBattleD',duration:2.2},
],chips:[{asset:'chipBattle',duration:.43}]};
export const MASTERED_ASSETS=new Set(['bell','tavern','ogre','ogreB','wheels','advance','advanceWolves','advanceCart','wolves','intro',...BATTLE_VARIANTS.map(v=>v.asset),...Object.keys(ASSETS).filter(k=>/^(classic|chip)/.test(k)),'musket','cannon']);
const layer=(asset,gain=1,extra={})=>({asset,gain,...extra});
export function cueLayers(id,{count=1,variant=0,soundSet='fantasy'}={}){
  soundSet=SOUND_SETS[soundSet]?soundSet:'fantasy';
  if(soundSet==='chips'){
    const chip={start:'chipIntro',battle:'chipBattle',move:'chipMove',place:'chipPlace'}[id];
    if(chip)return [layer(chip,.8)];
    if(['wheels','wolves','ogre','musket','cannon'].includes(id))return [];
  }
  if(soundSet==='klassisch'){
    if(id==='start')return [layer('classicIntro',.85)];
    if(id==='battle')return [layer(BATTLES_BY_SET.klassisch[variant%BATTLES_BY_SET.klassisch.length].asset,.85)];
    if(id==='move')return [layer(count>=10?'classicCart':count>=5?'classicHorse':'classicFoot',.83)];
    if(id==='musket'||id==='cannon')return [layer(id,.85)];
    if(id==='horse')return [layer('classicHorse',.83)];
    if(['wolves','ogre'].includes(id))return [];
  }
  switch(id){
    case 'door':return [layer('bell',.8)];
    case 'tavern':return [layer('tavern',.8,{duration:2,group:'ambience'})];
    case 'lobby-entry':return [...cueLayers('door',{soundSet}),...cueLayers('tavern',{soundSet}).map(p=>({...p,at:.4}))];
    case 'wheels':return [layer('wheels',.9)];
    case 'wolves':return [layer('wolves',.85)];
    case 'ogre':return [layer(variant%2?'ogreB':'ogre',.95)];
    case 'start':return [layer('intro',.9)];
    case 'battle':return [layer(BATTLE_VARIANTS[variant%BATTLE_VARIANTS.length].asset,.9)];
    case 'move':return [layer(count>=10?'advanceCart':count>=5?'advanceWolves':'advance',.83)];
    case 'place':return [layer('piece',.65)];
    case 'card-draw':return [layer('deal',.8)];
    case 'card-slide':case 'card-open':return [layer('card',.6)];
    case 'card-select':return [layer('deal',.46,{rate:1.12})];
    case 'card-trade':return [layer('shuffle',.68,{duration:1.15}),layer('deal',.6,{at:.46})];
    case 'button':return [layer('button',.25,{duration:.22})];
    default:return [];
  }
}

export function claimIntro(config,storage){
  if(!config?.gameKey||config.designPreview||config.game?.phase!=='setup')return false;
  const key=`conquest:audio:intro:${config.gameKey}`;
  try{if(storage.getItem(key))return false;storage.setItem(key,'seen');}catch{/* Audio remains optional without storage. */}
  return true;
}
