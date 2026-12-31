// V6 keeps all V3–V5 saved appearance keys. "Original" is a preview-only option.
export const SKIN_TONES={porcelain:'#f1c4a3',light:'#dba17a',medium:'#bd865e',olive:'#ad794f',brown:'#925b39',deep:'#5d3826'};
export const HAIR_COLORS={black:'#211c21',darkBrown:'#3c251b',brown:'#75462b',blonde:'#d9b05b',auburn:'#a55032',gray:'#a4a5a6'};
export const EQUIPMENT_COLORS={white:'#eeeef0',black:'#242530',red:'#cf3340',blue:'#147bbb',gold:'#e9b833',silver:'#aab6c1',green:'#74bc42',purple:'#784fc4',orange:'#f28c2d',pink:'#eb75b1'};
export const JERSEY_COLORS={navy:'#1e3555',royal:'#245cb7',detroit:'#167eb1',red:'#b9313d',green:'#286548',purple:'#694296',orange:'#de702b',black:'#343640',white:'#e4e5e7'};
export const PANTS_COLORS={white:'#e6e6e1',silver:'#b4bdc6',navy:'#243a55',black:'#343741'};
export const palettes={SKIN_TONES,HAIR_COLORS,EQUIPMENT_COLORS,JERSEY_COLORS,PANTS_COLORS};
const chains=['none','silver','diamond','tennis','cuban','gold-cuban','rope','gold-tennis','heart-links'];
export const options={build:['lean','balanced','power'],faceShape:['square','oval','angular'],skinTone:Object.keys(SKIN_TONES),hairStyle:['shaved','buzz-cut','short-fade','crew-cut','curly-top','afro','waves','braids','dreadlocks','twists','mohawk','side-part','long'],hairColor:Object.keys(HAIR_COLORS),facialHair:['none','stubble','mustache','goatee','short-beard','full-beard'],facialHairColor:Object.keys(HAIR_COLORS),headband:['none','on','white','black','red','blue','gold'],headbandColor:Object.keys(EQUIPMENT_COLORS),wristbands:['none','left','right','both'],wristbandColor:Object.keys(EQUIPMENT_COLORS),gloves:['original','none','white','black','red','blue','gold'],necklace:chains,necklace2:chains,necklace3:chains,pendant:['none','cross','number','diamond','medallion','leek'],earrings:['none','diamond-left','diamond-right','diamond-pair'],leftEarring:['legacy','none','round','princess','hoop','cross'],rightEarring:['legacy','none','round','princess','hoop','cross'],grill:['none','silver','gold','white-diamond','gold-diamond'],grillCoverage:['upper','lower','full'],helmet:['none','standard'],jerseyColor:Object.keys(JERSEY_COLORS),pantsColor:Object.keys(PANTS_COLORS),visor:['none','smoke','clear','gold','blue','mirror']};
const sleeveStyles=['none','full','upper','forearm'], sides=['none','right','left','both'], gearColors=['team',...Object.keys(EQUIPMENT_COLORS)], optionalColors=['original',...gearColors];
Object.assign(options,{fieldNumbers:['mapped','off'],fieldJewellery:['on','off'],armSleeveRight:sleeveStyles,armSleeveLeft:sleeveStyles,armSleeveColorRight:gearColors,armSleeveColorLeft:gearColors,armBands:sides,armBandColor:gearColors,elbowBands:sides,elbowBandColor:gearColors,legSleeves:sides,legSleeveColor:gearColors,sockLength:['original','high','crew','low'],sockColor:optionalColors,cleatColor:optionalColors,towel:['none','front','right-hip','left-hip','back'],towelColor:gearColors,handWarmer:['none','front','back'],handWarmerColor:gearColors,mouthguard:['none',...gearColors]});
export const DEFAULT_CONFIG=Object.freeze({name:'Jace Holloway',position:'WR',number:84,build:'balanced',skinTone:'brown',faceShape:'square',hairStyle:'braids',hairColor:'black',facialHair:'goatee',facialHairColor:'black',headband:'none',headbandColor:'white',wristbands:'both',wristbandColor:'white',gloves:'white',necklace:'diamond',necklace2:'cuban',necklace3:'tennis',pendant:'diamond',earrings:'none',leftEarring:'princess',rightEarring:'round',grill:'white-diamond',grillCoverage:'upper',helmet:'none',jerseyColor:'royal',pantsColor:'white',eyeBlack:false,visor:'none',fieldNumbers:'off',fieldJewellery:'on',armSleeveRight:'none',armSleeveLeft:'none',armSleeveColorRight:'white',armSleeveColorLeft:'white',armBands:'none',armBandColor:'black',elbowBands:'none',elbowBandColor:'black',legSleeves:'none',legSleeveColor:'white',sockLength:'original',sockColor:'original',cleatColor:'original',towel:'none',towelColor:'white',handWarmer:'none',handWarmerColor:'black',mouthguard:'none'});
export const POSITIONS=['QB','RB','FB','WR','TE','LT','LG','C','RG','RT','OL','DE','DT','NT','DL','EDGE','LB','MLB','OLB','CB','DB','S','FS','SS','K','P'];
export const HEX_KEYS=['skinHex','jerseyHex','numberHex','stripeHex','pantsHex','helmetHex','facemaskHex','sockHex'];
const oldHair={buzz:'buzz-cut',short:'crew-cut',fade:'short-fade',afro:'afro',locs:'dreadlocks',braids:'braids',mohawk:'mohawk',long:'long',bald:'shaved'};
export function normalize(raw={}){
 let v=raw?.player&&typeof raw.player==='object'?raw.player:raw;v=v&&typeof v==='object'?v:{};
 if(Number.isInteger(v.skin)&&!v.skinTone) v={...v,skinTone:options.skinTone[Math.max(0,Math.min(5,v.skin))],hairStyle:oldHair[v.hair]||'short-fade',hairColor:v.hairColor==='blond'?'blonde':v.hairColor||'black',facialHair:v.beard==='beard'?'full-beard':v.beard||'none',facialHairColor:v.hairColor==='blond'?'blonde':v.hairColor||'black',build:v.build==='standard'?'balanced':v.build};
 const c={...DEFAULT_CONFIG,...v};
 if(c.headband!=='none'&&c.headband!=='on'&&options.headband.includes(c.headband)){c.headbandColor=c.headband;c.headband='on'}
 for(const k in options)if(!options[k].includes(c[k]))c[k]=DEFAULT_CONFIG[k];
 for(const k of HEX_KEYS)if(!/^#[0-9a-f]{6}$/i.test(c[k]||''))delete c[k];
 c.name=String(c.name||DEFAULT_CONFIG.name).slice(0,40);
 c.position=String(c.position||'WR').toUpperCase();if(!POSITIONS.includes(c.position))c.position='WR';
 const n=parseInt(c.number,10);c.number=Number.isFinite(n)?Math.max(0,Math.min(99,n)):0;
 c.eyeBlack=c.eyeBlack===true;
 return c;
}
export function exportAppearance(a){return {schemaVersion:25,renderer:'gridiron-chained-v25',equipmentVersion:4,player:normalize(a)}}
export function earring(c,side){const value=c[side+'Earring'];if(value!=='legacy')return value;return c.earrings==='diamond-pair'||c.earrings==='diamond-'+side?'round':'none'}
export function positionPose(pos){pos=String(pos).toUpperCase();if(pos==='QB')return'qb';if(['RB','FB'].includes(pos))return'rb';if(pos==='TE')return'te';if(['LT','LG','C','RG','RT','OL'].includes(pos))return'ol';if(['DE','DT','NT','DL','EDGE'].includes(pos))return'dl';if(['LB','MLB','OLB'].includes(pos))return'lb';if(['CB','DB','S','FS','SS'].includes(pos))return'db';return'wr'}
export const CLIPS={
 ready:{kind:'ready',frames:[],fps:1,loop:true},sprint:{kind:'act2',frames:Array.from({length:12},(_,i)=>'stride_'+(i+1)),fps:24,loop:true},
 carry:{kind:'act2',frames:Array.from({length:12},(_,i)=>'stride_ball_'+(i+1)),fps:24,loop:true},
 cutLeft:{kind:'act2',frames:Array.from({length:4},(_,i)=>'cut_left_'+(i+1)),fps:12,loop:false},cutRight:{kind:'act2',frames:Array.from({length:4},(_,i)=>'cut_right_'+(i+1)),fps:12,loop:false},
 cutBallLeft:{kind:'act2',frames:Array.from({length:4},(_,i)=>'cut_ball_left_'+(i+1)),fps:12,loop:false},cutBallRight:{kind:'act2',frames:Array.from({length:4},(_,i)=>'cut_ball_right_'+(i+1)),fps:12,loop:false},
 throw:{kind:'act2',frames:['throw_set','drop_1','drop_2','drop_3','drop_4','throw_set','throw_windup','throw_windup','throw_release','throw_release','throw_set'],fps:9,loop:true},
 catch:{kind:'act2',frames:['run_1','run_2','look_back_1','look_back_2','catch_high','catch_high','catch_secure','run_ball_1','run_ball_2'],fps:10,loop:true},
 chestCatch:{kind:'act2',frames:['run_1','run_2','look_back_1','catch_chest','catch_chest','catch_secure','run_ball_1','run_ball_2'],fps:10,loop:true},
 backpedal:{kind:'act2',frames:['backpedal_1','backpedal_2','backpedal_3','backpedal_4'],fps:10,loop:true},
 agility:{kind:'act2',frames:['run_1','run_2','juke_plant','juke_cut','hip_turn','run_3','run_4','run_5'],fps:11,loop:true},
 block:{kind:'act2',frames:['pass_set_1','pass_set_2','block_engaged','run_drive_1','run_drive_2','block_engaged'],fps:8,loop:true},
 rush:{kind:'act2',frames:['run_2','rush_swim','rush_bull','run_drive_1','run_drive_2'],fps:8,loop:true},
 tackle:{kind:'act2',frames:['run_1','run_2','tackle_wrap','tackle_dive','getup_1','getup_2'],fps:8,loop:true},
 celebrate:{kind:'act2',frames:['td_dance_1','td_dance_2','td_spike','td_dance_1'],fps:5,loop:true},
 north:{kind:'act2',frames:['run_up_1','run_up_2','run_up_3','run_up_4'],fps:11,loop:true},
 south:{kind:'act2',frames:['run_down_1','run_down_2','run_down_3','run_down_4'],fps:11,loop:true},
 jump:{kind:'act1',frames:['b1','b1','b8','b1'],fps:5,loop:true}, // existing reach/jump artwork, not a new measured combine simulation
 kick:{kind:'act1',frames:['c1','c2','c3','c1'],fps:7,loop:true},
 stand:{kind:'creator',frames:['stand_helmet_1'],fps:1,loop:true}
};
