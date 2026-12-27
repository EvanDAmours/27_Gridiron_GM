// The stadium crowd: recorded crowd sound (a bed that loops under the game, and reactions on top of
// it), from the Gridiron GM Stadium Crowd Audio pack (V1). Web Audio, no libraries. The files are in
// public/audio/crowd. Ported from the pack's stadium-crowd.js as a module; the changes: MP3 files (the
// pack's WAVs are 11.7 MB), the MP3 padding trimmed off the bed, a 'quiet' phase, and a big-hit event.
/* eslint-disable */
  const FILES=Object.freeze({
    bed:'crowd-bed-loop.mp3', small:'crowd-reaction-small.mp3',
    big:'crowd-reaction-big.mp3', championship:'crowd-championship.mp3',
    disappointment:'crowd-disappointment.mp3'
  });
  const EVENTS=Object.freeze({
    firstDown:{clip:'small',level:.65,priority:1,duck:.90},
    catch:{clip:'small',level:.45,priority:1,duck:.94},
    bigCatch:{clip:'small',level:.94,priority:2,duck:.80},
    bigRun:{clip:'small',level:.94,priority:2,duck:.80},
    thirdDownStop:{clip:'small',level:.93,priority:2,duck:.80},
    sack:{clip:'big',level:.72,priority:2,duck:.73},
    interception:{clip:'big',level:.94,priority:3,duck:.65},
    fumbleRecovery:{clip:'big',level:.82,priority:3,duck:.70},
    fieldGoal:{clip:'small',level:.86,priority:2,duck:.83},
    missedFieldGoal:{clip:'disappointment',level:.70,priority:2,duck:.83,negative:true},
    touchdown:{clip:'big',level:1.02,priority:4,duck:.58},
    safety:{clip:'big',level:.84,priority:3,duck:.65},
    gameWin:{clip:'big',level:1.04,priority:4,duck:.58},
    playoffWin:{clip:'championship',level:.83,priority:5,duck:.48},
    superBowlWin:{clip:'championship',level:1.05,priority:6,duck:.40},
    incomplete:{clip:'disappointment',level:.34,priority:1,duck:.95,negative:true},
    turnoverOnDowns:{clip:'big',level:.70,priority:3,duck:.73},
    bigHit:{clip:'small',level:.8,priority:2,duck:.84}
  });
  const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,Number(n)||0));
  const lerp=(a,b,k)=>a+(b-a)*k;
  // An MP3 decodes with a few silent samples at the start and end (the encoder's padding); a loop
  // across them would click. The crowd is never silent, so anything near zero at the ends is padding.
  function trimPad(ctx,buf){
    if(!buf||typeof buf.getChannelData!=='function'||typeof ctx.createBuffer!=='function')return buf;
    const n=buf.length,chs=buf.numberOfChannels,data=[];for(let c=0;c<chs;c++)data.push(buf.getChannelData(c));
    const loud=i=>data.some(d=>Math.abs(d[i])>2e-4);
    let s=0,e=n-1;while(s<Math.min(n,8192)&&!loud(s))s++;while(e>Math.max(0,n-8192)&&!loud(e))e--;
    if(s===0&&e===n-1)return buf;
    const out=ctx.createBuffer(chs,e-s+1,buf.sampleRate);for(let c=0;c<chs;c++)out.getChannelData(c).set(data[c].subarray(s,e+1));
    return out;
  }
  const normalizeEvent=name=>String(name).replace(/[-_ ]+([a-zA-Z])/g,(_,ch)=>ch.toUpperCase());
  function reactionFor(name,opts={},state={}){
    const canonical=normalizeEvent(name);
    const event=EVENTS[canonical];
    if(!event)return null;
    // The team is the side performing the named action (not the player's franchise).
    const team=opts.team||'neutral', homeBias=clamp(state.homeBias??.88);
    let positive=!event.negative;
    let homeSuccess=team==='neutral'?positive:((team==='home')===positive);
    let away=team!=='neutral'&&!homeSuccess;
    let clip=event.clip,level=event.level,priority=event.priority,duck=event.duck;
    // Neutral-site / Super Bowl crowds contain both fanbases. Winning celebrations
    // stay cheers at neutral sites; road wins at a partisan stadium sound muted.
    if(canonical==='superBowlWin'){clip='championship';}
    else if(away&&homeBias>.62){
      clip='disappointment'; level*=lerp(.95,.69,homeBias);
      duck=Math.max(.73,duck);
    }else if(event.negative&&team==='away'){
      clip=priority>=2?'big':'small';level*=.95;
    }else if(event.negative&&team==='neutral'){clip='disappointment';}
    else if(away){level*=lerp(1,.73,homeBias);}
    const strength=clamp(opts.intensity??1,.35,1.35);
    const clutch=clamp(opts.clutch??state.clutch??0);
    const attendance=clamp(state.attendance??1,.1,1);
    level=clamp(level*strength*(1+.13*clutch)*lerp(.55,1,attendance),0,1.25);
    return {canonical,clip,level,priority,duck};
  }
  class StadiumCrowd {
    constructor(options={}){
      this.options=options;
      this.context=options.context||null;
      this.ownsContext=!options.context;
      this.buffers={};
      this.assets={...FILES,...(options.assets||{})};
      this.baseUrl=options.baseUrl||'./assets/';
      this.fetcher=options.fetch||((...a)=>fetch(...a));
      this.random=options.random||Math.random;
      this.volume=clamp(options.volume??.72);
      this.muted=!!options.muted;
      this.state={phase:'dead',possession:'home',attendance:1,homeBias:.88,excitement:.45,clutch:0};
      this.state={...this.state,...options.gameState};
      this.maxVoices=3;this.voices=[];this.seen=new Map();
      this.active=false;this.disposed=false;this.paused=false;this.loading=null;
      this.bed=null;this.driftTimer=null;this.drift=1;this.runToken=0;
      this.master=null;this.bedMix=null;this.reactionMix=null;this.compressor=null;
    }
    async init(){
      if(this.disposed)throw new Error('StadiumCrowd has been disposed.');
      if(!this.context){
        const AC=globalThis.AudioContext||globalThis.webkitAudioContext;
        if(!AC)throw new Error('Web Audio is not supported in this browser.');
        this.context=new AC();
      }
      // Call from a real pointer/touch gesture; resume before any async fetch.
      if(this.context.state==='suspended'||this.context.state==='interrupted')await this.context.resume();
      if(!this.master){
        const ctx=this.context;
        this.master=ctx.createGain();this.bedMix=ctx.createGain();this.reactionMix=ctx.createGain();
        this.compressor=ctx.createDynamicsCompressor();
        this.compressor.threshold.value=-7;this.compressor.knee.value=8;
        this.compressor.ratio.value=3;this.compressor.attack.value=.004;this.compressor.release.value=.3;
        this.bedMix.connect(this.master);this.reactionMix.connect(this.master);
        this.master.connect(this.compressor);this.compressor.connect(this.options.destination||ctx.destination);
        this.master.gain.value=this.muted?0:this.volume;this.bedMix.gain.value=0;this.reactionMix.gain.value=1;
      }
      if(!this.loading){
        this.loading=Promise.all(Object.keys(FILES).map(async key=>{
          const asset=this.assets[key];
          const url=/^(data:|blob:|https?:|\/)/i.test(asset)?asset:this.baseUrl.replace(/\/?$/,'/')+asset;
          const resp=await this.fetcher(url);
          if(!resp.ok)throw new Error('Could not load crowd asset: '+key+' ('+resp.status+')');
          const buf=await this.context.decodeAudioData(await resp.arrayBuffer());this.buffers[key]=key==='bed'?trimPad(this.context,buf):buf;
        })).catch(err=>{this.loading=null;throw err;});
      }
      await this.loading;
      return this;
    }
    async start(){
      if(this.disposed)throw new Error('Crowd disposed');
      if(this.active&&!this.paused){if(this.context?.state==='suspended'||this.context?.state==='interrupted')await this.context.resume();return this;}
      const token=++this.runToken;
      await this.init();
      if(this.disposed||token!==this.runToken)return this;
      this.active=true;this.paused=false;
      if(!this.bed){
        const src=this.context.createBufferSource();src.buffer=this.buffers.bed;src.loop=true;src.connect(this.bedMix);
        // Starting at a random position prevents every game sounding identical.
        src.start(0,this.random()*src.buffer.duration);this.bed=src;
      }
      this._scheduleDrift();this._updateBed(.8);
      return this;
    }
    _ramp(param,target,seconds=.25){
      const t=this.context.currentTime;
      let held=false;if(typeof param.cancelAndHoldAtTime==='function'){try{param.cancelAndHoldAtTime(t);held=true;}catch{}}
      if(!held)param.cancelScheduledValues(t);
      param.setTargetAtTime(target,t,Math.max(.012,seconds/3));
    }
    _scheduleDrift(){
      if(this.driftTimer!==null)clearTimeout(this.driftTimer);
      if(!this.active||this.paused)return;
      this.driftTimer=setTimeout(()=>{
        this.drift=lerp(.91,1.10,this.random());
        this._updateBed(lerp(2.7,5.6,this.random()));this._scheduleDrift();
      },lerp(4300,9900,this.random()));
    }
    _updateBed(seconds=.5){
      if(!this.bedMix)return;
      if(!this.active||this.paused||this.state.phase==='menu'||this.state.phase==='closed'||this.state.phase==='quiet'){
        this._ramp(this.bedMix.gain,0,.25);return;
      }
      let intensity=.78+.34*clamp(this.state.excitement);
      // Defensive home crowd is louder when away offense prepares to snap.
      if(this.state.phase==='preSnap')intensity*=this.state.possession==='away'?1.19:.85;
      else if(this.state.phase==='live')intensity*=1.12;
      else if(this.state.phase==='timeout')intensity*=.78;
      intensity*=lerp(.42,1,clamp(this.state.attendance))*(1+.15*clamp(this.state.clutch));
      const duck=this.voices.reduce((n,v)=>Math.min(n,v.duck),1);
      this._ramp(this.bedMix.gain,clamp(.80*intensity*this.drift*duck,0,1.35),seconds);
    }
    setGameState(patch={}){
      this.state={...this.state,...patch};
      for(const k of ['attendance','homeBias','excitement','clutch'])this.state[k]=clamp(this.state[k]);
      if(this.state.phase==='menu'||this.state.phase==='closed')for(const v of [...this.voices])this._release(v,.18);
      this._updateBed(1.15);return this;
    }
    setVolume(value){this.volume=clamp(value);if(this.master)this._ramp(this.master.gain,this.muted?0:this.volume,.18);return this;}
    setMuted(muted){this.muted=!!muted;return this.setVolume(this.volume);}
    play(eventName,opts={}){
      if(!this.active||this.paused||this.disposed||!this.context||this.state.phase==='menu'||this.state.phase==='closed')return false;
      const r=reactionFor(eventName,opts,this.state);if(!r||!this.buffers[r.clip])return false;
      const now=this.context.currentTime;
      // One reaction per play ID; if a stronger classification arrives, replace weaker.
      if(opts.playId!==undefined&&opts.playId!==null){
        const key=String(opts.playId),prev=this.seen.get(key);
        if(prev&&prev.priority>=r.priority)return false;
        this.seen.set(key,{priority:r.priority,time:now});
        if(prev)for(const v of [...this.voices])if(v.playId===key)this._release(v,.13);
        for(const [k,v] of this.seen)if(now-v.time>120)this.seen.delete(k);
      }else{
        // Suppress rapid duplicates when the caller has no unique play ID.
        const last=this.voices.find(v=>v.name===r.canonical&&now-v.start<.8);
        if(last)return false;
      }
      const strongest=this.voices.reduce((m,v)=>Math.max(m,v.priority),0);
      if(strongest>=5&&r.priority<strongest)return false;
      if(r.priority>=4)for(const v of [...this.voices])if(v.priority<r.priority)this._release(v,.18);
      if(this.voices.length>=this.maxVoices){
        const low=[...this.voices].sort((a,b)=>a.priority-b.priority||a.start-b.start)[0];
        if(low.priority>r.priority)return false;this._release(low,.15);
      }
      const src=this.context.createBufferSource(),gain=this.context.createGain();
      src.buffer=this.buffers[r.clip];
      const rate=opts.variation===false?1:lerp(.976,1.024,this.random());
      src.playbackRate.value=rate;
      src.connect(gain);gain.connect(this.reactionMix);
      const t=now;gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(r.level,t+.018);
      // Gentle ending, on top of the recording's own natural tail.
      const duration=src.buffer.duration/rate;
      gain.gain.setValueAtTime(r.level,Math.max(t+.018,t+duration-.35));
      gain.gain.linearRampToValueAtTime(0,t+duration);
      const voice={src,gain,duck:r.duck,start:now,priority:r.priority,name:r.canonical,playId:opts.playId==null?null:String(opts.playId),released:false};
      this.voices.push(voice);src.onended=()=>this._ended(voice);src.start(now);
      this._updateBed(.33);return true;
    }
    _ended(v){if(!v)return;this.voices=this.voices.filter(x=>x!==v);try{v.src.disconnect();v.gain.disconnect();}catch{}this._updateBed(1.15);}
    _release(v,seconds=.15){
      if(!v||v.released)return;v.released=true;
      this.voices=this.voices.filter(x=>x!==v);
      this._ramp(v.gain.gain,0,seconds);try{v.src.stop(this.context.currentTime+seconds);}catch{}
    }
    pause(){++this.runToken;if(this.disposed||!this.active)return this;this.paused=true;if(this.driftTimer!==null){clearTimeout(this.driftTimer);this.driftTimer=null;}
      this._updateBed(.2);for(const v of [...this.voices])this._release(v,.15);return this;}
    async resume(){if(this.disposed)throw new Error('Crowd disposed');return this.start();}
    stop(){++this.runToken;this.active=false;this.paused=false;if(this.driftTimer!==null){clearTimeout(this.driftTimer);this.driftTimer=null;}
      if(this.context){for(const v of [...this.voices])this._release(v,.15);if(this.bed){let s=this.bed;this.bed=null;this._ramp(this.bedMix.gain,0,.15);try{s.stop(this.context.currentTime+.18);}catch{}s.onended=()=>{try{s.disconnect()}catch{}};}}
      this.seen.clear();return this;}
    async dispose(){if(this.disposed)return;this.stop();this.disposed=true;
      if(this.context&&this.ownsContext&&this.context.state!=='closed')await this.context.close();
      for(const node of [this.bedMix,this.reactionMix,this.master,this.compressor])try{node?.disconnect()}catch{}
      this.buffers={};}
  }
  
  StadiumCrowd.EVENTS=EVENTS;StadiumCrowd.FILES=FILES;StadiumCrowd.reactionFor=reactionFor;
export { StadiumCrowd, EVENTS, FILES, reactionFor };
