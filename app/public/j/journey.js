// Shared engine for every swipe-and-tap story, as the app runs it: each story is a page of its own in a frame.
// The app passes its settings after the #: at (place to start from), sound, touch, top and bottom (px to keep clear).
// The story tells the app: at (every place reached), exit, keep (the last button), sound.
// Swipe up = go somewhere new. Tap = make something happen; the result is the fact.
// J.start({places:[...], acts:{...}, tell, sources}) ; see blind-spot/index.html for a worked example.
// place: {c colour, h headline, p text, nav button words, cat pose, go how to travel to the NEXT place
//         ('in','out','up','down','side' or {ms,html,draw(q,H)} for a drawn ride), box picture height, tick(dt,now), enter()}
const J={};{
const Q=new URLSearchParams(location.hash.slice(1)),num=k=>parseInt(Q.get(k))||0,tellApp=m=>parent!==window&&parent.postMessage(m,location.origin);
let ST=0,SB=0,want=Q.get('sound')==='1';
const $=s=>document.querySelector(s),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
Object.assign(J,{$,cl,calm,H:844,k:1,data:{}});
let PL,ACT,SAY,last,P=0,n=0,near=-1,anim=false,cat={x:290,y:600,z:1,p:''},fits=[],sayT,T=0,sayEl;
J.at=()=>n;J.P=()=>P;J.hold=false;
J.start=cfg=>{PL=cfg.places;ACT=cfg.acts||{};last=PL.length-1;SAY=PL.map(p=>({h:p.h,p:p.p}));
 const scenes=$('#scenes');scenes.remove();
 document.body.insertAdjacentHTML('afterbegin',`<div id="sc" tabindex="0"><div id="stage"><div id="u"><div id="bg"></div><div id="rides"></div><div id="shade"></div><img id="cat" alt="" style="width:190px;left:-95px;top:-95px">
 <div id="sayw"><div id="say" aria-live="polite"><h1></h1><p></p></div><div id="say2" aria-hidden="true"><h1></h1><p></p></div></div><div id="chip"></div><div id="dots">${'<i></i>'.repeat(PL.length)}</div>
 <div class="panel" id="p-tell"><div id="tellc"><span>One to tell a friend</span><b id="q"></b></div><button class="btn" id="keep">See what you found</button><button class="quiet" id="copy">Copy this for a friend</button><button class="quiet" id="src">Sources, and what’s still uncertain</button></div>
 <button id="nav"><i></i><span></span></button><button id="back" aria-label="Go back one place"><i></i></button><button id="exit" aria-label="Close this journey">×</button><div id="toast"></div><button id="sound" aria-label="Turn sound on"></button></div></div></div><div id="veil"></div><div id="sheet" role="dialog" aria-modal="true"></div>`);
 $('#bg').after(...scenes.children);
 PL.forEach((p,i)=>{if(p.go&&p.go.html){$('#rides').insertAdjacentHTML('beforeend',`<div class="ride" id="r${i}">${p.go.html}</div>`)}});
 for(const p of new Set(PL.map(p=>p.cat)))new Image().src=`../k/k-${p}.webp`;
 sayEl=$('#say');$('#q').textContent=cfg.tell;
 for(const b of document.querySelectorAll('.hit'))b.onclick=e=>{if(!J.hold&&!anim)ACT[b.dataset.k](b,e)};
 $('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(cfg.tell);toast('Copied')}catch{toast('Press and hold the words to copy them')}};
 $('#src').onclick=()=>sheet('<h2>Sources, and what’s still uncertain</h2><ul>'+cfg.sources.map(s=>'<li>'+s+'</li>').join('')+'</ul>');
 $('#sound').onclick=()=>{snd(!on);tellApp({cc:'sound',on})};$('#nav').onclick=()=>go(1);$('#back').onclick=()=>go(-1);$('#keep').onclick=()=>tellApp({cc:'keep'});$('#exit').onclick=()=>tellApp({cc:'exit'});
 addEventListener('message',e=>{if(e.source===parent&&e.data.cc==='back')open_()?shut():tellApp({cc:'exit'})});
 if(want)addEventListener('pointerdown',()=>snd(true,true),{capture:true,once:true});
 $('#veil').onclick=shut;touch();ico();size();n=P=cl(num('at'),0,last);near=n;enter(n);size();addEventListener('resize',size);document.fonts&&document.fonts.ready.then(size);requestAnimationFrame(frame)};
// ---------- size: pictures take the room the words leave, whatever the text size
function size(){const w=Math.min(innerWidth,innerHeight*.6,480),h=innerHeight;J.k=w/390;J.H=h/J.k;$('#stage').style.width=w+'px';const u=$('#u');u.style.transform=`scale(${J.k})`;u.style.height=J.H+'px';ST=num('top')/J.k;SB=num('bottom')/J.k;u.style.setProperty('--st',ST+'px');u.style.setProperty('--sb',SB+'px');fit()}
function fit(){for(let i=1;i<last;i++)fit1(i)}
function fit1(i){const v=$('#s'+i+'>.viz'),m=$('#say2');if(!v)return;m.children[0].textContent=SAY[i].h;m.children[1].textContent=SAY[i].p;const top=m.offsetTop+m.offsetHeight+10,bot=J.H-86-SB,b=PL[i].box||360,z=Math.min(1,(bot-top)/b);fits[i]=z;v.style.transform=`translate(${195*(1-z)}px,${(top+bot)/2}px) scale(${z})`}
J.fit=fit;
function show(){clearTimeout(sayT);sayEl.classList.add('off');const at=near;sayT=setTimeout(()=>{if(at!==near)return;sayEl.children[0].textContent=SAY[near].h;sayEl.children[1].textContent=SAY[near].p;if(near>0&&near<last)fit1(near);sayEl.classList.remove('off')},190)}
J.say=(h,p,i=n)=>{SAY[i]={h,p};if(near==i)show()};
J.done=b=>b.classList.remove('hot');J.hot=b=>b.classList.add('hot');
J.later=(f,ms)=>setTimeout(f,calm?Math.min(ms,300):ms);
function enter(i){near=i;show();const p=PL[i];$('#nav').classList.toggle('wide',i==0);if(p.nav)$('#nav span').textContent='Swipe up: '+p.nav;$('#p-tell').classList.toggle('on',i==last);tellApp({cc:'at',at:i,of:last+1});[...$('#dots').children].forEach((d,j)=>d.classList.toggle('on',j==i));p.enter&&p.enter()}
// ---------- sound: made here from scratch, off until asked for
let ac,out,on=false;const ico=()=>{$('#sound').innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="#FFF1D9" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="#FFF1D9"/>${on||want?'<path d="M16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>':'<path d="M17 9l5 6M22 9l-5 6"/>'}</svg>`;$('#sound').setAttribute('aria-label',on||want?'Turn sound off':'Turn sound on')};
const snd=(v,hush)=>{on=v;want=false;if(v){if(!ac){const X=window.AudioContext||window.webkitAudioContext;if(!X){on=false;return}ac=new X;out=ac.createGain();out.connect(ac.destination)}ac.resume()}if(out)out.gain.value=on?1:0;ico();if(on&&!hush)J.tone(520,780,.2,.12)};
J.tone=(f0,f1,dur,g,type='sine',dt=0)=>{if(!on)return;const t=ac.currentTime+dt,o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur*.6);a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(g,t+.008);a.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(a).connect(out);o.start(t);o.stop(t+dur+.02)};
J.noise=(dur,g,f=900)=>{if(!on)return;const t=ac.currentTime,b=ac.createBuffer(1,ac.sampleRate*dur,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length);const s=ac.createBufferSource(),q=ac.createBiquadFilter(),a=ac.createGain();s.buffer=b;q.type='lowpass';q.frequency.value=f;a.gain.value=g;s.connect(q).connect(a).connect(out);s.start(t)};
J.tink=()=>J.tone([784,1046,1174,1318][Math.random()*4|0],760,.16,.05);J.thud=()=>J.tone(150,58,.24,.5);J.buzz=p=>{if(Q.get('touch')==='0')return;try{navigator.vibrate&&navigator.vibrate(p)}catch{}};
// ---------- travelling: P is where you are, and your finger can pull it
function travel(to){if(anim||J.hold||to<0||to>last)to=n;const a=P,d=Math.abs(to-a),g=PL[Math.min(a,to)|0].go;n=to;anim=true;const ms=calm?10:d<.5?260:g&&g.ms?(to>a?g.ms:Math.min(1500,g.ms)):950,t0=performance.now();if(d>.5)J.tone(240,420,.5,.1);
 const f=t=>{const q=cl((t-t0)/ms),e=g&&g.ms?(q<.5?2*q*q:1-(2-2*q)**2/2):1-(1-q)**3;P=a+(to-a)*e;if(q<1)requestAnimationFrame(f);else{P=to;anim=false}};requestAnimationFrame(f)}
const mix=(a,b,q)=>`color-mix(in srgb,${a} ${Math.round(100*(1-q))}%,${b})`;
function place(){const i=Math.min(last-1,Math.floor(P)),q=P-i,H=J.H,g=PL[i].go||'in',ride=g.html;
 $('#bg').style.setProperty('--c',mix(PL[i].c,PL[i+1].c,q));
 const S=PL.map(()=>null),o=cl(1-q*1.7),b=cl(q*1.9-.6),w=ride?'ride':g;
 if(q==0)S[i]=[1,1,0,0];else if(w=='in'){S[i]=[o,1+q*2.6,0,0];S[i+1]=[b,.3+.7*q,0,0]}else if(w=='out'){S[i]=[o,1-.8*q,0,0];S[i+1]=[b,2.4-1.4*q,0,0]}
 else if(w=='up'){S[i]=[1,1,0,-q*H];S[i+1]=[1,1,0,(1-q)*H]}else if(w=='down'){S[i]=[1,1,0,q*H];S[i+1]=[1,1,0,(q-1)*H]}else if(w=='side'){S[i]=[1,1,-q*390,0];S[i+1]=[1,1,(1-q)*390,0]}
 else{S[i]=[cl(1-q*8),1,0,0];S[i+1]=[cl(q*8-7),1,0,0]}
 if(q==1)S[i]=null;
 PL.forEach((_,j)=>{const e=$('#s'+j);if(!e)return;const s=S[j];e.style.visibility=s&&s[0]>.01?'visible':'hidden';if(s){e.style.opacity=s[0];e.style.transform=s[1]!=1||s[2]||s[3]?`translate(${s[2]}px,${s[3]}px) scale(${s[1]})`:'none'}e.style.pointerEvents=j==n&&!anim?'auto':'none';
  const r=$('#r'+j);if(r){const v=j==i&&q>0&&q<1;r.style.visibility=v?'visible':'hidden';if(v){r.style.opacity=cl(Math.min(q,1-q)*8);PL[j].go.draw(q,H)}}});
 const c=ride&&q>.04&&q<.96&&g.chip?g.chip(q):'';$('#chip').style.opacity=c?1:0;if(c)$('#chip').textContent=c;
 const nr=Math.round(P);if(nr!==near)enter(nr);const d=Math.abs(P-near),vis=cl(1-d*(ride?16:9));$('#sayw').style.opacity=vis;
 const first=near==0||near==last;$('#shade').style.opacity=near==last?vis:near==0?vis*.55:0;
 $('#nav').style.opacity=near<last?vis:0;$('#nav').style.pointerEvents=near<last&&d<.01?'auto':'none';$('#back').style.opacity=near>0?vis:0;$('#back').style.pointerEvents=near>0?'auto':'none';$('#dots').style.opacity=P>.5?1:0;
 // the cat
 const p=PL[near];if(p.cat!=cat.p){cat.p=p.cat;$('#cat').src=`../k/k-${p.cat}.webp`}
 let x=52,y=H-52-SB,z=.56,op=1;if(near==0){[x,y,z]=p.at||[290,300,1];y=H-y}else if(near==last){const top=sayEl.offsetTop+sayEl.offsetHeight,bot=H-16-SB-$('#p-tell').offsetHeight,room=bot-top;z=cl(room/175,.3,.95);x=195;y=bot-z*72;op=room<50?0:1}
 if(ride&&q>.04&&q<.96){const r=g.cat?g.cat(q,H):null;if(r){[x,y,z]=r}else op=0}
 return[x,y,z,op]}
function frame(now){const dt=Math.min(.05,(now-T)/1000);T=now;const[x,y,z,op]=place(),e=1-Math.exp(-dt*9);cat.x+=(x-cat.x)*e;cat.y+=(y-cat.y)*e;cat.z+=(z-cat.z)*e;const C=$('#cat');C.style.transform=`translate(${cat.x}px,${cat.y}px) scale(${cat.z})`;C.style.opacity=op;
 const p=PL[near];p.tick&&p.tick(dt,now,P==n&&!anim);requestAnimationFrame(frame)}
// ---------- sheet and toast
const toast=m=>{$('#toast').textContent=m;$('#toast').classList.add('on');setTimeout(()=>$('#toast').classList.remove('on'),1800)};J.toast=toast;
const open_=()=>$('#sheet').classList.contains('on'),sheet=h=>{$('#sheet').innerHTML=h+'<button class="btn" id="shut">Back to the story</button>';$('#sheet').classList.add('on');$('#veil').classList.add('on');$('#shut').onclick=shut;$('#shut').focus({preventScroll:true});$('#sheet').scrollTop=0};
const shut=()=>{$('#sheet').classList.remove('on');$('#veil').classList.remove('on')};
J.link=(u,t)=>`<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
// ---------- touch: pull the scene with your thumb, let go to travel
const go=d=>{if(open_()||anim||J.hold)return;travel(n+d)};J.go=go;
function touch(){let p0=null,sw=false;const stage=$('#stage');
 stage.addEventListener('pointerdown',e=>{if(anim||J.hold)return;p0={y:e.clientY,x:e.clientX,t:performance.now()};sw=false});
 addEventListener('pointermove',e=>{if(!p0||anim||J.hold)return;const y=(p0.y-e.clientY)/J.k;if(Math.abs(y)>10)sw=true;if(sw)P=cl(n+Math.sign(y)*Math.min(PL[Math.max(0,n-(y<0))].go?.ms?.04:.22,Math.abs(y)/900),0,last)});
 const end=e=>{if(!p0)return;const y=p0.y-e.clientY,v=Math.abs(y)/(performance.now()-p0.t),ok=e.type!='pointercancel'&&Math.abs(y)>Math.abs(e.clientX-p0.x)&&(Math.abs(y)>64||Math.abs(y)>24&&v>.35);p0=null;if(ok&&!anim&&!J.hold)travel(n+Math.sign(y));else if(P!=n&&!anim)travel(n)};
 addEventListener('pointerup',end);addEventListener('pointercancel',end);
 stage.addEventListener('click',e=>{if(sw){e.stopPropagation();e.preventDefault();sw=false}},true);
 addEventListener('touchmove',e=>{if(!open_()&&e.cancelable)e.preventDefault()},{passive:false});
 let wl=0;addEventListener('wheel',e=>{const t=performance.now();if(!open_()&&t-wl>220&&Math.abs(e.deltaY)>8)go(e.deltaY>0?1:-1);wl=t},{passive:true});
 addEventListener('keydown',e=>{if(e.key=='Escape')return shut();const d={ArrowDown:1,PageDown:1,ArrowUp:-1,PageUp:-1}[e.key];if(d)go(d)})}
window.__t={st:()=>({P,n,near,anim,fit:fits[near],say:sayEl.innerText.replace(/\n+/g,' | ')})};
}
