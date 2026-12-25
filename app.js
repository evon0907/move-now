'use strict';
const $=s=>document.querySelector(s),KEY='move-v1';
const POSE={b:'床',c:'椅',m:'墊',s:'站',z:'懶懶'},
MIN={5:[180,420],10:[480,780],15:[600,1260],30:[1500,2340],45:[2400,3120],60:[3120,3990]},
MID={5:300,10:600,15:900,30:1800,45:2700,60:3600},
WHEN={auto:'看現在時間',w:'起床',n:'睡前',o:'其他時間'},
KIND={'':'都可以',s:'伸展',p:'肌力',a:'有氧'},
PART={'':'不限',neck:'肩頸',hunch:'駝背',back:'背',waist:'腰',hip:'髖',leg:'腿',core:'核心腹肌',full:'全身'},
LV={'':'都可以',1:'只要輕鬆的'};
const FIG={
b:'<path class="f" d="M4 38V20M4 33h52v5"/><circle class="h" cx="12" cy="22" r="5"/><path d="M20 27h13l8-10 8 10"/>',
c:'<path class="f" d="M20 8v30M20 26h16v12"/><circle class="h" cx="29" cy="6" r="5"/><path d="M28 14v9h13v14M28 15l10 4"/>',
m:'<path class="f" d="M5 38h50"/><circle class="h" cx="30" cy="8" r="5"/><path d="M30 16v11M30 18l-11 8M30 18l11 8M30 27 16 33h28L30 27"/>',
s:'<path class="f" d="M18 39h24"/><circle class="h" cx="30" cy="12" r="5"/><path d="M30 19v9l-5 9M30 28l5 9M30 21 19 9M30 21l11-12"/>',
z:'<path class="f" d="M4 38h52"/><circle class="h" cx="10" cy="30" r="5"/><path d="M18 33h36M21 31l9-9"/>'};
let V=[],S=Object.assign({pose:'z',min:10,when:'auto',kind:'',part:'',lv:'',like:[],no:[],mine:[],seen:{}},load());
let skip=0,list=[],seed=Date.now()%1e9,undo=null,tt;
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('這支手機沒有開放儲存，選擇不會被記住')}}
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const rnd=k=>{let h=seed;for(const c of k)h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>13;h=Math.imul(h,1540483477);return((h^h>>>15)>>>0)/4294967296};
const all=()=>S.mine.concat(V),mm=s=>Math.max(1,Math.round(s/60));
const yt=id=>/^[\w-]{11}$/.test(id),thumb=v=>yt(v.id)?`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`:'';
const link=v=>yt(v.id)?`https://www.youtube.com/watch?v=${v.id}`:v.url;
const now=()=>{if(S.when!=='auto')return S.when;const h=new Date().getHours();return h>=5&&h<10?'w':h>=21||h<3?'n':'o'};
const inPose=(v,p)=>p==='z'?!!v.z:v.p.includes(p),inMin=(s,m)=>s>=MIN[m][0]&&s<MIN[m][1];
// 每個條件不符合時回傳說明，空陣列代表完全符合
function miss(vs,o){const r=[];
 if(o.kind&&!vs.some(v=>v.k===o.kind))r.push('種類');
 if(o.part&&!vs.some(v=>v.b.includes(o.part)))r.push('部位');
 if(o.lv&&vs.some(v=>v.v>1))r.push('強度');
 if(o.when!=='auto'){const n=now();if(vs.some(v=>v.w&&!v.w.includes(n)&&(n==='w'||n==='n'))||n==='n'&&vs.some(v=>v.k==='a'&&v.v>1))r.push('時機')}
 return r}
function score(v){const n=now();let x=rnd(v.id)*2.5;
 if(S.like.includes(v.id))x+=6;if(v.u)x+=7;if(v.f)x+=2.5;if(v.v>1)x-=1.5;
 if(!/（英文）$/.test(v.t)&&!/^[\x00-\x7f]*$/.test(v.ch))x+=1;
 if(v.w)x+=v.w.includes(n)?2.5:n==='o'?-.5:-4;if(n==='n'&&v.k==='a')x-=3;
 if(S.seen[v.id]&&Date.now()-S.seen[v.id]<72e6)x-=5;return x}
function combos(o){const pool=all().filter(v=>yt(v.id)&&v.k!=='f'&&!v.ob&&inPose(v,o.pose)&&!S.no.includes(v.id)&&v.s>=180),out=[],used={};
 if(o.min<15||pool.length<2)return out;const keys=new Set;
 for(let i=0;i<4000&&out.length<8;i++){const n=o.min<=30?2+(i&1):o.min<=45?2+i%3:3+i%3,vs=[],[lo,hi]=MIN[o.min];let s=0;
  for(let j=0;j<n;j++){const v=pool[Math.floor(rnd(`c${i}.${j}`)*pool.length)];if(!vs.includes(v)&&s+v.s<hi){vs.push(v);s+=v.s}}
  if(vs.length<2||s<lo)continue;const id=vs.map(v=>v.id).sort().join('+');
  if(keys.has(id)||S.no.includes(id)||vs.some(v=>(used[v.id]||0)>1)||miss(vs,o).length)continue;
  // 用力的放中間，助眠的放最後
  const hard=vs.filter(v=>v.k!=='s'),easy=vs.filter(v=>v.k==='s').sort((a,b)=>(a.w==='n')-(b.w==='n'));
  const seq=hard.length?[...easy.slice(0,-1),...hard,...easy.slice(-1)]:easy;
  keys.add(id);vs.forEach(v=>used[v.id]=(used[v.id]||0)+1);
  out.push({id,combo:seq,s,x:vs.reduce((a,v)=>a+score(v),0)/vs.length-(n>3?1:0)})}
 return out.sort((a,b)=>b.x-a.x)}
function build(o=S){const base=all().filter(v=>v.k!=='f'&&!v.ob&&inPose(v,o.pose)&&inMin(v.s,o.min)&&!S.no.includes(v.id)).map(v=>({id:v.id,v,s:v.s,x:score(v),miss:miss([v],o)}));
 const by=(a,b)=>b.x-a.x,hit=base.filter(r=>!r.miss.length).sort(by),c=combos(o);
 if(hit.length<3||o.min>=45)hit.push(...c);
 if(hit.length<3)hit.push(...base.filter(r=>r.miss.length).sort((a,b)=>a.miss.length-b.miss.length||by(a,b)));
 return hit}
function render(re){if(re){list=build();skip=0}
 $('#pose').innerHTML=Object.keys(POSE).map(k=>`<button type="button" data-pose="${k}" aria-pressed="${S.pose===k}"><svg viewBox="0 0 60 42" aria-hidden="true">${FIG[k]}</svg>${POSE[k]}</button>`).join('');
 $('#mins').innerHTML=Object.keys(MIN).map(k=>`<button type="button" data-min="${k}" aria-label="${k} 分鐘" aria-pressed="${S.min==k}">${k}</button>`).join('');
 const chip=(n,t,o)=>`<fieldset><legend>${t}</legend><div class="chips">${Object.keys(o).sort((a,b)=>(a!==''&&a!=='auto')-(b!==''&&b!=='auto')).map(k=>`<button type="button" data-f="${n}" data-v="${k}" aria-pressed="${String(S[n])===k}">${o[k]}</button>`).join('')}</div></fieldset>`;
 $('#filters').innerHTML=chip('when','什麼時候',WHEN)+chip('kind','想做什麼',KIND)+chip('part','哪個部位',PART)+chip('lv','強度',LV);
 $('#moreNow').textContent=[S.when!=='auto'&&WHEN[S.when],S.kind&&KIND[S.kind],S.part&&PART[S.part],S.lv&&'輕鬆'].filter(Boolean).join('、');
 const n=list.length;if(!n){$('#pick').innerHTML=`<div class="big"><div class="in"><h2>這一格的影片都被你換掉了</h2><p>換個時長，或到「我的清單」把影片加回來。</p><button type="button" class="go" data-do="mine">打開我的清單</button></div></div>`;return}
 const at=i=>list[(skip+i)%n],r=at(0),alts=[1,2].filter(i=>i<n).map(i=>(skip+i)%n);
 $('#pick').innerHTML=card(r)+`<ul class="alt">${alts.map(i=>`<li>${row(list[i],`<button type="button" class="row" data-to="${i}">`,'</button>')}</li>`).join('')}</ul>`}
const why=r=>r.miss&&r.miss.length?`<p>最接近的一支，${r.miss.join('和')}不完全符合</p>`:'';
function card(r){const c=r.combo,v=r.v,m=mm(r.s),like=S.like.includes(r.id);
 const pic=c?`<div class="th multi">${c.map(x=>`<img src="${thumb(x)}" alt="">`).join('')}<span>共 ${m} 分</span></div>`:`<div class="th">${thumb(v)?`<img src="${thumb(v)}" alt="">`:''}<span>${v.u&&!v.exact?'約 ':''}${m} 分</span></div>`;
 return `<article class="big">${pic}<div class="in"><h2>${c?`${c.length} 支接著做`:esc(v.t)}</h2>${c?`<ol>${c.map(x=>`<li>${esc(x.t)}（${mm(x.s)} 分）</li>`).join('')}</ol>`:`<p>${esc(v.ch)}${v.v>1?'，稍微有點累':''}</p>`}${why(r)}${c?`<button type="button" class="go" data-do="combo">開始</button>`:`<a class="go" href="${esc(link(v))}" target="_blank" rel="noopener" data-do="go">開始</a>`}<div class="act"><button type="button" data-do="next">換一支</button><button type="button" data-do="like" aria-pressed="${like}">${like?'已喜歡':'喜歡'}</button><button type="button" data-do="no">不愛</button></div></div></article>`}
function row(r,a,b){const v=r.v||r.combo[0],t=r.combo?r.combo.map(x=>x.t).join('＋'):v.t;
 return `${a}${thumb(v)?`<img src="${thumb(v)}" alt="" loading="lazy">`:'<i></i>'}<span><b>${esc(t)}</b><small>${mm(r.s)} 分，${r.combo?`${r.combo.length} 支接著做`:esc(v.ch)}</small></span>${b}`}
const rowLink=v=>row({v,s:v.s},`<a class="row" href="${esc(link(v))}" target="_blank" rel="noopener" data-seen="${esc(v.id)}">`,'</a>');
function toast(t,back){undo=back||null;$('#toast').innerHTML=`<span>${esc(t)}</span>${back?'<button type="button">復原</button>':''}`;$('#toast').classList.add('on');clearTimeout(tt);tt=setTimeout(()=>$('#toast').classList.remove('on'),back?6000:3000)}
function open(t,h){$('#dlgT').textContent=t;$('#dlgB').innerHTML=h;if(!$('#dlg').open)$('#dlg').showModal();$('#dlg').scrollTop=0}
function close(){$('#dlg').close()}
$('#dlg').addEventListener('close',()=>{$('#dlgB').innerHTML=''});
function drop(id){const l=S.like.slice();S.no.push(id);S.like=S.like.filter(x=>x!==id);save();const k=skip;list=list.filter(r=>r.id!==id&&!(r.combo&&r.combo.some(v=>v.id===id)));if(list.length<3)list=build();skip=list.length?k%list.length:0;render();
 toast('不會再推薦這支',()=>{S.no=S.no.filter(x=>x!==id);S.like=l;save();render(1)})}
function face(){const f=all().filter(v=>v.k==='f'&&!S.no.includes(v.id));open('下巴和臉部放鬆',`<p class="note">動作放輕，張嘴會痛就停下來。</p>`+f.map(v=>`<div class="li">${rowLink(v)}<button type="button" data-drop="${esc(v.id)}">不愛</button></div>`).join(''))}
function ob(){open('開書式伸展',`<p>側躺、膝蓋彎起，下面的腿不動，上面的手像翻書一樣往後打開，眼睛跟著手走。床上或墊上都可以做。</p>`+all().filter(v=>v.ob).map(rowLink).join(''))}
function mine(){const g=id=>all().find(v=>v.id===id),rows=(a,btn,k)=>a.map(id=>{const v=g(id),c=!v&&id.includes('+')?id.split('+').map(g).filter(Boolean):null;if(!v&&!(c&&c.length))return'';
  return `<div class="li">${v?rowLink(v):row({combo:c,s:c.reduce((a,x)=>a+x.s,0)},'<div class="row">','</div>')}<button type="button" data-${k}="${esc(id)}">${btn}</button></div>`}).join('');
 const e=t=>`<p class="note">${t}</p>`;
 open('我的清單',`<h3 class="sub">我加的</h3>${rows(S.mine.map(v=>v.id),'刪除','del')||e('還沒有。看到喜歡的影片，按「加影片」放進來。')}<h3 class="sub">喜歡的</h3>${rows(S.like,'取消','unlike')||e('還沒有。推薦影片下面按「喜歡」，之後會優先出現。')}<h3 class="sub">不愛的</h3>${rows(S.no,'加回來','back')||e('沒有。')}<h3 class="sub">備份</h3><p class="note">清單只存在這支手機。Safari 太久沒開這一頁，可能會自動清掉，偶爾備份一下比較安心。</p><button type="button" class="b2" data-do="backup">複製備份文字</button><textarea id="rs" rows="2" aria-label="備份文字" placeholder="要還原時，把備份文字貼在這裡"></textarea><button type="button" class="b2" data-do="restore">還原備份</button>`)}
// 加影片
let A=null;
function pickUrl(t){const m=String(t||'').match(/https?:\/\/[^\s"'<>]+/);return m?m[0]:''}
function ytId(u){try{const x=new URL(u),h=x.hostname.replace(/^(www|m|music)\./,'');let id='';if(h==='youtu.be')id=x.pathname.slice(1,12);else if(h==='youtube.com')id=x.searchParams.get('v')||(x.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]{11})/)||[])[1]||'';return yt(id)?id:''}catch(e){return''}}
function addStart(){open('加影片',`<label for="u">影片連結</label><input id="u" inputmode="url" autocomplete="off" placeholder="YouTube 或脆的連結"><button type="button" class="b2" data-do="paste">貼上剛複製的連結</button><button type="button" class="go" data-do="read">下一步</button><h3 class="sub">讓「分享」直接送來這裡</h3><p class="note">iPhone 要先做一個捷徑，只要設定一次：</p><ol class="how"><li>打開「捷徑」App，按右上角的加號。</li><li>加入動作「打開 URL」。</li><li>網址欄貼上這串，再接著插入變數「捷徑輸入」：<br><code>${esc(location.origin+location.pathname)}?add=</code></li><li>按捷徑名稱，改名「加到動一下」。</li><li>打開捷徑的詳細資訊，開啟「在分享表單中顯示」。</li></ol><button type="button" class="b2" data-do="copyadd">複製這串網址</button><p class="note">之後在 YouTube 或脆按分享，選「加到動一下」就會跳回這裡。</p>`)}
function guess(t){const m=t.match(/(\d{1,3})\s*(?:分|min)/i),n=m?+m[1]:0,has=r=>r.test(t);
 if(n)A.min=n<=7?5:n<=12?10:n<=22?15:n<=39?30:n<=51?45:60;
 A.p=has(/床|\bbed\b/i)?'b':has(/椅|坐姿|chair|seated/i)?'c':has(/站|走路|慢跑|踏步|standing|walk/i)?'s':'m';
 A.z=has(/躺|lying|床|\bbed\b/i);
 A.k=has(/顳顎|臉|脸|下顎|咬肌|\bface\b|jaw/i)?'f':has(/有氧|燃脂|消脂|慢跑|走路|cardio|walk/i)?'a':has(/腹|核心|肌力|訓練|皮拉提斯|abs|core|strength|pilates/i)?'p':'s';
 const P={neck:/肩|頸|颈|neck/i,hunch:/駝背|驼背|圓肩|posture/i,back:/背|脊|back|spine/i,waist:/腰/,hip:/髖|髋|臀|hip/i,leg:/腿|leg/i,core:/腹|核心|core|\babs\b/i};A.b=Object.keys(P).filter(k=>has(P[k]));if(!A.b.length)A.b=['full']}
async function addRead(raw){const url=pickUrl(raw);if(!url){addStart();toast('沒有看到連結，請貼上 https 開頭的網址');return}
 const id=ytId(url);if(!id&&!/^https:\/\//.test(url)){addStart();toast('只能加 https 開頭的連結');return}
 const key=id||url,old=all().find(v=>v.id===key);
 if(old&&!old.u){S.no=S.no.filter(x=>x!==key);if(!S.like.includes(key))S.like.push(key);save();render(1);close();toast('片庫已經有這支，幫你加到喜歡');return}
 A={id:key,url,t:'',ch:'',min:10,p:'m',k:'s',z:false,b:['full']};
 if(old)Object.assign(A,old,{p:old.p[0],z:!!old.z});
 else if(id){open('加影片','<p>正在讀取影片名稱…</p>');try{const c=new AbortController,t=setTimeout(()=>c.abort(),6000),r=await fetch('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent('https://www.youtube.com/watch?v='+id),{signal:c.signal});clearTimeout(t);if(r.ok){const j=await r.json();A.t=j.title||'';A.ch=j.author_name||''}}catch(e){}guess(A.t)}
 else A.ch=/threads\.(net|com)$/.test(new URL(url).hostname)?'脆':new URL(url).hostname;
 addForm()}
function addForm(){const ch=(n,o,on)=>`<div class="chips">${Object.keys(o).map(k=>`<button type="button" data-a="${n}" data-v="${k}" aria-pressed="${on(k)}">${o[k]}</button>`).join('')}</div>`,ks={s:'伸展',p:'肌力',a:'有氧',f:'臉部'},ps={b:'床',c:'椅',m:'墊',s:'站'},{'':_,...pt}=PART;
 const top=$('#dlg').scrollTop;open('加影片',`${yt(A.id)?`<img src="${thumb(A)}" alt="" style="width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:14px">`:''}<label for="at">名稱</label><input id="at" value="${esc(A.t)}" placeholder="例如：睡前開背"><fieldset><legend>多長（分鐘）</legend>${ch('min',{5:5,10:10,15:15,30:30,45:45,60:60},k=>A.min==k)}</fieldset><fieldset><legend>姿勢</legend>${ch('p',ps,k=>A.p===k)}</fieldset><fieldset><legend>會不會站起來</legend>${ch('z',{1:'只有躺或坐，放進懶懶',0:'會站或跪'},k=>A.z==(k==1))}</fieldset><fieldset><legend>種類</legend>${ch('k',ks,k=>A.k===k)}</fieldset><fieldset><legend>部位（可以選很多個）</legend>${ch('b',pt,k=>A.b.includes(k))}</fieldset><button type="button" class="go" data-do="addsave">加入</button>`);$('#dlg').scrollTop=top}
function addSave(){const t=$('#at').value.trim()||(A.ch==='脆'?'脆上的影片':'我加的影片'),v={id:A.id,url:A.url,t,ch:A.ch||'我加的',s:MID[A.min],min:A.min,p:A.p,k:A.k,b:A.b.length?A.b:['full'],v:1,u:1};if(A.z&&A.p!=='s'&&A.p!=='c')v.z=1;
 S.mine=[v,...S.mine.filter(x=>x.id!==v.id)];S.no=S.no.filter(x=>x!==v.id);if(v.k!=='f'){S.pose=v.p;S.min=+A.min;S.kind=S.part=S.lv='';S.when='auto'}save();list=build();const i=list.findIndex(r=>r.id===v.id);if(i>0)list.unshift(...list.splice(i,1));skip=0;render();close();toast(v.k==='f'?'加好了，放在「下巴和臉部放鬆」':'加好了，之後會優先推薦')}
async function copy(t,ok){try{await navigator.clipboard.writeText(t);toast(ok)}catch(e){toast('沒辦法自動複製，請長按選取')}}
function combo(r){const c=r.combo;c.forEach(v=>S.seen[v.id]=Date.now());save();open(`${c.length} 支接著做`,`<iframe class="play" src="https://www.youtube.com/embed/${c[0].id}?playlist=${c.slice(1).map(v=>v.id).join(',')}&autoplay=1&playsinline=1&rel=0" title="影片播放" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><p class="note">播完會自動接下一支。也可以點下面，單獨在 YouTube 開。</p>`+c.map(rowLink).join(''))}
function restore(){try{const o=JSON.parse($('#rs').value),ids=a=>Array.isArray(a)?a.filter(x=>typeof x==='string'):[];if(!Array.isArray(o.mine))throw 0;
  S.mine=o.mine.filter(v=>v&&typeof v.id==='string'&&(yt(v.id)||/^https:\/\//.test(v.url))&&typeof v.t==='string'&&v.s>0&&'bcms'.includes(v.p)&&'spaf'.includes(v.k)&&Array.isArray(v.b)).map(v=>({...v,ch:String(v.ch||'')}));S.like=ids(o.like);S.no=ids(o.no);save();render(1);close();toast('還原好了')}catch(e){toast('這段文字不是備份，請重新複製完整內容')}}
const DO={next(){if(list.length<2){toast('這一格只剩這支了');return}skip=(skip+1)%list.length;render();if(!skip)toast('都看過一輪了，從頭開始')},
 like(){const id=list[skip].id;S.like=S.like.includes(id)?S.like.filter(x=>x!==id):[...S.like,id];save();render()},
 no(){drop(list[skip].id)},go(){S.seen[list[skip].id]=Date.now();save()},combo(){combo(list[skip])},mine,
 async paste(){try{$('#u').value=pickUrl(await navigator.clipboard.readText());if($('#u').value)addRead($('#u').value);else toast('剪貼簿裡沒有連結')}catch(e){toast('請長按上面的欄位，選「貼上」')}},
 read(){addRead($('#u').value)},addsave:addSave,copyadd(){copy(location.origin+location.pathname+'?add=','複製好了')},backup(){copy(JSON.stringify({mine:S.mine,like:S.like,no:S.no}),'複製好了，貼到備忘錄存著')},restore};
document.addEventListener('click',e=>{const b=e.target.closest('button,a');if(!b)return;const d=b.dataset;
 if(b.closest('#toast')){const f=undo;$('#toast').classList.remove('on');if(f)f();return}
 if(d.pose){S.pose=d.pose;save();render(1)}else if(d.min){S.min=+d.min;save();render(1)}
 else if(d.f){S[d.f]=d.v;save();render(1)}else if(d.to){skip=+d.to;render();$('#pick').scrollIntoView({block:'nearest'})}
 else if(d.list)d.list==='ob'?ob():face();
 else if(d.seen){S.seen[d.seen]=Date.now();save()}
 else if(d.drop){S.no.push(d.drop);save();face()}
 else if(d.del){S.mine=S.mine.filter(v=>v.id!==d.del);S.like=S.like.filter(x=>x!==d.del);save();render(1);mine()}
 else if(d.unlike){S.like=S.like.filter(x=>x!==d.unlike);save();render(1);mine()}
 else if(d.back){S.no=S.no.filter(x=>x!==d.back);save();render(1);mine()}
 else if(d.a){A.t=$('#at').value;if(d.a==='b')A.b=A.b.includes(d.v)?A.b.filter(x=>x!==d.v):[...A.b,d.v];else A[d.a]=d.a==='z'?d.v==='1':d.a==='min'?+d.v:d.v;addForm()}
 else if(d.do)DO[d.do]()});
$('#addBtn').onclick=addStart;$('#mineBtn').onclick=mine;$('#dlgX').onclick=close;
$('#dlg').addEventListener('click',e=>{if(e.target===$('#dlg'))close()});
$('#lucky').onclick=()=>{const n=now(),r=a=>a[Math.floor(Math.random()*a.length)];S.pose=r(n==='n'?['z','b']:n==='w'?['b','z','s']:['c','m','s','z']);S.min=r([5,10,10,15]);seed=Date.now()%1e9;save();render(1);toast(`${POSE[S.pose]}，${S.min} 分鐘。按開始就好`)};
(async()=>{const q=location.href.split(/[?&]add=/)[1];
 try{const r=await fetch('videos.json',{cache:'no-cache'});if(!r.ok)throw 0;V=await r.json()}catch(e){$('#pick').innerHTML='<div class="big"><div class="in"><h2>影片清單沒有載入</h2><p>確認網路後再試一次。</p><button type="button" class="go" onclick="location.reload()">重新載入</button></div></div>';return}
 S.mine=S.mine.filter(m=>!V.some(v=>v.id===m.id));render(1);
 if(q){history.replaceState(null,'',location.pathname);let t=q;try{if(/^https?%3A/i.test(q))t=decodeURIComponent(q)}catch(e){}if(!pickUrl(t))try{t=decodeURIComponent(q)}catch(e){}addRead(t)}})();
