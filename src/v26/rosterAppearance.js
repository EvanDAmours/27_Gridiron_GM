import {expansionLooks} from './expansionLooks.js';
// Stable roster appearance overrides. Skin swatches are art-direction estimates,
// not demographic labels. Unknown gear deliberately uses a neutral default.
// Photo sources: giants.com/photos/new-york-giants-2026-roster-in-photos;
// giants.com/photos/best-of-2026-new-york-giants-media-day.
// Dart's heart necklace: giants.com/news/quotes-5-9-coach-brian-daboll-olb-abdul-carter-dl-darius-alexander-rb-cam-skattebo
// Nabers: 2025 on-field touchdown photo (GMenHQ, Malik Nabers has a shot at something no Giants player has done in years).
// Phillips: Yardbarker, NY Giants CB Dru Phillips: Big Plays on/off the Field.
// Burns: published 2026 Giants uniform close-up (El-Balad, Sept 22). Gear varies by game.
const p=(name,skinTone,skinHex,game={},portrait={})=>Object.freeze({name,skinTone,skinHex,game:Object.freeze(game),portrait:Object.freeze(portrait)});
export const NYG_APPEARANCES=Object.freeze({
 'NYG-13':p('Andrew Thomas','brown','#8c5539',{}, {hairStyle:'short-fade'}),
 'NYG-14':p('Jon Runyan','light','#d9a17d',{}, {hairStyle:'crew-cut',hairColor:'brown'}),
 'NYG-15':p('John Michael Schmitz Jr','light','#d6a282',{}, {hairStyle:'crew-cut',hairColor:'darkBrown'}),
 'NYG-16':p('Francis Mauigoa','olive','#b78260'),
 'NYG-17':p('Jermaine Eluemunor','brown','#996747'),
 'NYG-10':p('Isaiah Likely','brown','#925b3c',{}, {hairStyle:'braids'}),
 'NYG-5':p('Malik Nabers','brown','#8f593d',{necklace:'gold-cuban',pendant:'leek',grill:'white-diamond',fieldJewellery:'on'}, {hairStyle:'braids'}),
 'NYG-7':p('Darnell Mooney','brown','#89563d'),
 'NYG-6':p('Calvin Austin','brown','#a16c4b'),
 'NYG-0':p('Jaxson Dart','light','#dcab89',{visor:'clear',eyeBlack:true,necklace:'heart-links',fieldJewellery:'on'}, {hairStyle:'long',hairColor:'blonde',necklace:'heart-links',fieldJewellery:'on'}),
 'NYG-3':p('Patrick Ricard','light','#d3a27e'),
 'NYG-2':p('Cam Skattebo','light','#d4a078'),
 'NYG-4':p('Tyrone Tracy Jr','brown','#956341'),
 'NYG-18':p('Brian Burns','brown','#925936',{visor:'smoke',armSleeveLeft:'full',armSleeveColorLeft:'white'}),
 'NYG-20':p('Abdul Carter','brown','#815035'),
 'NYG-19':p('D.J. Reader','brown','#845438'),
 'NYG-21':p('Kayvon Thibodeaux','medium','#a66d47'),
 'NYG-26':p('Tremaine Edmunds','brown','#855336',{}, {hairStyle:'dreadlocks'}),
 'NYG-27':p('Micah McFadden','light','#dba987'),
 'NYG-32':p('Deonte Banks','brown','#95603f'),
 'NYG-31':p('Greg Newsome II','medium','#b17a53'),
 'NYG-30':p('Dru Phillips','brown','#996644',{visor:'mirror',gloves:'black'}),
 'NYG-35':p('Jevon Holland','medium','#af7651'),
 'NYG-36':p("Ar'Darius Washington",'brown','#8d593b')
});
// Initial visual swatches for the game roster; individual equipment is
// neutral until the player card supplies an explicit selection.
const PHI_APPEARANCES=Object.freeze({
 'PHI-0':p('Jalen Hurts','brown','#986447'),'PHI-2':p('Saquon Barkley','brown','#825135'),
 'PHI-3':p('Tank Bigsby','brown','#88593b'),'PHI-4':p('Dameon Pierce','brown','#89593c'),
 'PHI-5':p('DeVonta Smith','deep','#70462f'),'PHI-6':p('Dontayvion Wicks','brown','#94603d'),
 'PHI-7':p('Makai Lemon','brown','#986443'),'PHI-10':p('Dallas Goedert','light','#d8a480'),
 'PHI-13':p('Jordan Mailata','brown','#995f41'),'PHI-14':p('Landon Dickerson','light','#d7a17c'),
 'PHI-15':p('Drew Kendall','light','#d6a280'),'PHI-16':p('Tyler Steen','brown','#945f40'),
 'PHI-17':p('Markel Bell','brown','#875639'),'PHI-18':p('Jalen Carter','brown','#895835'),
 'PHI-19':p('Jonathan Greenard','brown','#8c5c3e'),'PHI-20':p('Nolan Smith Jr','brown','#8c5c3e'),
 'PHI-21':p('Jordan Davis','deep','#71472f'),'PHI-26':p('Jihaad Campbell','brown','#916043'),
 'PHI-28':p('Jeremiah Trotter Jr','brown','#8e5c40'),'PHI-29':p('Quinyon Mitchell','brown','#8b593d'),
 'PHI-30':p('Cooper DeJean','light','#dfae89'),'PHI-31':p('Riq Woolen','brown','#926040'),
 'PHI-34':p('Marcus Epps','brown','#996647'),'PHI-35':p('Andrew Mukuba','deep','#775039')
});
// AFC South art direction from the existing Gridiron GM player-card renders.
// Equipment is matched to that artwork rather than asserted to be permanent
// real-world game-day gear. Other starters keep neutral defaults until audited.
const full=(side,color)=>({['armSleeve'+side]:'full',['armSleeveColor'+side]:color});
const both=color=>({...full('Right',color),...full('Left',color)});
const afcCard=(name,tone,hex,gear={})=>p(name,tone,hex,gear);
const AFC_SOUTH_APPEARANCES=Object.freeze({
 'HOU-0':afcCard('C.J. Stroud','medium','#b17a53',{wristbands:'both',wristbandColor:'white',visor:'smoke'}),
 'HOU-5':afcCard('Nico Collins','brown','#96603f',{wristbands:'both',wristbandColor:'white',visor:'smoke',necklace:'diamond',fieldJewellery:'on'}),
 'HOU-7':afcCard('Tank Dell','brown','#8f5c3d',{...full('Left','black'),gloves:'black',visor:'smoke'}),
 'HOU-10':afcCard('Dalton Schultz','light','#d8a37d',{...full('Right','white'),visor:'smoke'}),
 'HOU-18':afcCard('Will Anderson Jr','brown','#996440',{...full('Right','white'),visor:'smoke',wristbands:'both',wristbandColor:'black'}),
 'HOU-19':afcCard('Danielle Hunter','medium','#ae704a',{gloves:'red',wristbands:'both',wristbandColor:'black',visor:'smoke'}),
 'HOU-29':afcCard('Derek Stingley Jr','brown','#9a6647',{...full('Right','team'),visor:'smoke'}),
 'IND-2':afcCard('Jonathan Taylor','medium','#af7850',{gloves:'blue'}),
 'IND-27':afcCard('Sauce Gardner','brown','#955e3b',{armSleeveRight:'forearm',armSleeveColorRight:'blue',armSleeveLeft:'forearm',armSleeveColorLeft:'blue'}),
 'IND-28':afcCard('Charvarius Ward Sr','brown','#895639',{gloves:'blue'}),
 'JAX-0':afcCard('Trevor Lawrence','light','#dfa980',{wristbands:'both',wristbandColor:'black',visor:'smoke'}),
 'JAX-5':afcCard('Parker Washington','medium','#ae7550',{wristbands:'both',wristbandColor:'white',visor:'smoke'}),
 'JAX-18':afcCard('Josh Hines-Allen','brown','#925d3f',{visor:'smoke'}),
 'JAX-30':afcCard('Travis Hunter','brown','#976141',{...both('gold'),gloves:'black',visor:'smoke'}),
 'TEN-2':afcCard('Tony Pollard','brown','#a06b47',{}),
 'TEN-5':afcCard("Wan'Dale Robinson",'medium','#b67d54',{...full('Right','black')}),
 'TEN-14':afcCard('Peter Skoronski','light','#dca27d',{gloves:'white',wristbands:'both',wristbandColor:'white'}),
 'TEN-34':afcCard('Amani Hooker','brown','#946040',{...full('Left','white'),gloves:'red'})
});
export const neutralGear=Object.freeze({fieldJewellery:'off',necklace:'none',necklace2:'none',necklace3:'none',pendant:'none',earrings:'none',leftEarring:'none',rightEarring:'none',grill:'none',wristbands:'none',visor:'none',facialHair:'none',eyeBlack:false});
export function rosterAppearance(player={},role='WR',context='game'){
 const found=NYG_APPEARANCES[player.id]||PHI_APPEARANCES[player.id]||AFC_SOUTH_APPEARANCES[player.id]||expansionLooks[player.id],profile=found?.name===player.name?found:null;
 const look={...neutralGear,gloves:role==='QB'?'none':'white',skinTone:profile?.skinTone||'medium',...(profile?{skinHex:profile.skinHex,...profile.game,...(context==='portrait'?profile.portrait:{})}:{}),...(player.cardAppearance||{}),...(player.equipment||{}),...(player.appearance||{})};
 // Explicit appearance supplied by career creator is authoritative; a named
 // skin swatch should not retain an inherited custom RGB override.
 const explicit={...player.cardAppearance,...player.equipment,...player.appearance};
 if(explicit.skinTone&&!explicit.skinHex)delete look.skinHex;
 if(context==='portrait'&&profile?.portrait?.necklace)look.fieldJewellery='on';
 return look;
}

// Identical identity & equipment are used by the card and every field frame.
// The fingerprint excludes portrait-only hair/face options, but includes
// every visible equipment option and skin/number. Stable ordering.
export function fieldSignature(player,role){
 const a=rosterAppearance(player,role,'game');
 return JSON.stringify([player?.id||'',player?.num??null,role,Object.entries(a).sort(([a],[b])=>a.localeCompare(b))]);
}

// Distinguish lineup collisions without changing either printed number.
export function bankNumber(p){
 return !p?.appearance&&((p?.id==='BAL-51'&&p.num===64)||(p?.id==='CHI-51'&&p.num===98))?p.num+'b':p?.num;
}
