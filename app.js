'use strict';
const $=s=>document.querySelector(s),KEY='move-v1';
const PL={b:'床',m:'墊',c:'椅',s:'站'},IN={b:'床上',m:'墊上',c:'椅子',s:'站著'},
MIN={5:[180,420],10:[480,780],15:[600,1260],30:[1500,2340],45:[2400,3120],60:[3120,3990]},
MID={5:300,10:600,15:900,30:1800,45:2700,60:3600},
// 動作：l 只躺、t 只坐、x 坐和躺、空白 會跪或站、? 還不確定
MV={b:{'':'都可以',l:'只躺',t:'只坐'},m:{'':'都可以',x:'坐或躺',l:'只躺',t:'只坐'}},
MVT={c:'椅子的影片都是坐著做',s:'全程站著，不用躺下'},
ML={l:'只躺',t:'只坐',x:'坐和躺','':'會跪或站'},
WHEN={auto:'看現在時間',w:'起床',n:'睡前',o:'其他時間'},
KIND={'':'都可以',s:'伸展',p:'肌力',a:'有氧'},KA={s:'伸展',p:'肌力',a:'有氧',f:'臉部'},
PART={'':'不限',neck:'肩頸',hunch:'駝背',back:'背',waist:'腰',hip:'髖',leg:'腿',core:'核心腹肌',full:'全身'},
LV={'':'都可以',1:'只要輕鬆的'};
const IC={plus:'M12 5v14M5 12h14',list:'M5 7.5h14M5 12h14M5 16.5h9',no:'M7 7l10 10M17 7 7 17',swap:'M5 9h12.5M14 5.5 17.5 9 14 12.5M19 15H6.5M10 11.5 6.5 15l3.5 3.5',heart:'M12 19.5S4.5 15 4.5 9.3A4 4 0 0 1 12 7.4a4 4 0 0 1 7.5 1.9c0 5.700-7.500 10.200-7.500 10.200z'};
const ic=(n,s=26)=>`<svg class="i" aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24"><path d="${IC[n]}"/></svg>`,
PLAY='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 5.300v13.400a.9.9 0 0 0 1.400.75l10-6.700a.9.9 0 0 0 0-1.500l-10-6.700A.9.9 0 0 0 8 5.300z"/></svg>';
const hour=new Date().getHours();
let V=[],S=Object.assign({place:hour>=21||hour<9?'b':'m',min:10,mv:'',when:'auto',kind:'',part:'',lv:'',like:[],no:[],mine:[],seen:{}},load());
let list=[],skip=0,seed=Date.now()%1e9,undo=null,tt,E=null,opt='';

function load(){let o;try{o=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}
 // 舊版把「懶懶」當成姿勢，換成墊上「坐或躺」
 if(o.pose){if(o.pose==='z'){o.place='m';o.mv='x'}else o.place=o.pose;delete o.pose}
 if(Array.isArray(o.mine))o.mine=o.mine.map(old);return o}
function old(v){v={...v};if(!v.m)v.m=v.min||near(v.s);if('z'in v){if(v.z)v.l='x';delete v.z}delete v.min;if(v.u&&v.q===undefined)v.q=1;v.u=1;return v}
function near(s){return s<450?5:s<790?10:s<1380?15:s<2370?30:s<3120?45:60}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));return true}catch(e){toast('這支手機存不下了，請刪掉幾張自己選的封面');return false}}
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const rnd=k=>{let h=seed;for(const c of k)h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>13;h=Math.imul(h,1540483477);return((h^h>>>15)>>>0)/4294967296};
const all=()=>S.mine.concat(V),find=id=>all().find(v=>v.id===id),mm=s=>Math.max(1,Math.round(s/60));
const yt=id=>/^[\w-]{11}$/.test(id),link=v=>yt(v.id)?`https://www.youtube.com/watch?v=${v.id}`:v.url;
const now=()=>{if(S.when!=='auto')return S.when;const h=new Date().getHours();return h>=5&&h<10?'w':h>=21||h<3?'n':'o'};
const inMin=(v,m)=>v.m?v.m===+m:v.s>=MIN[m][0]&&v.s<MIN[m][1];
const inMv=(v,k)=>!k||(k==='x'?['l','t','x'].includes(v.l):v.l===k);
const fits=(v,o)=>v.k!=='f'&&!v.ob&&v.p.includes(o.place)&&(!MV[o.place]||inMv(v,o.mv));
const long=v=>v.q?(v.m===5?'短片':`約 ${v.m} 分鐘`):`${mm(v.s)} 分鐘`;

/* ---------- 推薦 ---------- */
// 不符合的條件，空陣列代表完全符合
function miss(vs,o){const r=[];
 if(o.kind&&!vs.some(v=>v.k===o.kind))r.push('種類');
 if(o.part&&!vs.some(v=>v.b.includes(o.part)))r.push('部位');
 if(o.lv&&vs.some(v=>v.v>1))r.push('強度');
 if(o.when!=='auto'){const n=now();if(vs.some(v=>v.w&&!v.w.includes(n)&&(n==='w'||n==='n'))||n==='n'&&vs.some(v=>v.k==='a'&&v.v>1))r.push('時機')}
 return r}
function score(v){const n=now();let x=rnd(v.id)*2.5;
 if(S.like.includes(v.id))x+=6;if(v.u)x+=7;if(v.f)x+=2.5;if(v.v>1)x-=1.5;
 if(v.p[0]===S.place)x+=1.5;                     // 真的在床上拍的，排在「床」前面
 if(!/（英文）$/.test(v.t)&&!/^[\x00-\x7f]*$/.test(v.ch))x+=1;
 if(v.w)x+=v.w.includes(n)?2.5:n==='o'?-.5:-4;if(n==='n'&&v.k==='a')x-=3;
 if(S.seen[v.id]&&Date.now()-S.seen[v.id]<72e6)x-=5;return x}
// 幾支短的接成一段長的
function combos(o){const pool=all().filter(v=>yt(v.id)&&!v.q&&!v.st&&v.s>=180&&fits(v,o)&&!S.no.includes(v.id)),out=[],used={},keys=new Set;
 if(o.min<15||pool.length<2)return out;const[lo,hi]=MIN[o.min];
 for(let i=0;i<4000&&out.length<8;i++){const n=o.min<=30?2+(i&1):o.min<=45?2+i%3:3+i%3,vs=[];let s=0;
  for(let j=0;j<n;j++){const v=pool[Math.floor(rnd(`c${i}.${j}`)*pool.length)];if(!vs.includes(v)&&s+v.s<hi){vs.push(v);s+=v.s}}
  if(vs.length<2||s<lo)continue;const id=vs.map(v=>v.id).sort().join('+');
  if(keys.has(id)||S.no.includes(id)||vs.some(v=>(used[v.id]||0)>1)||miss(vs,o).length)continue;
  // 用力的放中間，助眠的放最後
  const hard=vs.filter(v=>v.k!=='s'),easy=vs.filter(v=>v.k==='s').sort((a,b)=>(a.w==='n')-(b.w==='n'));
  keys.add(id);vs.forEach(v=>used[v.id]=(used[v.id]||0)+1);
  out.push({id,combo:hard.length?[...easy.slice(0,-1),...hard,...easy.slice(-1)]:easy,s,x:vs.reduce((a,v)=>a+score(v),0)/vs.length-(n>3?1:0)})}
 return out.sort((a,b)=>b.x-a.x)}
const cell=o=>all().filter(v=>fits(v,o)&&inMin(v,o.min)&&!S.no.includes(v.id));
function build(o=S){const base=cell(o).filter(v=>!v.st).map(v=>({id:v.id,v,s:v.s,x:score(v),miss:miss([v],o)}));
 const by=(a,b)=>b.x-a.x,hit=base.filter(r=>!r.miss.length).sort(by);
 if(hit.length<3||o.min>=45)hit.push(...combos(o));
 if(hit.length<3)hit.push(...base.filter(r=>r.miss.length).sort((a,b)=>a.miss.length-b.miss.length||by(a,b)));
 return hit}

/* ---------- 封面 ---------- */
function embed(u){try{const x=new URL(u),h=x.hostname,m=x.pathname.match(/^\/(?:[^/]+\/)?(p|reels?|tv)\/([\w-]+)/);
 if(/(^|\.)instagram\.com$/.test(h)&&m)return{src:`https://www.instagram.com/${m[1]==='reels'?'reel':m[1]}/${m[2]}/embed/`,w:330,x:0,y:54,z:1};
 if(/(^|\.)(facebook\.com|fb\.watch)$/.test(h)){const tall=/\/(reel|share\/r)\//.test(x.pathname);return{src:`https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(u)}&show_text=false&width=330`,w:330,x:tall?0:72,y:tall?120:0,z:tall?1:1.77}}
 }catch(e){}return null}
function cover(v,small){const c=v.c??2,blk=`<i class="blk">${PL[v.p[0]]}</i>`;
 if(c==='i'&&v.img)return`<img src="${v.img}" alt="">`;if(c==='x')return blk;
 if(yt(v.id)){const n=c||'default',mq=`https://i.ytimg.com/vi/${v.id}/mq${n}.jpg`,at=`${v.x??50}% 50%`;
  return`<img src="${small?mq:`https://i.ytimg.com/vi/${v.id}/maxres${n}.jpg`}" data-mq="${mq}" alt=""${small?' loading="lazy"':''} style="object-position:${at}${small?'':`;background-image:url(${mq});background-position:${at}`}">`}
 const m=c==='e'&&embed(v.url);return m?`${blk}<span class="em" data-e="${m.w},${m.x},${m.y},${m.z}"><iframe src="${esc(m.src)}" loading="lazy" scrolling="no" tabindex="-1" aria-hidden="true" title=""></iframe></span>`:blk}
function fit(root){root.querySelectorAll('.em').forEach(e=>{const[w,x,y,z]=e.dataset.e.split(',').map(Number),k=e.clientWidth/w*z;e.firstChild.style.transform=`scale(${k}) translate(${-x}px,${-y}px)`})}
// YouTube 沒有高畫質畫面時會回一張 120 寬的灰圖，改用小張的
const lowres=e=>{const i=e.target;if(i.tagName==='IMG'&&i.dataset.mq&&i.src!==i.dataset.mq&&(e.type==='error'||i.naturalWidth===120))i.src=i.dataset.mq};
document.addEventListener('error',lowres,true);document.addEventListener('load',lowres,true);

/* ---------- 時鐘 ---------- */
const at=(m,r=157)=>{const a=m*Math.PI/30;return[50+r*Math.sin(a)/3.66,50-r*Math.cos(a)/3.66]};
const arc=(m,r,sw)=>`<svg viewBox="12 12 366 366" aria-hidden="true"${sw?` style="stroke-width:${sw}"`:''}><circle class="t" cx="195" cy="195" r="${r}"/><circle class="a" cx="195" cy="195" r="${r}" pathLength="60" stroke-dasharray="${m>=60?'60 0':`${m} 60`}"/></svg>`;
function dial(el,m,pic,go,label){if(!el.querySelector('.ph'))el.innerHTML=arc(m,157)+'<div class="ph"></div>'+Object.keys(MIN).map(k=>{const[x,y]=at(k);return`<button type="button" class="n" data-min="${k}" aria-label="${k} 分鐘" style="left:${x}%;top:${y}%">${k}</button>`}).join('')+'<span class="gw"></span>';
 el.querySelector('.a').setAttribute('stroke-dasharray',m>=60?'60 0':`${m} 60`);
 el.querySelectorAll('.n').forEach(b=>{const k=+b.dataset.min;b.setAttribute('aria-pressed',k===m);b.classList.toggle('in',k<m||k===60)});
 const ph=el.querySelector('.ph');if(ph.dataset.k!==pic){ph.dataset.k=pic;ph.innerHTML=pic}
 el.querySelector('.gw').innerHTML=go.replace('class="go"',`class="go" aria-label="${esc(label)}"`);fit(el)}
const goLink=v=>`<a class="go" href="${esc(link(v))}" target="_blank" rel="noopener" data-seen="${esc(v.id)}">${PLAY}</a>`;

/* ---------- 首頁 ---------- */
function render(re){if(re){list=build();skip=0}document.body.dataset.p=S.place;
 $('meta[name=theme-color]').content=getComputedStyle(document.body).getPropertyValue('--bg').trim();
 $('#place').innerHTML=Object.keys(PL).map(k=>`<button type="button" data-place="${k}" aria-pressed="${S.place===k}">${PL[k]}</button>`).join('');
 const o=MV[S.place];$('#mv').className=o?'mv':'mv txt';
 $('#mv').innerHTML=o?Object.keys(o).sort((a,b)=>(a!=='')-(b!=='')).map(k=>`<button type="button" data-mv="${k}" aria-pressed="${S.mv===k}">${o[k]}</button>`).join(''):`<p>${MVT[S.place]}</p>`;
 more();const n=list.length;
 if(!n){dial($('#dial'),S.min,`<i class="blk">${PL[S.place]}</i>`,'','');$('#pick').innerHTML='<h2>這一格的影片都被你換掉了</h2><p>換個時長，或到右上角的清單把影片加回來。</p>';$('#act').innerHTML='';return}
 const r=list[skip%n],c=r.combo,v=r.v||c[0],like=S.like.includes(r.id),t=c?`${c.length} 支接著做，共 ${mm(r.s)} 分鐘`:v.t;
 dial($('#dial'),S.min,cover(v),c?`<button type="button" class="go" data-do="combo">${PLAY}</button>`:goLink(v),'開始：'+t);
 const sub=c?c.map(x=>esc(x.t)).join('、'):`${esc(v.ch)}，${long(v)}${v.v>1?'，稍微累':''}`,cnt=cell(S).length;
 $('#pick').className='pick'+(t.length>16?' long':'');
 $('#pick').innerHTML=`<h2>${esc(t)}</h2><p><span>${sub}</span>${cnt>1?`<button type="button" data-do="all">看全部 ${cnt} 支</button>`:''}</p>${r.miss&&r.miss.length?`<small>最接近的一支，${r.miss.join('和')}不完全符合</small>`:''}`;
 $('#act').innerHTML=`<button type="button" data-do="next">${ic('swap',22)}換一支</button><button type="button" data-do="like" aria-pressed="${like}">${ic('heart',22)}${like?'已喜歡':'喜歡'}</button><button type="button" data-do="no">${ic('no',22)}不愛</button>`;
 const nx=n>1&&list[(skip+1)%n],nv=nx&&(nx.v||nx.combo[0]);if(nv&&yt(nv.id)&&typeof(nv.c??2)==='number')new Image().src=`https://i.ytimg.com/vi/${nv.id}/maxres${(nv.c??2)||'default'}.jpg`}
function rowIn(v,s){return`<span class="ring"${s?'':` data-p="${v.p[0]}"`}>${arc(s?near(s):v.m||near(v.s),168,24)}<span class="ph">${cover(v,1)}</span></span>`}
const rowLink=(v,sub)=>`<a class="row" href="${esc(link(v))}" target="_blank" rel="noopener" data-seen="${esc(v.id)}">${rowIn(v)}<span><b>${esc(v.t)}</b><small>${sub||`${esc(v.ch)}，<i>${long(v)}</i>${v.l!==undefined&&MV[v.p[0]]?'，<i>'+(ML[v.l]||'動作還不確定')+'</i>':''}`}</small></span></a>`;
function more(){const vs=cell(S).sort((a,b)=>score(b)-score(a)),ok=vs.filter(v=>!v.st&&!miss([v],S).length),st=vs.filter(v=>v.st),ot=vs.filter(v=>!v.st&&miss([v],S).length);
 const chip=(n,t,o)=>`<fieldset><legend>${t}</legend><div class="pill">${Object.keys(o).sort((a,b)=>(a!==''&&a!=='auto')-(b!==''&&b!=='auto')).map(k=>`<button type="button" data-f="${n}" data-v="${k}" aria-pressed="${String(S[n])===k}">${o[k]}</button>`).join('')}</div></fieldset>`,
 mv=MV[S.place]&&S.mv?MV[S.place][S.mv]+'，':'',L=a=>a.map(v=>`<div class="li">${rowLink(v)}</div>`).join('');
 $('#more').innerHTML=`<h2 id="allT">${IN[S.place]}，${mv}${S.min} 分鐘</h2>${L(ok)||'<p class="note">這一格沒有剛好這麼長的單支影片，所以幫你把幾支接起來。</p>'}${ot.length?`<h2>條件差一點的</h2>${L(ot)}`:''}${st.length?`<h2>坐著為主，中間會離開椅子</h2><p class="note">這幾支不會主動推薦給你。</p>${L(st)}`:''}
 <h2>其他</h2><div class="pill"><button type="button" data-do="lucky">幫我決定</button><button type="button" data-do="ob">開書式伸展</button><button type="button" data-do="face">下巴和臉部放鬆</button></div>
 <h2>想更精準一點</h2>${chip('when','什麼時候',WHEN)+chip('kind','想做什麼',KIND)+chip('part','哪個部位',PART)+chip('lv','強度',LV)}`;fit($('#more'))}

/* ---------- 小視窗 ---------- */
function toast(t,back){undo=back||null;const b=$('#toast');($('#dlg').open?$('#dlg'):document.body).append(b);b.innerHTML=`<span>${esc(t)}</span>${back?'<button type="button">復原</button>':''}`;b.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>b.classList.remove('on'),back?6000:3200)}
function open(t,h,p){const d=$('#dlg'),same=d.open&&$('#dlgT').textContent===t,y=d.scrollTop;$('#dlgT').textContent=t;d.dataset.p=p||S.place;$('#dlgB').innerHTML=`<div class="sheet">${h}</div>`;if(!d.open)d.showModal();d.scrollTop=same?y:0;fit(d)}
const close=()=>$('#dlg').close();
$('#dlg').addEventListener('close',()=>{document.body.append($('#toast'));$('#dlgB').innerHTML='';E=null});
function drop(id){const l=S.like.slice();S.no.push(id);S.like=S.like.filter(x=>x!==id);save();const k=skip;list=list.filter(r=>r.id!==id&&!(r.combo&&r.combo.some(v=>v.id===id)));if(list.length<3)list=build();skip=list.length?k%list.length:0;render();
 toast('不會再推薦這支',()=>{S.no=S.no.filter(x=>x!==id);S.like=l;save();render(1)})}
function face(){open('下巴和臉部放鬆',`<p class="note">動作放輕，張嘴會痛就停下來。</p>`+all().filter(v=>v.k==='f'&&!S.no.includes(v.id)).map(v=>`<div class="li">${rowLink(v,`${esc(v.ch)}，${long(v)}`)}<button type="button" data-drop="${esc(v.id)}">不愛</button></div>`).join(''))}
function ob(){open('開書式伸展',`<p>側躺、膝蓋彎起，下面的腿不動，上面的手像翻書一樣往後打開，眼睛跟著手走。床上或墊上都可以做。</p>`+all().filter(v=>v.ob).map(v=>`<div class="li">${rowLink(v)}</div>`).join(''))}
function mine(){const rows=(a,btn,k)=>a.map(id=>{const v=find(id),c=!v&&id.includes('+')?id.split('+').map(find).filter(Boolean):null;if(!v&&!(c&&c.length))return'';
  return`<div class="li">${v?rowLink(v):`<div class="row">${rowIn(c[0],c.reduce((a,x)=>a+x.s,0))}<span><b>${esc(c.map(x=>x.t).join('、'))}</b><small>${c.length} 支接著做</small></span></div>`}<button type="button" data-${k}="${esc(id)}">${btn}</button></div>`}).join('');
 const e=t=>`<p class="note">${t}</p>`;
 open('我的清單',`<h3 class="sub">我加的</h3><div class="big">${rows(S.mine.map(v=>v.id),'修改','edit')||e('還沒有。看到喜歡的影片，複製連結，再按首頁右上角的加號。')}</div><h3 class="sub">喜歡的</h3>${rows(S.like,'取消','unlike')||e('還沒有。推薦影片下面按「喜歡」，之後會優先出現。')}<h3 class="sub">不愛的</h3>${rows(S.no,'加回來','back')||e('沒有。')}<h3 class="sub">備份</h3><p class="note">清單只存在這支手機。太久沒開這一頁，iPhone 可能會自動清掉，偶爾備份一下比較安心。自己選的封面照片不會一起備份。</p><button type="button" class="b2" data-do="backup">複製備份文字</button><textarea id="rs" rows="2" aria-label="備份文字" placeholder="要還原時，把備份文字貼在這裡"></textarea><button type="button" class="b2" data-do="restore">還原備份</button>`)}

/* ---------- 加影片 ---------- */
function pickUrl(t){const m=String(t||'').match(/https?:\/\/[^\s"'<>]+/);return m?m[0]:''}
function ytId(u){try{const x=new URL(u),h=x.hostname.replace(/^(www|m|music)\./,'');let id='';if(h==='youtu.be')id=x.pathname.slice(1,12);else if(h==='youtube.com')id=x.searchParams.get('v')||(x.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]{11})/)||[])[1]||'';return yt(id)?id:''}catch(e){return''}}
// 去掉分享時多出來的追蹤碼，同一支影片才認得出來
function tidy(u){try{const x=new URL(u);x.hash='';const k={};for(const n of['v','story_fbid','id','fbid'])if(x.searchParams.has(n))k[n]=x.searchParams.get(n);x.search=/facebook\.com$/.test(x.hostname)?new URLSearchParams(k).toString():/(instagram\.com|threads\.(net|com))$/.test(x.hostname)?'':x.search;return x.href}catch(e){return u}}
const FROM=[[/(^|\.)threads\.(net|com)$/,'脆'],[/(^|\.)instagram\.com$/,'IG'],[/(^|\.)(facebook\.com|fb\.watch)$/,'臉書']];
const from=u=>{const h=new URL(u).hostname;return(FROM.find(f=>f[0].test(h))||[0,h.replace(/^www\./,'')])[1]};
function addStart(auto){open('加影片',`<button type="button" class="b2 b1" data-do="paste">貼上剛複製的連結</button>
 <ol class="steps"><li><b>1</b>在 YouTube、IG、臉書或脆，按分享</li><li><b>2</b>按「複製連結」</li><li><b>3</b>回到這裡，按右上角的加號，再按「貼上」</li></ol>
 <p class="note">貼上就存好了，會自動幫你分類和配封面。</p><label for="u">也可以自己貼在這裡</label><input id="u" inputmode="url" autocomplete="off" placeholder="影片連結"><button type="button" class="b2" data-do="read">加入</button>`);
 if(auto)paste(1)}
async function paste(quiet){let t='';try{t=await navigator.clipboard.readText()}catch(e){if(!quiet)toast('請長按下面的欄位，選「貼上」');return}
 if(pickUrl(t))addRead(t);else if(!quiet)toast('剛才複製的不是影片連結')}
function guess(t,s){const has=r=>r.test(t),m=t.match(/(\d{1,3})\s*(?:分|min)/i),g={};
 g.m=s?near(s):m?near(m[1]*60):5;
 g.k=has(/顳顎|臉|脸|面部|下顎|下颌|下巴|咀嚼肌|咬肌|\bface\b|\bjaw\b|tmj/i)?'f':has(/有氧|燃脂|消脂|慢跑|走路|踏步|步行|cardio|walk|hiit|tabata/i)?'a':has(/腹|核心|肌力|訓練|训练|皮拉提斯|普拉提|馬甲|马甲|翹臀|翘臀|提臀|瘦|\babs?\b|core|strength|pilates|toning/i)?'p':'s';
 g.p=has(/開書|翻書/)||has(/床|\bbed\b/i)?'b':g.k==='f'||has(/椅|坐姿|座位|辦公室|办公室|chair/i)||has(/seated|sitting/i)&&has(/senior/i)?'c':has(/站|走路|慢跑|踏步|步行|八段錦|(不用|免用).{0,2}墊|standing|walk|\bsteps?\b|jog/i)?'s':'m';
 // 只有片名講清楚躺或坐才標，其他留給人看過再點
 g.l=g.p==='c'?'t':g.p==='s'?'':g.k==='s'&&has(/躺|開書|翻書|側躺|lying|supine|laying/i)?'l':has(/坐著|坐着|盤腿|seated|sitting/i)?'t':'?';
 const P={neck:/肩|頸|颈|neck|shoulder/i,hunch:/駝背|驼背|圓肩|圆肩|含胸|體態|posture/i,back:/背|脊|胸椎|back|spine/i,waist:/腰/,hip:/髖|髋|臀|骨盆|胯|\bhips?\b|glute/i,leg:/腿|膝|leg/i,core:/腹|核心|肚|馬甲|马甲|core|\babs?\b/i};g.b=Object.keys(P).filter(k=>has(P[k]));if(!g.b.length)g.b=['full'];return g}
// 用 YouTube 官方播放器讀片名、頻道和真正的長度，不用帳號也不用金鑰
let api;function ytApi(){return api||(api=new Promise((ok,no)=>{const s=document.createElement('script');window.onYouTubeIframeAPIReady=()=>{$('#yt').innerHTML='<div></div>';const p=new YT.Player($('#yt').firstChild,{width:200,height:200,events:{onReady:()=>ok(p)}})};s.src='https://www.youtube.com/iframe_api';s.onerror=()=>{api=null;no()};document.head.append(s)}))}
async function ytInfo(id){const end=Date.now()+9000,wait=ms=>new Promise(r=>setTimeout(r,ms));
 const name=fetch('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent('https://www.youtube.com/watch?v='+id)).then(r=>r.ok?r.json():{}).then(j=>({t:j.title,ch:j.author_name})).catch(()=>({}));
 let d={};try{const p=await Promise.race([ytApi(),wait(6000).then(()=>{throw 0})]);p.cueVideoById(id);while(Date.now()<end){await wait(120);const x=p.getVideoData&&p.getVideoData();if(x&&x.video_id===id&&p.getDuration()>0){d={s:Math.round(p.getDuration()),t:x.title,ch:x.author};break}}}catch(e){}
 const n=await Promise.race([name,wait(4000).then(()=>({}))]);return{t:n.t||d.t||'',ch:n.ch||d.ch||'',s:d.s||0}}
// 片名只留中文重點，括號、標籤和後面的英文都拿掉
const HAN=/[\u3400-\u9fff]/;
function trim(t){const y=t.replace(/【[^】]*】|\{[^}]*\}|｛[^｝]*｝|\[[^\]]*\]|#\S+/g,' ').split(/[｜|]/).map(q=>q.trim()).filter(Boolean);let x=y.length>1&&y[0].length<7?`${y[0]} ${y[1]}`:y[0]||t;
 let e=x.length-1;while(e>=0&&!HAN.test(x[e]))e--;
 const rest=x.slice(e+1);if(e>=0&&(rest.match(/[A-Za-z]{2,}/g)||[]).length>1)x=x.slice(0,e+1)+(rest.match(/^[)）！!？?。]+/)||[''])[0];
 return(x.replace(/\s+/g,' ').trim()||t).slice(0,60)}
const chan=c=>HAN.test(c)?c.replace(/[A-Za-z][A-Za-z\s.&'’-]*/g,' ').replace(/\s+/g,' ').trim()||c:c;
async function addRead(raw){let url=pickUrl(raw);if(!url){addStart();toast('沒有看到連結，請貼上 https 開頭的網址');return}
 url=tidy(url);const id=ytId(url);if(!id&&!/^https:\/\//.test(url)){addStart();toast('只能加 https 開頭的連結');return}
 const key=id||url,had=find(key);
 if(had&&!had.u){S.no=S.no.filter(x=>x!==key);if(!S.like.includes(key))S.like.push(key);save();show(had);close();toast('片庫已經有這支，幫你加到喜歡');return}
 if(had){S.no=S.no.filter(x=>x!==key);edit(key,'這支加過了');return}
 const src=id?'YouTube':from(url),words=String(raw).replace(/https?:\/\/\S+/g,' ').trim();
 const v={id:key,url,t:'',ch:src,s:300,q:1,v:1,u:1,...guess(words),c:id?2:embed(url)&&!/\/share\//.test(url)?'e':'x'};
 const put=()=>{S.mine=[v,...S.mine.filter(x=>x.id!==key)];S.no=S.no.filter(x=>x!==key);return save()};
 if(id){open('加影片','<p>正在看這支影片的名稱和長度…</p>');const i=await ytInfo(id).catch(()=>({t:'',ch:'',s:0}));Object.assign(v,guess(`${i.t} ${words}`,i.s),{t:trim(i.t),ch:chan(i.ch)||src});if(i.s){v.s=i.s;delete v.q}else v.s=MID[v.m]}
 const named=!!v.t;if(!v.t)v.t=words.slice(0,40)||(/\w$/.test(src)?`${src} 影片`:`${src}影片`);
 if(!put())return;show(v);edit(key,'加好了',id&&named?'幫你分好類了，不對再點一下改':id?'已經存好，但沒讀到片名，可以自己改':'已經存好。這裡看不到貼文內容，先猜一個分類，不對再點一下改')}
// 讓首頁停在剛加的這支
function show(v){if(v.k!=='f'){S.place=v.p.includes(S.place)?S.place:v.p[0];S.min=v.m||near(v.s);if(!MV[S.place]||!inMv(v,S.mv))S.mv='';S.kind=S.part=S.lv='';S.when='auto';save()}
 list=build();const i=list.findIndex(r=>r.id===v.id);if(i>0)list.unshift(...list.splice(i,1));skip=0;render()}
function edit(id,title,note){const v=S.mine.find(x=>x.id===id);if(!v)return;E={id,title:title||'修改這支影片',note:note===undefined?'點一下就能改，改了馬上存':note};opt='';draw()}
function draw(){const v=S.mine.find(x=>x.id===E.id),t=yt(v.id),mvs=v.p==='b'||v.p==='m';
 const O={p:PL,l:ML,k:KA,b:Object.fromEntries(Object.entries(PART).filter(x=>x[0]))},Q={p:'在哪裡做',l:'做什麼動作',k:'哪一種',b:'哪個部位，可以選很多個'},on=(n,k)=>n==='b'?v.b.includes(k):v[n]===k;
 const lab={p:PL[v.p],l:ML[v.l]||'動作還不確定',k:KA[v.k],b:v.b.map(x=>PART[x]).join('、')};
 const cov=[...(t?[[1],[2],[3]].map(([n])=>[n,`<img src="https://i.ytimg.com/vi/${v.id}/mq${n}.jpg" alt="影片畫面 ${n}">`]):embed(v.url)?[['e','貼文<br>畫面']]:[]),['i',v.img?`<img src="${v.img}" alt="你選的照片">`:'相簿'],['x','用色塊']];
 open(E.title,`<p>${E.note}</p><div class="dial" id="ed"></div><input class="name" id="nm" aria-label="影片名稱" value="${esc(v.t)}"><p>${esc(v.ch)}，${long(v)}</p>
 <div class="pill">${['p','l','k','b'].filter(n=>n!=='l'||mvs).map(n=>`<button type="button" data-opt="${n}" aria-expanded="${opt===n}">${lab[n]}</button>`).join('')}</div>
 ${opt?`<div class="opts"><p>${Q[opt]}</p><div class="pill">${Object.keys(O[opt]).sort((a,b)=>(a==='')-(b==='')).map(k=>`<button type="button" data-set="${k}" aria-pressed="${on(opt,k)}">${O[opt][k]}</button>`).join('')}</div></div>`:''}
 <p style="margin-top:22px">換封面</p><div class="cov">${cov.map(([k,h])=>`<button type="button" data-cov="${k}" aria-pressed="${String(v.c)===String(k)}"${typeof k==='number'?` aria-label="影片畫面 ${k}"`:''}>${h}</button>`).join('')}</div>
 <button type="button" class="b2" data-do="done">好了</button><button type="button" class="b2" style="background:none;text-decoration:underline;text-underline-offset:5px" data-del="${esc(v.id)}">刪掉這支</button>`,v.p);
 dial($('#ed'),v.m||near(v.s),cover(v),goLink(v),'開始：'+v.t)}
function change(f){const v=S.mine.find(x=>x.id===E.id);const n=$('#nm');if(n&&n.value.trim())v.t=n.value.trim();f(v);const ok=save();show(v);draw();return ok}
function photo(file){const u=URL.createObjectURL(file),i=new Image;i.onload=()=>{const c=document.createElement('canvas'),s=Math.min(i.naturalWidth,i.naturalHeight);c.width=c.height=480;c.getContext('2d').drawImage(i,(i.naturalWidth-s)/2,(i.naturalHeight-s)/2,s,s,0,0,480,480);URL.revokeObjectURL(u);const d=c.toDataURL('image/jpeg',.78);if(E&&!change(v=>{v.img=d;v.c='i'})){change(v=>{delete v.img;v.c='x'})}};i.onerror=()=>toast('這張照片打不開，換一張試試');i.src=u}
async function copy(t,ok){try{await navigator.clipboard.writeText(t);toast(ok)}catch(e){toast('沒辦法自動複製，請長按選取')}}
function combo(r){const c=r.combo;c.forEach(v=>S.seen[v.id]=Date.now());save();open(`${c.length} 支接著做`,`<iframe class="play" src="https://www.youtube.com/embed/${c[0].id}?playlist=${c.slice(1).map(v=>v.id).join(',')}&autoplay=1&playsinline=1&rel=0" title="影片播放" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><p class="note">播完會自動接下一支。也可以點下面，單獨在 YouTube 開。</p>`+c.map(v=>`<div class="li">${rowLink(v)}</div>`).join(''))}
function restore(){try{const o=JSON.parse($('#rs').value),ids=a=>Array.isArray(a)?a.filter(x=>typeof x==='string'):[];if(!Array.isArray(o.mine))throw 0;
  S.mine=o.mine.filter(v=>v&&typeof v.id==='string'&&(yt(v.id)||/^https:\/\//.test(v.url))&&typeof v.t==='string'&&v.s>0&&typeof v.p==='string'&&/^[bcms]$/.test(v.p)&&typeof v.k==='string'&&/^[spaf]$/.test(v.k)&&Array.isArray(v.b)).map(old).map(v=>({id:v.id,url:String(v.url||''),t:v.t,ch:String(v.ch||''),s:+v.s,p:v.p,k:v.k,b:v.b.filter(x=>PART[x]),v:+v.v||1,u:1,m:MIN[v.m]?+v.m:near(v.s),l:v.l in ML?v.l:'?',c:[0,1,2,3,'e','x'].includes(v.c)?v.c:yt(v.id)?2:'x',...(v.q?{q:1}:{})}));S.like=ids(o.like);S.no=ids(o.no);save();render(1);close();toast('還原好了')}catch(e){toast('這段文字不是備份，請重新複製完整內容')}}

/* ---------- 點擊 ---------- */
const DO={next(){if(list.length<2){toast('這一格只剩這支了');return}skip=(skip+1)%list.length;render();if(!skip)toast('都看過一輪了，從頭開始')},
 like(){const id=list[skip].id;S.like=S.like.includes(id)?S.like.filter(x=>x!==id):[...S.like,id];save();render()},
 no(){drop(list[skip].id)},combo(){combo(list[skip])},all(){$('#allT').scrollIntoView({behavior:'smooth'})},ob,face,paste(){paste()},read(){addRead($('#u').value)},done:close,
 lucky(){const n=now(),r=a=>a[Math.floor(Math.random()*a.length)];S.place=r(n==='n'?['b','b','m']:n==='w'?['b','s','m']:['c','m','s']);S.mv='';S.min=r([5,10,10,15]);seed=Date.now()%1e9;save();render(1);scrollTo({top:0,behavior:'smooth'});toast(`${IN[S.place]}，${S.min} 分鐘。按播放就好`)},
 backup(){copy(JSON.stringify({mine:S.mine.map(({img,...v})=>v.c==='i'?{...v,c:yt(v.id)?2:'x'}:v),like:S.like,no:S.no}),'複製好了，貼到備忘錄存著')},restore};
document.addEventListener('click',e=>{const b=e.target.closest('button,a');if(!b)return;const d=b.dataset;
 if(b.closest('#toast')){const f=undo;$('#toast').classList.remove('on');if(f)f();return}
 if(d.place){S.place=d.place;if(!MV[S.place]||!(S.mv in MV[S.place]))S.mv='';save();render(1)}
 else if(d.min){if(b.closest('#ed'))change(v=>{v.m=+d.min;if(v.q)v.s=MID[d.min]});else{S.min=+d.min;save();render(1)}}
 else if(d.mv!==undefined){S.mv=d.mv;save();render(1)}
 else if(d.f){S[d.f]=d.v;save();render(1);toast(list[0]&&list[0].miss&&list[0].miss.length?'沒有完全符合的，先放最接近的':'改好了，往上看推薦')}
 else if(d.seen){S.seen[d.seen]=Date.now();save()}
 else if(d.drop){S.no.push(d.drop);save();face()}
 else if(d.edit)edit(d.edit)
 else if(d.del){const old=S.mine.slice(),l=S.like.slice();S.mine=S.mine.filter(v=>v.id!==d.del);S.like=S.like.filter(x=>x!==d.del);save();render(1);close();toast('刪掉了',()=>{S.mine=old;S.like=l;save();render(1)})}
 else if(d.unlike){S.like=S.like.filter(x=>x!==d.unlike);save();render(1);mine()}
 else if(d.back){S.no=S.no.filter(x=>x!==d.back);save();render(1);mine()}
 else if(d.opt){opt=opt===d.opt?'':d.opt;change(()=>{})}
 else if(d.set!==undefined){const o=opt;if(o!=='b')opt='';change(v=>{if(o==='b'){v.b=v.b.includes(d.set)?v.b.filter(x=>x!==d.set):[...v.b,d.set];if(!v.b.length)v.b=['full']}else{v[o]=d.set;if(o==='p')v.l=d.set==='c'?'t':d.set==='s'?'':v.l||'?'}})}
 else if(d.cov){if(d.cov==='i')$('#file').click();else change(v=>{v.c=/^\d$/.test(d.cov)?+d.cov:d.cov})}
 else if(d.do)DO[d.do]()});
document.addEventListener('change',e=>{if(e.target.id==='nm'&&E)change(()=>{});if(e.target.id==='file'){const f=e.target.files[0];e.target.value='';if(f)photo(f)}});
$('#addBtn').innerHTML=ic('plus');$('#mineBtn').innerHTML=ic('list');$('#dlgX').innerHTML=ic('no');
$('#addBtn').onclick=()=>addStart(1);$('#mineBtn').onclick=mine;$('#dlgX').onclick=close;
addEventListener('resize',()=>fit(document));
(async()=>{const q=location.href.split(/[?&]add=/)[1];
 try{const r=await fetch('videos.json',{cache:'no-cache'});if(!r.ok)throw 0;V=await r.json()}catch(e){$('#pick').innerHTML='<h2>影片清單沒有載入</h2><p>確認網路後再試一次。</p><button type="button" class="b2" onclick="location.reload()">重新載入</button>';return}
 S.mine=S.mine.filter(m=>!V.some(v=>v.id===m.id));render(1);
 if(q){history.replaceState(null,'',location.pathname);let t=q;try{if(/^https?%3A/i.test(q))t=decodeURIComponent(q)}catch(e){}if(!pickUrl(t))try{t=decodeURIComponent(q)}catch(e){}addRead(t)}})();
