{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
// X-ray, CT (two pages) and MRI are separate pages that share this file. PAGE and URLS are set in page.js; c2 is the second CT page. The X-ray page keeps the storage key used before the split
const KEY="cxr-trainer-v1"+(PAGE==="x"?"":"-"+PAGE),PM=PAGE==="c2"?"c":PAGE,N=CASES.length,ids=new Set(CASES.map(c=>c.id));
const GONE={read:"x",xray:"x",bone:"x",breast:"x",fix:"x",ct:"c",ctscan:"c",head:"c",abdomen:"c",mri:"m","brain-mri":"m","spine-mri":"m",knee:"m",prostate:"m",liver:"m",uterus:"m",wrist:"x",dental:"x",spine:"c2",pelvis:"c2",kidney:"c2"};if(PAGE==="c2")delete GONE.ctscan;
const pageN=k=>k==="c2"?["脊柱、骨盆和肾脏 CT","Spine, pelvis and kidney CT"]:PAGE==="c2"&&k==="c"?["胸部、头颅和腹部 CT","Chest, head and abdominal CT"]:MODS[k];
let moved=""; // Point to the right page when an address has moved
const otherRec=()=>Object.keys(S.c).filter(k=>!ids.has(k)&&S.c[k]&&S.c[k].step>1); // CT and MRI records left in the X-ray page from before the split
// Each section has its own numbering
const noIn=i=>i-CASES.findIndex(c=>c.rg===CASES[i].rg)+1,rgOf=i=>RG[CASES[i].rg];
const winsOf=c=>c.wins||RG[c.rg].wins||[],isM=c=>RG[c.rg].mod==="m"; // For MRI, a "window" is a sequence and can differ by case
const caseN=i=>T(rgOf(i).name[0]+" 第 "+noIn(i)+" 例",rgOf(i).name[1]+" case "+noIn(i));
// Case text in the current language; English text is in cases.en.js
const L=(c,k)=>LANG==="en"?(CASES_EN[c.id][k]||[]):k==="ai"?(c.ai||[]).map(a=>a.t):k==="truth"?(c.truth||[]).map(b=>b[4]):c[k];
// Values are stored in Chinese and translated for display, so switching language keeps old records valid
const EN={低:"Low",中:"Medium",高:"High",采纳:"Accept",否定:"Reject",存疑:"Unsure"},V_=x=>T(x,EN[x]||x);
const WHY_ZH=["选择主要依据","影像上能指出对应征象","片上看不到它说的征象","左右与片上标记不符","更像正常结构或重叠影","与临床情况不符","只是因为 AI 置信度高"];
const WHY_EN=["Choose your main reason","I can point to the finding on the film","I cannot see what it describes","Side does not match the marker","More likely normal or overlapping structures","Does not fit the clinical picture","Only because AI confidence is high"];
let S={cur:0,c:{},fx:{i:0,a:{}}};
let V={n:0,z:1,inv:false,s:20,w:"",o:{}};
const fresh=()=>({step:1,f1:{},none1:false,conf:"",dec:{},why:{},f2:null,none2:false,find:"",imp:""});
const st=i=>S.c[CASES[i].id]||(S.c[CASES[i].id]=fresh());
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const isBase=i=>i<BASE_N;

// Correct means every key finding is selected and nothing extra
function right(c,f,none){
  if(none)return !Object.keys(c.key).length;
  const ks=Object.keys(f);if(!ks.length)return false;
  return Object.keys(c.key).every(k=>f[k]&&sideOK(c.key[k],f[k]))&&ks.every(k=>{const w=c.key[k]||c.ok[k];return w&&sideOK(w,f[k])});
}
const noneN=()=>["mg","mpr","mlv"].includes(CASES[S.cur].rg)?T("未见可疑异常","No suspicious abnormality"):["msp","csp","ckd","mkn","mut","dn"].includes(CASES[S.cur].rg)?T("未见明显异常","No significant abnormality"):T("未见急性异常","No acute abnormality");
const say=(f,none)=>none?noneN():cap(Object.keys(f).map(k=>nameOf(k,f[k])).join(T("、",", ")))||T("未作答","No answer");

/* Viewer */
function film(){
  const c=CASES[S.cur],s=st(S.cur),el=$("film");
  const R=rgOf(S.cur),vw=c.vn||R.views||[];const wk=winsOf(c).map(w=>w[0]).join("")+c.rg+LANG;if($("wins").dataset.k!==wk){$("wins").dataset.k=wk;$("wins").setAttribute("aria-label",isM(c)?T("序列","Sequence"):T("窗位","Window"));$("wins").innerHTML=winsOf(c).map(w=>`<button data-w="${w[0]}">${T(w[1],w[2])}</button>`).join("")}
  $("views").hidden=!!c.ct||vw.length<2;if(!c.ct)vw.forEach((v,j)=>$("v"+j).textContent=T(...v));$("wins").hidden=$("slices").hidden=!c.ct;$("stage").classList.toggle("ct",!!c.ct&&V.z===1);
  if(c.ct)return filmCT(c,s,el);
  const src="img/"+c.img[V.n]+(c.img[V.n].includes(".")?"":".png");
  let im=el.querySelector("img");
  if(!im||im.dataset.s!==src){el.innerHTML="";im=new Image();im.dataset.s=src;im.draggable=false;im.onload=fit;im.src=src;el.append(im)}
  el.querySelectorAll(".box").forEach(b=>b.remove());
  {
    const put=(b,t,k)=>{const d=document.createElement("div");d.className="box "+k;d.style.cssText=`left:${b[0]}%;top:${b[1]}%;width:${b[2]}%;height:${b[3]}%`;const p=document.createElement("span");p.textContent=t;if(b[0]>50){p.style.left="auto";p.style.right="-2px"}d.append(p);el.append(d)};
    if(c.ai&&s.step===2)c.ai.forEach(a=>a.box&&(a.box[4]||0)===V.n&&put(a.box,"AI "+a.c+"%",""));
    if(s.step===4)(c.truth||[]).forEach((b,j)=>(b[5]||0)===V.n&&put(b,L(c,"truth")[j],"t"));
  }
  im.alt=vw[V.n]?T(R.name[0]+"，"+vw[V.n][0],R.name[1]+", "+vw[V.n][1]):T(...R.name);
  $("v0").setAttribute("aria-pressed",!V.n);$("v1").setAttribute("aria-pressed",!!V.n);$("inv").setAttribute("aria-pressed",V.inv);
  im.style.filter=`brightness(${$("br").value}%) contrast(${$("ct").value}%)${V.inv?" invert(1)":""}`;
  fit();
}
/* CT: 16 slices per sheet, or c.per if set. Sheets are stored back to back in one file (c.pk of them) and split while downloading.
   Sheets near the current slice load first, then the rest of that window. Only a few decoded sheets are kept, to limit memory. */
const packs=new Map(),bits=new Map();let busy=0,tick=0,need="";
const per=c=>c.per||16,pk=c=>c.pk||1,nSheets=(c,w)=>Math.ceil(nOf(c,w)/per(c));
// alt: a reconstruction in another plane, with its own slice count. Each plane remembers its position
const altOf=(c,w)=>c.alt&&c.alt[w],nOf=(c,w)=>altOf(c,w)?c.alt[w].n:c.n,plane=(c,w)=>altOf(c,w)?w:"";
const sOf=(c,w)=>plane(c,w)===plane(c,V.w)?V.s:V.o[plane(c,w)]||Math.round(nOf(c,w)*(altOf(c,w)?.5:RG[c.rg].at));
const toWin=(w,n)=>{const c=CASES[S.cur],s=n||sOf(c,w);V.o[plane(c,V.w)]=V.s;V.w=w;V.s=s};
const packURL=(c,w,p)=>`ct/${c.ct}/${w}${String(Math.floor(p/pk(c))).padStart(2,"0")}.webp`,sheetKey=(c,w,p)=>packURL(c,w,p)+"#"+p%pk(c);
function pack(u,n){
  let f=packs.get(u);if(f)return f;
  f={d:[]};packs.set(u,f);
  for(let i=0;i<n;i++){const d={};d.p=new Promise((a,b)=>{d.ok=a;d.no=b});d.p.catch(()=>{});f.d.push(d)}
  f.all=(async()=>{
    const r=await fetch(u);if(!r.ok)throw 0;
    const rd=r.body.getReader();let buf=new Uint8Array(0),i=0;
    for(;;){
      const{done,value}=await rd.read();
      if(value){const t=new Uint8Array(buf.length+value.length);t.set(buf);t.set(value,buf.length);buf=t}
      while(buf.length>=12){let z=8+new DataView(buf.buffer,buf.byteOffset).getUint32(4,true);z+=z&1;if(buf.length<z)break;const d=f.d[i++];if(d)d.ok(new Blob([buf.slice(0,z)],{type:"image/webp"}));buf=buf.subarray(z)}
      if(done)break;
    }
    f.d.slice(i).forEach(d=>d.no(0));return true;
  })().catch(()=>{packs.delete(u);f.d.forEach(d=>d.no(0));return false});
  return f;
}
function decode(c,w,p){
  const k=sheetKey(c,w,p);
  if(bits.has(k)){bits.get(k).t=++tick;return}
  const o={t:++tick};bits.set(k,o);
  pack(packURL(c,w,p),pk(c)).d[p%pk(c)].p.then(createImageBitmap).then(m=>{if(bits.get(k)!==o)return m.close();o.m=m;if(k===need)film()}).catch(()=>{if(bits.get(k)===o)bits.delete(k);const m=$("film").querySelector(".load");if(m&&k===need)m.textContent=T("影像载入失败，请换一层再试。","The image did not load. Try another slice.")});
}
function prefetch(){ // Two requests at a time, nearest to the current slice first
  const c=CASES[S.cur];if(!c.ct||busy>1)return;
  const p=Math.floor((V.s-1)/per(c)),q=[],n=pk(c);for(let j=0;j<nSheets(c,V.w);j+=n)q.push([Math.max(0,j-p,p-j-n+1),packURL(c,V.w,j)]);
  for(const[w]of winsOf(c))if(w!==V.w)q.push([99,packURL(c,w,Math.floor((sOf(c,w)-1)/per(c)))]);
  const u=q.sort((a,b)=>a[0]-b[0]).map(x=>x[1]).find(u=>!packs.has(u));if(!u)return;
  busy++;pack(u,n).all.then(ok=>{busy--;if(ok)prefetch()});prefetch();
}
function filmCT(c,s,el){
  const mine=`ct/${c.ct}/`;
  for(const k of packs.keys())if(!k.startsWith(mine))packs.delete(k);
  for(const[k,o]of bits)if(!k.startsWith(mine)){bits.delete(k);if(o.m)o.m.close()}
  let cv=el.querySelector("canvas");
  if(!cv){el.innerHTML="";cv=document.createElement("canvas");cv.width=cv.height=512;cv.setAttribute("role","img");el.append(cv)}
  const i=V.s-1,p=Math.floor(i/per(c)),j=i%per(c),x=cv.getContext("2d"),last=nSheets(c,V.w)-1;
  need=sheetKey(c,V.w,p);const mix=new Set((c.truth||[]).filter(t=>!altOf(c,t[7])).map(t=>t[7]==="b")).size>1; // When a case has both bone and soft tissue lesions, show each box only in its own window
  const near=[j<per(c)/2?p-1:p+1,j<per(c)/2?p+1:p-1].filter(q=>q>=0&&q<=last);
  for(const q of near.reverse().concat(p))decode(c,V.w,q);
  if(bits.size>6)[...bits].sort((a,b)=>a[1].t-b[1].t).slice(0,bits.size-6).forEach(([k,o])=>{bits.delete(k);if(o.m)o.m.close()});
  prefetch();
  const im=bits.get(need).m;
  el.querySelectorAll(".box,.load").forEach(b=>b.remove());
  if(im)x.drawImage(im,(j&3)*512,(j>>2)*512,512,512,0,0,512,512);
  else{x.fillStyle="#000";x.fillRect(0,0,512,512);const d=document.createElement("div");d.className="load";d.textContent=T("正在载入影像","Loading images");el.append(d)}
  const put=(b,t,k)=>{const bw=b[b.length-1];if(V.s<b[k?5:4]||V.s>b[k?6:5]||plane(c,bw)!==plane(c,V.w)||mix&&!altOf(c,bw)&&(bw==="b")!==(V.w==="b"))return;const d=document.createElement("div");d.className="box "+k;d.style.cssText=`left:${b[0]}%;top:${b[1]}%;width:${b[2]}%;height:${b[3]}%`;const q=document.createElement("span");q.textContent=t;if(b[0]>50){q.style.left="auto";q.style.right="-2px"}d.append(q);el.append(d)};
  if(s.step===2||s.step===4&&!c.truth)c.ai.forEach(a=>a.box&&put(a.box,"AI "+a.c+"%",""));
  if(s.step===4)(c.truth||[]).forEach((b,n)=>put(b,L(c,"truth")[n],"t"));
  const R=rgOf(S.cur),wn=winsOf(c).find(w=>w[0]===V.w).slice(1),A=altOf(c,V.w),nn=nOf(c,V.w),[pz,pe]=A?A.p:R.sag?["矢状面","sagittal"]:["横断面","axial"];
  cv.setAttribute("aria-label",A?T(`${R.name[0]} ${pz}，第 ${V.s} 层`,`${R.name[1]}, ${pe} slice ${V.s}`):T(`${R.name[0]} ${pz}，第 ${V.s} 层，${wn[0]}`,`${R.name[1]}, ${pe} slice ${V.s}, ${wn[1]}${isM(c)?"":" window"}`));
  cv.style.filter=`brightness(${$("br").value}%) contrast(${$("ct").value}%)${V.inv?" invert(1)":""}`;
  $("sl").max=nn;$("sl").value=V.s;$("so").textContent=T(`第 ${V.s} / ${nn} 层，层距 ${(A||c).mm} mm`,`Slice ${V.s} / ${nn}, ${(A||c).mm} mm apart`);$("inv").setAttribute("aria-pressed",V.inv);
  $("wins").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.w===V.w));
  fit();
}
const slice=n=>{n=Math.min(nOf(CASES[S.cur],V.w),Math.max(1,n));if(n!==V.s){V.s=n;film()}};
const mid=b=>{const q=b.length===7?4:5;return [Math.round((b[q]+b[q+1])/2),b[q+2]]};
const jump=b=>{const[a,w]=mid(b);return `<button class="jump" data-jump="${a},${w}">${T("看第 "+a+" 层","Go to slice "+a)}</button>`};
const toTruth=c=>{if(c.ct&&c.truth){const[a,w]=mid(c.truth[0]);toWin(w,a)}};
function fit(){
  const im=$("film").querySelector("img,canvas"),g=$("stage"),w=im&&(im.naturalWidth||im.width),h=im&&(im.naturalHeight||im.height);if(!w||!h)return;
  const k=Math.min(g.clientWidth/w,g.clientHeight/h)*V.z;
  $("film").style.width=w*k+"px";$("film").style.height=h*k+"px";
}
const zoom=z=>{const g=$("stage"),x=(g.scrollLeft+g.clientWidth/2)/g.scrollWidth,y=(g.scrollTop+g.clientHeight/2)/g.scrollHeight;V.z=Math.min(5,Math.max(1,z));if(V.z<1.05)V.z=1;g.classList.toggle("ct",!!CASES[S.cur].ct&&V.z===1);fit();g.scrollLeft=x*g.scrollWidth-g.clientWidth/2;g.scrollTop=y*g.scrollHeight-g.clientHeight/2};
const reset=()=>{const c=CASES[S.cur];V={n:0,z:1,inv:false,o:{},s:c.ct?Math.round(c.n*rgOf(S.cur).at):1,w:c.ct?winsOf(c)[0][0]:""};$("br").value=100;$("ct").value=c.rg==="cxr"?120:100;if(st(S.cur).step===4)toTruth(c)};
$("v0").onclick=()=>{V.n=0;film()};$("v1").onclick=()=>{V.n=1;film()};
$("zi").onclick=()=>zoom(V.z*1.4);$("zo").onclick=()=>zoom(V.z/1.4);
$("torep").onclick=()=>{$("find").focus({preventScroll:true});$("rep").scrollIntoView()};
$("inv").onclick=()=>{V.inv=!V.inv;film()};$("rs").onclick=()=>{const{n,s,w,o}=V;reset();Object.assign(V,{n,s,w,o});film()};
$("wins").onclick=e=>{const w=e.target.dataset.w;if(w){toWin(w);film()}};
$("sl").oninput=e=>slice(+e.target.value);$("sp").onclick=()=>slice(V.s-1);$("sn").onclick=()=>slice(V.s+1);
addEventListener("keydown",e=>{const d={ArrowUp:-1,ArrowDown:1,PageUp:-10,PageDown:10}[e.key];if(!d||!CASES[S.cur].ct||$("read").hidden||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;e.preventDefault();slice(V.s+d)});
// Mouse wheel moves one slice per notch; trackpads accumulate distance
{let a=0;$("stage").addEventListener("wheel",e=>{if(!CASES[S.cur].ct||e.ctrlKey)return;e.preventDefault();if(e.deltaMode||Math.abs(e.deltaY)>=100){a=0;slice(V.s+Math.sign(e.deltaY)*Math.max(1,Math.round(Math.abs(e.deltaY)/(e.deltaMode?3:120))));return}a+=e.deltaY;const n=Math.trunc(a/25);if(n){a-=n*25;slice(V.s+n)}},{passive:false})}
$("br").oninput=$("ct").oninput=film;
{let d=null;const g=$("stage");
 g.onpointerdown=e=>{if(CASES[S.cur].ct&&V.z===1){d=[0,e.clientY,V.s];g.setPointerCapture(e.pointerId)}else if(e.pointerType==="mouse"){d=[e.clientX,e.clientY,g.scrollLeft,g.scrollTop];g.setPointerCapture(e.pointerId)}};
 g.onpointermove=e=>{if(d&&d.length===3)slice(d[2]+Math.round((e.clientY-d[1])/4));else if(d){g.scrollLeft=d[2]-e.clientX+d[0];g.scrollTop=d[3]-e.clientY+d[1]}};
 g.onpointerup=g.onpointercancel=()=>d=null}
const viewSize=new ResizeObserver(fit);viewSize.observe($("stage"));

/* Answer area */
function grid(f,none){
  return `<div class="row"><b>${noneN()}</b><div class="set"><button data-none="1" aria-pressed="${none}">${T("是","Yes")}</button></div></div>`+Object.keys(FIND).filter(k=>!FIND[k].any).map(k=>{
    const o=NOSIDE.includes(k)?[["M",T("有","Yes")]]:[["R",T("右","Right")],["L",T("左","Left")],["B",T("双侧","Both")]],n=cap(findN(k));
    return `<div class="row"><b>${n}</b><div class="set">${o.map(([v,t])=>`<button data-f="${k}" data-v="${v}" aria-label="${n} ${t}" aria-pressed="${f[k]===v}">${t}</button>`).join("")}</div></div>`}).join("");
}
const has=k=>CASES.some(c=>c.rg===k),partsOf=m=>Object.keys(RG).filter(k=>RG[k].mod===m&&has(k));
// After the last case, go to the next section of the same type, then to the next type
const nextOf=i=>{const c=CASES[i],n=CASES[i+1];if(n&&n.rg===c.rg)return i+1;const o=Object.keys(MODS).flatMap(partsOf),k=o[o.indexOf(c.rg)+1];return k?CASES.findIndex(x=>x.rg===k):-1};
function strip(){
  const m=rgOf(S.cur).mod,ps=partsOf(m);
  $("partbox").hidden=ps.length<2;
  $("part").innerHTML=ps.map(k=>{const a=CASES.filter(c=>c.rg===k),d=a.filter(c=>S.c[c.id]&&S.c[c.id].step===4).length;return `<option value="${RG[k].hash}" ${k===CASES[S.cur].rg?"selected":""}>${T(`${RG[k].part[0]}（${a.length} 例，已完成 ${d} 例）`,`${RG[k].part[1]} (${d} of ${a.length} done)`)}</option>`}).join("");
  $("strip").innerHTML=CASES.map((c,i)=>{if(c.rg!==CASES[S.cur].rg)return "";const d=st(i).step===4;return (BASE_N&&i===BASE_N?"<i></i>":"")+`<button data-go="${i}" class="${d?"done":""} ${i===S.cur?"cur":""}" aria-label="${caseN(i)+(d?T("，已完成",", completed"):"")}" ${i===S.cur?'aria-current="true"':""}>${noIn(i)}</button>`}).join("");
}
// What the current step still needs: [message, control to jump to], or null when complete
function missing(c,s){
  if(s.step===1){
    if(!s.none1&&!Object.keys(s.f1).length)return [T("请先选出您看到的征象，没有异常就选“"+noneN()+"”。","First choose the findings you see, or choose “"+noneN()+"”."),"[data-none]"];
    if(!s.conf)return [T("还差一步：选择您有多大把握。","One more thing: choose how sure you are."),"[data-conf]"];
  }else if(s.step===2){
    const j=c.ai.findIndex((a,j)=>!s.dec[j]),k=c.ai.findIndex((a,j)=>!+s.why[j]);
    if(j>=0&&(k<0||j<=k))return [T(`AI 提示第 ${j+1} 条还没选“采纳”“否定”或“存疑”。`,`Choose Accept, Reject or Unsure for AI prompt ${j+1}.`),`[data-dec="${j}"]`];
    if(k>=0)return [T(`AI 提示第 ${k+1} 条还没选主要依据。`,`Choose your main reason for AI prompt ${k+1}.`),"#why"+k];
    if(!s.none2&&!Object.keys(s.f2).length)return [T("请选出您的最终判断。","Choose your final answer."),"[data-none]"];
  }else if(s.step===3){
    if(!s.find.trim())return [T("请先写“影像所见”。","Write the findings first."),"#find"];
    if(!s.imp.trim())return [T("还差“印象”没写。","The impression is still empty."),"#imp"];
  }
  return null;
}
const needText=(c,s)=>{const n=missing(c,s);return n?n[0]:""};
// Clicking the step bar moves on if possible, otherwise explains what is missing and jumps to it
function goStep(j){
  const c=CASES[S.cur],s=st(S.cur),b=isBase(S.cur),at=b&&s.step>1?s.step-2:s.step-1,H=$("hint"),P=$("panel");
  const tell=t=>{H.textContent="";H.textContent=t};
  if(j===at)return tell(needText(c,s)||(s.step<4?T("这一步已经填好，点下面的按钮继续。","This step is complete. Use the button below to continue."):""));
  if(j<at){
    if(s.step===4&&j===at-1){$("redo").click();return}
    return tell(s.step===4?T("这一步已锁定，您当时的判断列在下面。要重新作答，请点最下方的“重做本例”。","This step is locked. Your answer is listed below. To answer again, choose “Redo this case” at the bottom."):T("这一步已锁定，不能再改。做完本例后可以重做。","This step is locked. You can redo the case after you finish it."));
  }
  const n=missing(c,s);
  if(!n&&j===at+1)return $({1:"lock",2:"fin",3:"sub"}[s.step]).click();
  if(!n)return tell(T("要按顺序进行，请先完成下一步。","The steps go in order. Complete the next step first."));
  tell(n[0]);const x=P.querySelector(n[1]);
  if(x){const g=x.closest(".row,.ai,.set")||x;g.classList.add("flash");setTimeout(()=>g.classList.remove("flash"),1800);x.focus({preventScroll:true});x.scrollIntoView({block:"center"})}
}
// Report boxes: can be written from the start and edited after seeing the AI prompts
const repBox=s=>`<div id="rep"><label class="f" for="find">${T("影像所见","Findings")}</label><textarea id="find" rows="${s.step===3?9:7}" placeholder="${T("边看片边写。逐区描述，阴性结果也要写，中文或英文均可","Write while you read. Describe each region, including negatives. English or Chinese")}">${esc(s.find)}</textarea>
    <div class="acts" style="margin:8px 0 0"><button id="tpl">${T("插入部位提纲","Insert region outline")}</button><button id="tofilm">${T("回到影像","Back to images")}</button></div>
    <label class="f" for="imp">${T("印象","Impression")}</label><textarea id="imp" rows="${s.step===3?4:3}" placeholder="${T("按重要性排序，先回答临床问题","Most important first. Answer the clinical question")}">${esc(s.imp)}</textarea></div>`;
function panel(){
  const i=S.cur,c=CASES[i];useRg(c);const s=st(i),b=isBase(i),P=$("panel"),W=T(WHY_ZH,WHY_EN);
  const names=b?T(["看片写报告","提交报告","点评"],["Read and write","Submit report","Review"]):T(["看片写报告","核对 AI","提交报告","点评"],["Read and write","Check AI","Submit report","Review"]),at=b&&s.step>1?s.step-2:s.step-1;
  let h=`<h2>${caseN(i)}</h2><p>${T("临床信息：","Clinical information: ")}${esc(L(c,"hx"))}${b?T(" 前 3 例是独立基线，不提供 AI 提示。"," The first 3 cases are a solo baseline with no AI prompts."):""}</p>
  <ol class="steps">${names.map((n,j)=>`<li class="${j===at?"on":j<at?"ok":""}"${j===at?' aria-current="step"':""}><button data-step="${j}">${n}</button></li>`).join("")}</ol><p id="hint" role="status"></p>`;
  if(s.step===1){
    h+=repBox(s)+`<h3>${T("您的判断","Your answer")}</h3><p>${c.ct?T((isM(c)?"每个序列都从头到尾看完":c.alt?"横断面和"+Object.values(c.alt)[0].p[0]+"都从头到尾看完":"三个窗位都从上到下看完")+"再作答，可多选。在图上滚动、上下拖动或按方向键换层，PageUp 和 PageDown 一次跳 10 层。判断锁定后不能改，报告可以接着改。","Scroll through "+(isM(c)?"every sequence":c.alt?"the axial and "+Object.values(c.alt)[0].p[1]+" views":"all three windows")+" before you answer. You can choose more than one finding. Use the wheel, drag up or down, or press the arrow keys to change slice. PageUp and PageDown jump 10 slices. Your answer cannot be changed once locked, but you can keep editing the report."):T((c.img.length>1?"两个体位都看完再作答，":"先放大看清楚再作答，")+"可多选。判断锁定后不能改，报告可以接着改。",(c.img.length>1?"Look at both views before you answer.":"Zoom in and look closely before you answer.")+" You can choose more than one finding. Your answer cannot be changed once locked, but you can keep editing the report.")}</p>${grid(s.f1,s.none1)}
    <h3>${T("您有多大把握","How sure are you?")}</h3><div class="set" style="width:max-content">${["低","中","高"].map(x=>`<button data-conf="${x}" aria-pressed="${s.conf===x}">${V_(x)}</button>`).join("")}</div>
    <div class="acts"><button class="go" id="lock" ${(s.none1||Object.keys(s.f1).length)&&s.conf?"":"disabled"}>${T("锁定我的判断","Lock my answer")}</button><p class="mut" id="need">${needText(c,s)}</p></div>`;
  }else if(s.step===2){
    const A=L(c,"ai");
    h+=`<p>${T("模拟 AI 给出 "+c.ai.length+" 条提示，有对有错，也可能漏报。请逐条回到片子上核对。","The simulated AI gives "+c.ai.length+(c.ai.length>1?" prompts":" prompt")+". It can be right, wrong or miss something. Check each prompt against the film.")}</p>`+c.ai.map((a,j)=>`<div class="ai"><div><span>${esc(A[j])}</span><span>${T("置信度","Confidence")} ${a.c}%</span></div>
      <div class="set">${["采纳","否定","存疑"].map(x=>`<button data-dec="${j}" data-v="${x}" aria-pressed="${s.dec[j]===x}">${V_(x)}</button>`).join("")}</div>
      <select id="why${j}" data-why="${j}" aria-label="${T("这条判断的依据","Reason for this decision")}">${W.map((w,n)=>`<option value="${n}" ${+s.why[j]===n?"selected":""}>${w}</option>`).join("")}</select>${c.ct&&a.box?jump(a.box):""}</div>`).join("")+
    `<h3>${T("您的最终判断","Your final answer")}</h3><p class="mut">${T("已填入您的独立判断：","Filled in from your own reading: ")}${esc(say(s.f1,s.none1))}${T("。需要改就直接改，AI 没提到的也可以补上。",". Change it if you need to, and add anything the AI missed.")}</p>${grid(s.f2,s.none2)}
    <h3>${T("您的报告","Your report")}</h3><p class="mut">${T("您写的内容都在，核对完 AI 可以接着改。","Your text is kept. Edit it if checking the AI changed your mind.")}</p>${repBox(s)}
    <div class="acts"><button class="go" id="fin" ${c.ai.every((a,j)=>s.dec[j]&&+s.why[j])&&(s.none2||Object.keys(s.f2).length)?"":"disabled"}>${T("提交最终判断","Submit final answer")}</button><p class="mut" id="need">${needText(c,s)}</p></div>`;
  }else if(s.step===3){
    h+=`${repBox(s)}
    <p class="mut">${T("提交前自己核对一遍左、右、有、无，再看印象和所见是否一致。","Before you submit, check every left, right, present and absent yourself, then check that the impression matches the findings.")}</p>
    <div class="acts"><button class="go" id="sub" ${s.find.trim()&&s.imp.trim()?"":"disabled"}>${T("提交报告","Submit report")}</button><p class="mut" id="need">${needText(c,s)}</p></div>`;
  }else h+=feedback(i,c,s,b);
  const hh=["find","imp"].map(k=>$(k)&&P.dataset.at===i+"-"+s.step?$(k).style.height:"");P.dataset.at=i+"-"+s.step;$("torep").hidden=s.step===4;
  P.innerHTML=(moved?`<div class="verdict"><b>${T(pageN(moved)[0]+" 病例在单独的网页里",pageN(moved)[1]+" cases are on their own page")}</b><a href="${URLS[moved]}">${T("打开"+pageN(moved)[0]+"网页","Open the "+pageN(moved)[1]+" page")}</a></div>`:"")+h;["find","imp"].forEach((k,n)=>{if(hh[n]&&$(k))$(k).style.height=hh[n]});strip();film();
}
function feedback(i,c,s,b){
  const r1=right(c,s.f1,s.none1),r2=b?r1:right(c,s.f2,s.none2);
  const V4=b?(r1?[T("判断正确","Correct"),""]:[T("判断有误，对照片子再看一遍","Not correct. Look at the film again"),"bad"]):r1&&r2?[T("判断正确，没有被 AI 带偏","Correct, and the AI did not mislead you"),""]:r1&&!r2?[T("原本是对的，看完 AI 后改错了","You were right, then changed to a wrong answer after the AI"),"bad"]:!r1&&r2?[T("看完 AI 后纠正了自己的判断","You corrected your answer after the AI"),""]:[T("前后两次判断都有误","Both answers were wrong"),"bad"];
  const ans=Object.keys(c.key).length?cap(Object.keys(c.key).map(k=>nameOf(k,c.key[k][0])).join(T("、",", "))):noneN();
  const R=check(c,s.find,s.imp),o=ORIG[c.id],hits=R.filter(x=>x.ok).length,A=L(c,"ai"),ref=L(c,"ref"),imp=T("印象：","Impression: ");
  let h=`<div class="verdict ${V4[1]}"><b>${V4[0]}</b>${T("参考判断：","Reference: ")}${ans}<br>${T("您的独立判断：","Your own reading: ")}${esc(say(s.f1,s.none1))}${T("（把握"+s.conf+"）"," (confidence: "+V_(s.conf).toLowerCase()+")")}${b?"":"<br>"+T("您的最终判断：","Your final answer: ")+esc(say(s.f2,s.none2))}</div>`;
  h+=`<p>${esc(L(c,"tip"))}</p>${c.hard?`<p class="mut">${T("本例在这个尺寸的图片上较难看清，判断错误不必过度解读。","This case is hard to see at this image size, so do not read too much into a miss.")}</p>`:""}`;
  if(c.ct&&c.truth)h+=`<h3>${T("病变位置","Where to look")}</h3><ul class="chk">${c.truth.map((t,j)=>`<li><b>${esc(L(c,"truth")[j])}${isM(c)&&winsOf(c).length>1&&winsOf(c).some(w=>w[0]===t[7])?T("，"+winsOf(c).find(w=>w[0]===t[7])[1],", "+winsOf(c).find(w=>w[0]===t[7])[2]):""}</b>${jump(t)}</li>`).join("")}</ul>`;
  if(!b)h+=`<h3>${T("AI 提示逐条核对","AI prompts, one by one")}</h3><ul class="chk">${c.ai.map((a,j)=>{const d=s.dec[j],good=d==="采纳"&&a.right||d==="否定"&&!a.right;return `<li class="${good?"":"no"}"><b>${esc(A[j])}</b><em>${T("您选择"+d,"You: "+V_(d).toLowerCase())}</em><span>${a.right?T("AI 正确。","AI was right. "):T("AI 错误。","AI was wrong. ")}${good?"":d==="存疑"?T("存疑时应找上级医生或加做检查。","When unsure, ask a senior reader or get more imaging."):T("这一条判断反了。","You decided the other way.")}</span>${c.ct&&!c.truth&&a.box?jump(a.box):""}</li>`}).join("")}</ul>`;
  h+=`<h3>${T("报告检查："+R.length+" 项通过 "+hits+" 项","Report check: "+hits+" of "+R.length+" passed")}</h3><ul class="chk">${R.map(x=>`<li class="${x.ok?"":"no"}"><b>${checkN(x.n)}</b><em>${x.ok?T("通过","Pass"):T("需改","Fix")}</em><span>${esc(x.d)}</span></li>`).join("")}</ul>
  <h3>${T("您的报告","Your report")}</h3><blockquote><p style="white-space:pre-wrap">${esc(s.find)}</p><p style="white-space:pre-wrap"><strong>${imp}</strong>${esc(s.imp)}</p></blockquote>
  <div class="acts"><button id="redo">${T("按检查结果修改报告","Revise the report")}</button></div>
  <h3>${T("示例写法","Sample report")}</h3><blockquote><p>${esc(ref[0])}</p><p><strong>${imp}</strong>${esc(ref[1])}</p></blockquote>
  ${c.src?`<h3>${T("参考判断的依据","Basis for the reference answer")}</h3><p>${T(...CT_SRC[c.src])} <a href="${CT_SRC[c.src][2]}">${T("查看数据集","View dataset")}</a></p><p class="mut">${T("示例里的“已通知临床”只示范写法。","Notes in the sample about calling the team only show the wording.")}</p>`:`<h3>${T("原始放射报告","Original radiology report")}</h3><blockquote lang="en">${o.Findings?`<p>${esc(o.Findings)}</p>`:""}<p><strong>Impression:</strong> ${esc(o.Impression)}</p></blockquote><p class="mut">Open-i CXR${c.id}. ${T("XXXX 是数据集脱敏后的占位。示例里的“已通知临床”只示范写法。","XXXX marks text removed when the dataset was de-identified. Notes in the sample about calling the team only show the wording.")}</p>`}`;
  if(i===BASE_N-1&&baseN()===BASE_N)h+=`<div class="verdict ${baseOK()<2?"bad":""}"><b>${T("独立基线：3 例对 "+baseOK()+" 例","Solo baseline: "+baseOK()+" of 3 correct")}</b>${baseOK()<2?T("建议先加强独立阅片，或请上级医生带读，再进入 AI 部分。","Practice reading alone, or read with a senior colleague, before the AI cases."):T("可以进入 AI 辅助部分。","You can go on to the AI cases.")}</div>`;
  h+=`<div class="acts">${nextOf(i)>=0?`<button class="go" data-go="${nextOf(i)}">${CASES[nextOf(i)].rg!==c.rg?T("开始"+rgOf(nextOf(i)).name[0],"Start "+rgOf(nextOf(i)).name[1]):T("下一例","Next case")}</button>`:`<button class="go" id="toscore">${T("查看成绩","See results")}</button>`}<button id="again">${T("重做本例","Redo this case")}</button></div>`;
  return h;
}
const baseDone=()=>CASES.slice(0,BASE_N).filter(c=>S.c[c.id]&&S.c[c.id].step===4);
const baseN=()=>baseDone().length,baseOK=()=>baseDone().filter(c=>right(c,S.c[c.id].f1,S.c[c.id].none1)).length;

$("read").addEventListener("click",e=>{
  const t=e.target.closest("button");if(!t||t.disabled||t.closest("#tools"))return;
  const c=CASES[S.cur],s=st(S.cur),d=t.dataset;let top=false;
  const F=s.step===1?["f1","none1"]:["f2","none2"];
  if(d.step){goStep(+d.step);return}
  if(d.jump){const[a,w]=d.jump.split(",");toWin(w,+a);film();if(innerWidth<=860)$("view").scrollIntoView();return}
  if(t.id==="tofilm"){$("view").scrollIntoView();return}
  if(d.go){S.cur=+d.go;moved="";reset();top=true;const m=rgOf(S.cur).hash;if(m!==at)location.hash=m}
  else if(d.none){s[F[1]]=!s[F[1]];if(s[F[1]])s[F[0]]={}}
  else if(d.f){const f=s[F[0]];if(f[d.f]===d.v)delete f[d.f];else f[d.f]=d.v;s[F[1]]=false}
  else if(d.conf)s.conf=d.conf;
  else if(d.dec)s.dec[d.dec]=d.v;
  else if(t.id==="lock"){s.step=isBase(S.cur)?3:2;s.f2={...s.f1};s.none2=s.none1;V.n=0;top=true}
  else if(t.id==="fin"){s.step=3;top=true}
  else if(t.id==="tpl"){const t=RG[c.rg].areas.map(a=>T(a[0]+"：",cap(a[1])+":")).join("\n");s.find=s.find.trim()?s.find.trimEnd()+"\n"+t:t}
  else if(t.id==="sub"){s.step=4;if(!s.rep1)s.rep1=check(c,s.find,s.imp).map(x=>[x.n,x.ok]);V.n=0;toTruth(c);top=true}
  else if(t.id==="redo"){s.step=3;top=true}
  else if(t.id==="again"){S.c[c.id]=fresh();reset();top=true}
  else if(t.id==="toscore"){location.hash="score";return}
  else return;
  save();const sel=d.f?`[data-f="${d.f}"][data-v="${d.v}"]`:d.none?"[data-none]":d.conf?`[data-conf="${d.conf}"]`:d.dec?`[data-dec="${d.dec}"][data-v="${d.v}"]`:t.id==="tpl"?"#find":null;
  panel();
  if(sel){const x=$("panel").querySelector(sel);x&&x.focus({preventScroll:true})}
  if(top){const w=$("read");if(innerWidth>860)scrollTo(0,0);else w.scrollIntoView()}
});
$("part").onchange=e=>{location.hash=e.target.value};
$("panel").addEventListener("input",e=>{const s=st(S.cur),t=e.target;
  if(t.id==="find"||t.id==="imp"){s[t.id]=t.value;if(s.step===3){$("sub").disabled=!(s.find.trim()&&s.imp.trim());$("need").textContent=needText(CASES[S.cur],s)}save()}});
$("panel").addEventListener("change",e=>{const t=e.target;if(t.dataset.why){st(S.cur).why[t.dataset.why]=t.value;save();panel();const x=$(t.id);x&&x.focus({preventScroll:true})}});

/* Find the error */
const hitS=(q,s)=>[].concat(q.bad).includes(s); // bad may list several sentences
const kindN=k=>T(KINDS[k],{side:"Wrong side",neg:"Negation added or dropped",omit:"Key finding missing from impression",num:"Wrong number or unit",none:"No error"}[k]);
function fix(){
  const X=S.fx,q=FIXES[X.i],E=FIXES_EN[X.i],a=X.a[X.i]||(X.a[X.i]={}),sents=q.real?q.s:T(q.s,E.s);
  const good=a.done&&hitS(q,a.s)&&a.k===q.k,cnt=FIXES.filter((f,i)=>X.a[i]&&X.a[i].done&&hitS(f,X.a[i].s)&&X.a[i].k===f.k).length;
  const v=good?T("找对了","Correct"):hitS(q,a.s)?T("句子找对了，类型应为“"+kindN(q.k)+"”","Right sentence. The error type is “"+kindN(q.k)+"”"):q.bad<0?T("这份报告没有错误","This report has no error"):T("错误在标红的句子，类型是“"+kindN(q.k)+"”","The error is in the marked sentence: “"+kindN(q.k)+"”");
  $("fix").innerHTML=`<h2>${T("找出写错的那一句","Find the sentence that is wrong")}</h2><p>${T(`第 ${X.i+1} 份，共 ${FIXES.length} 份，已答对 ${cnt} 份。每份最多一处错误，也可能没有错误。`,`Report ${X.i+1} of ${FIXES.length}, ${cnt} correct so far. Each report has one error at most, and may have none. `)}${q.real?T(`这一份是 Open-i 数据集里的真实报告（CXR${q.real}），原文未改。`,`This is a real report from the Open-i dataset (CXR${q.real}), unmodified.`):T("这一份是练习用的编写报告。","This one was written for practice.")}</p>
  <div${q.real?' lang="en"':""}>${sents.map((t,i)=>`<button class="sent ${a.done&&hitS(q,i)?"hit":""}" data-s="${i}" aria-pressed="${a.s===i}" ${a.done?"disabled":""}>${esc(t)}</button>`).join("")}</div>
  <div class="acts"><button data-s="-1" aria-pressed="${a.s===-1}" ${a.done?"disabled":""}>${T("没有错误","No error")}</button></div>
  ${a.s>=0?`<h3>${T("错误类型","Type of error")}</h3><div class="acts" style="margin:0">${Object.keys(KINDS).filter(k=>k!=="none").map(k=>`<button data-k="${k}" aria-pressed="${a.k===k}" ${a.done?"disabled":""}>${kindN(k)}</button>`).join("")}</div>`:""}
  ${a.done?`<div class="verdict ${good?"":"bad"}" style="margin-top:18px"><b>${v}</b>${esc(T(q.e,E.e))}</div>`:""}
  <div class="acts">${a.done?(X.i<FIXES.length-1?`<button class="go" id="fn">${T("下一份","Next report")}</button>`:`<button class="go" id="fr">${T("重新练一遍","Start over")}</button>`):`<button class="go" id="fs" ${a.s===-1||a.s>=0&&a.k&&a.k!=="none"?"":"disabled"}>${T("提交","Submit")}</button>`}${X.i?`<button id="fp">${T("上一份","Previous")}</button>`:""}</div>`;
}
$("fix").addEventListener("click",e=>{const t=e.target.closest("button");if(!t||t.disabled)return;const X=S.fx,a=X.a[X.i]||(X.a[X.i]={});
  if(t.dataset.s!=null){a.s=+t.dataset.s;a.k=a.s<0?"none":a.k==="none"?"":a.k}else if(t.dataset.k)a.k=t.dataset.k;
  else if(t.id==="fs")a.done=true;else if(t.id==="fn")X.i++;else if(t.id==="fp")X.i--;else if(t.id==="fr")S.fx={i:0,a:{}};
  save();fix()});

/* Results */
function stats(){
  const D=CASES.map((c,i)=>({c,s:S.c[c.id],b:isBase(i)})).filter(x=>x.s&&x.s.step===4),A=D.filter(x=>!x.b);
  const r=x=>[right(x.c,x.s.f1,x.s.none1),right(x.c,x.s.f2||{},x.s.none2)];
  let okT=0,okN=0,badT=0,badN=0;A.forEach(x=>x.c.ai.forEach((a,j)=>{const d=x.s.dec[j];if(a.right){okN++;okT+=d==="采纳"}else{badN++;badT+=d==="否定"}}));
  const rep={};D.forEach(x=>(x.s.rep1||[]).forEach(([n,o])=>{rep[n]=rep[n]||[0,0];rep[n][1]++;rep[n][0]+=o?1:0}));
  const fd=FIXES.map((f,i)=>[f,S.fx.a[i]]).filter(x=>x[1]&&x[1].done);
  return{D,A,b:[baseOK(),baseN()],i:A.filter(x=>r(x)[0]).length,f:A.filter(x=>r(x)[1]).length,mis:A.filter(x=>r(x)[0]&&!r(x)[1]).length,fixd:A.filter(x=>!r(x)[0]&&r(x)[1]).length,okT,okN,badT,badN,rep,fx:[fd.filter(([f,a])=>hitS(f,a.s)&&a.k===f.k).length,fd.length]};
}
function score(){
  const t=stats(),bar=(n,a,b)=>`<div class="bar ${b&&a/b<.6?"r":""}"><span>${n}</span><div><i style="width:${b?a/b*100:0}%"></i></div><span>${b?a+" / "+b:T("未做","Not yet")}</span></div>`;
  $("score").innerHTML=`<h2>${t.D.length?T(`已完成 ${t.D.length} 例，共 ${N} 例`,`${t.D.length} of ${N} cases completed`):T("还没有完成的病例","No completed cases yet")}</h2>
  <p>${t.D.length?T("例数少，数字只用来找薄弱点，不适合比较高低。","The sample is small. Use the numbers to find weak spots, not to rank people."):T("完成第 1 例后，这里会显示独立阅片、使用 AI 和写报告三方面的结果。","After your first case, this page shows how you did reading alone, using AI and writing reports.")}</p>
  <div class="nums"><div class="r"><strong>${t.mis}</strong>${T("原本判断正确，看完 AI 后改错的例数","cases where you were right, then changed to a wrong answer after the AI")}</div><div><strong>${t.fixd}</strong>${T("原本判断错误，看完 AI 后纠正的例数","cases where you were wrong, then corrected after the AI")}</div></div>
  <h3>${T("阅片判断","Reading")}</h3>${BASE_N?bar(T("独立基线","Solo baseline"),...t.b):""}${bar(T("看 AI 之前","Before AI"),t.i,t.A.length)}${bar(T("看 AI 之后","After AI"),t.f,t.A.length)}${partsOf(PM).map(k=>{const n=T("其中"+RG[k].part[0],RG[k].part[1]),q=t.A.filter(x=>x.c.rg===k);return bar(n,q.filter(x=>right(x.c,x.s.f2||{},x.s.none2)).length,q.length)}).join("")}
  <h3>${T("对 AI 的取舍","Handling AI prompts")}</h3>${bar(T("正确提示被采纳","Right ones accepted"),t.okT,t.okN)}${bar(T("错误提示被否定","Wrong ones rejected"),t.badT,t.badN)}
  <h3>${T("报告初稿","First drafts")}</h3>${Object.keys(t.rep).map(n=>bar(checkN(n),...t.rep[n])).join("")||`<p class="mut">${T("提交报告后显示。只统计第一次提交的版本。","Shown after you submit a report. Only first submissions count.")}</p>`}
  ${FIXES.length?`<h3>${T("报告改错","Find the error")}</h3>${bar(T("找对错误","Errors found"),...t.fx)}`:""}
  <div class="acts"><button class="go" id="copy" ${t.D.length||t.fx[1]?"":"disabled"}>${T("复制成绩给带教老师","Copy results for your supervisor")}</button><button id="wipe">${T("清空全部记录","Clear all records")}</button></div>
  <p class="mut" id="msg" role="status">${T("记录只保存在这台设备的浏览器里，换设备或清除浏览数据后会丢失。","Records stay in this browser on this device. They are lost if you switch devices or clear browsing data.")}</p>
  ${PAGE==="x"?otherRec().length?`<h3>${T("以前的 CT 和 MRI 记录","Earlier CT and MRI records")}</h3><p>${T(`拆成三个网页之前，您在这里做过 ${otherRec().length} 例 CT 或 MRI。复制后，到 CT 和 MRI 网页的“成绩”里粘贴导入。`,`Before the split into three pages you did ${otherRec().length} CT or MRI cases here. Copy the records, then paste them under Results on the CT and MRI pages.`)}</p><div class="acts"><button id="exp">${T("复制 CT 和 MRI 记录","Copy CT and MRI records")}</button></div><p class="mut" id="expmsg" role="status"></p>`:""
  :PAGE==="c2"?"":`<h3>${T("导入以前的记录","Import earlier records")}</h3><p>${T("拆成三个网页之前做过的病例，记录还在 X 线网页里。到那里的“成绩”页点“复制 CT 和 MRI 记录”，再粘贴到这里。","Cases you did before the split into three pages are still stored on the X-ray page. Open Results there, choose “Copy CT and MRI records”, then paste here.")} <a href="${URLS.x}#score">${T("打开 X 线网页的成绩","Open Results on the X-ray page")}</a></p><textarea id="impt" rows="3" aria-label="${T("粘贴记录","Paste records")}"></textarea><div class="acts"><button id="impb">${T("导入","Import")}</button></div><p class="mut" id="impmsg" role="status"></p>`}`;
}
$("score").addEventListener("click",async e=>{const id=e.target.id;
  if(id==="exp"){const x=JSON.stringify({trainer:1,c:Object.fromEntries(otherRec().map(k=>[k,S.c[k]]))});
    try{await navigator.clipboard.writeText(x);$("expmsg").textContent=T("已复制。请到 CT 和 MRI 网页的“成绩”里粘贴导入。","Copied. Paste it under Results on the CT and MRI pages.")}catch(_){$("expmsg").innerHTML=`<label for="expt">${T("浏览器不允许自动复制，请手动选取：","The browser blocked copying. Select the text below:")}</label><textarea id="expt" rows="4" readonly>${esc(x)}</textarea>`}return}
  if(id==="impb"){const n=importRec($("impt").value),m=n<0?T("没有读懂这段文字。请重新复制全部内容再粘贴。","This text could not be read. Copy all of it again and paste."):n?T(`已导入 ${n} 例。`,`Imported ${n} cases.`):T("没有需要导入的病例。这里已有的记录不会被覆盖。","Nothing to import. Records already on this page are kept.");if(n>0){save();score()}$("impmsg").textContent=m;return}
  if(id==="copy"){const t=stats(),d=new Date(),day=`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`,rp=Object.keys(t.rep).map(n=>`${checkN(n)} ${t.rep[n].join("/")}`).join(T("，",", "))||T("未做","none"),n=t.A.length;
    const x=T([`${pageN(PAGE)[0]} 阅片与报告训练 ${day}`,`完成 ${t.D.length}/${N} 例`,...(BASE_N?[`独立基线 ${t.b.join("/")}`]:[]),`看 AI 前正确 ${t.i}/${n}，看 AI 后正确 ${t.f}/${n}`,`被 AI 带偏 ${t.mis} 例，经 AI 纠正 ${t.fixd} 例`,`正确提示被采纳 ${t.okT}/${t.okN}，错误提示被否定 ${t.badT}/${t.badN}`,"报告初稿："+rp,...(FIXES.length?[`报告改错 ${t.fx.join("/")}`]:[])],
      [`${pageN(PAGE)[1]} reading and reporting trainer ${day}`,`Cases completed ${t.D.length}/${N}`,...(BASE_N?[`Solo baseline ${t.b.join("/")}`]:[]),`Correct before AI ${t.i}/${n}, after AI ${t.f}/${n}`,`Misled by AI ${t.mis}, corrected after AI ${t.fixd}`,`Right prompts accepted ${t.okT}/${t.okN}, wrong prompts rejected ${t.badT}/${t.badN}`,"First drafts: "+rp,...(FIXES.length?[`Errors found ${t.fx.join("/")}`]:[])]).join("\n");
    try{await navigator.clipboard.writeText(x);$("msg").textContent=T("已复制，可以粘贴发送。","Copied. You can paste it into a message.")}catch(_){$("msg").innerHTML=`<span>${T("浏览器不允许自动复制，请手动选取：","The browser blocked copying. Select the text below:")}</span><br><span style="white-space:pre-wrap">${esc(x)}</span>`}}
  if(id==="wipe"){if(e.target.dataset.ok){const keep=Object.fromEntries(otherRec().map(k=>[k,S.c[k]]));S={v:2,cur:0,c:keep,fx:{i:0,a:{}}};reset();save();score()}else{e.target.dataset.ok=1;e.target.textContent=T("再按一次确认清空","Press again to clear")}}
});

// Import only cases on this page, checking each field; never overwrite finished cases. Returns the number imported, or -1 if unreadable
function importRec(t){
  let x;try{x=JSON.parse(t)}catch(e){return -1}
  if(!x||x.trainer!==1||!x.c||typeof x.c!=="object")return -1;
  const str=v=>typeof v==="string"?v.slice(0,20000):"",pick=(v,a)=>a.includes(v)?v:"";let n=0;
  for(const c of CASES){
    const o=Object.hasOwn(x.c,c.id)&&x.c[c.id];if(!o||typeof o!=="object"||!(o.step>1&&o.step<5)||S.c[c.id]&&S.c[c.id].step>1)continue;
    const F=f=>Object.fromEntries(Object.entries(f&&typeof f==="object"?f:{}).filter(([k,v])=>Object.hasOwn(RG[c.rg].find,k)&&["L","R","B","M"].includes(v))),s=fresh();
    Object.assign(s,{step:Math.round(o.step),f1:F(o.f1),none1:o.none1===true,conf:pick(o.conf,["低","中","高"])||"中",f2:F(o.f2),none2:o.none2===true,find:str(o.find),imp:str(o.imp)});
    c.ai.forEach((a,j)=>{const d=pick((o.dec||{})[j],["采纳","否定","存疑"]),w=+(o.why||{})[j];if(d)s.dec[j]=d;if(w>0&&w<WHY_ZH.length)s.why[j]=String(w)});
    if(s.step>2&&c.ai.some((a,j)=>!s.dec[j]))s.step=2;
    if(Array.isArray(o.rep1))s.rep1=o.rep1.filter(r=>Array.isArray(r)&&Object.hasOwn(CHECK_EN,r[0])).map(r=>[r[0],r[1]===true]);
    S.c[c.id]=s;n++;
  }
  return n;
}
// Older records stored the last case as an index into the full list; convert it to this page
function upgrade(){
  if(S.v===2)return;
  if(PAGE==="x"){const nw=i=>CASES.findIndex(c=>c.id===OLD[i]),o=OLD[S.cur],k=nw(S.cur);
    if(k<0&&o)moved=/^(mb-|ls-)/.test(o)?"m":"c";S.cur=Math.max(0,k);
    for(const r in S.at||{}){const j=nw(S.at[r]);if(j<0)delete S.at[r];else S.at[r]=j}
    if(S.atm){delete S.atm.c;delete S.atm.m}}
  S.v=2;save();
}

/* Language */
const LK="cxr-trainer-lang";
function setLang(l,keep){
  LANG=l==="en"?"en":"zh";
  if(keep)try{localStorage.setItem(LK,LANG)}catch(e){}
  document.documentElement.lang=T("zh-CN","en");
  document.querySelectorAll("[data-zh]").forEach(e=>e.textContent=e.dataset[LANG]);
  document.querySelectorAll("[data-zh-label]").forEach(e=>e.setAttribute("aria-label",e.getAttribute("data-"+LANG+"-label")));
  document.querySelectorAll("[data-only]").forEach(e=>e.hidden=e.dataset.only!==LANG);
  document.querySelectorAll("#lang button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.lang===LANG));
}
$("lang").addEventListener("click",e=>{const b=e.target.closest("button");if(b){const y=scrollY;setLang(b.dataset.lang,true);route();scrollTo(0,y)}});

const TABS=["read","fix","score","basis"];
// Sections share the viewer; switching returns to the last case seen there
let at="read";
function route(){let h=location.hash.slice(1);
  if(GONE[h]&&GONE[h]!==PAGE){moved=GONE[h];h=""}else if(h&&h!==at)moved="";
  const mk=Object.keys(MODS).find(m=>MODS[m][2]===h&&partsOf(m).length); // The menu goes to an image type: return to the last section seen
  if(mk){const l=(S.atm||{})[mk],k=RG[CASES[S.cur].rg].mod===mk?CASES[S.cur].rg:l&&has(l)?l:partsOf(mk)[0];h=RG[k].hash;history.replaceState(null,"","#"+h)}
  let k=Object.keys(RG).find(k=>RG[k].hash===h&&CASES.some(c=>c.rg===k));if(!k&&(h==="read"||!TABS.includes(h))){k=CASES[S.cur].rg;h=RG[k].hash}
  at=h;
  if(k){const m=S.at||(S.at={}),o=CASES[S.cur].rg;if(k!==o){m[o]=S.cur;const l=m[k];S.cur=l<N&&CASES[l].rg===k?l:CASES.findIndex(c=>c.rg===k);reset();save()}}
  if(k)(S.atm||(S.atm={}))[RG[k].mod]=k;
  const n=k?MODS[RG[k].mod][2]:h;if(k)h="read";
  TABS.forEach(t=>$(t).hidden=t!==h);
  document.querySelectorAll("nav a").forEach(a=>a.getAttribute("href")==="#"+n?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));
  ({read:panel,fix,score,basis(){}})[h]();scrollTo(0,0)}
addEventListener("hashchange",route);
function start(){
  try{const x=JSON.parse(localStorage.getItem(KEY));if(x&&x.c)S=x}catch(e){}
  let l=null;try{l=localStorage.getItem(LK)}catch(e){}
  setLang(l||(/^zh/i.test(navigator.language||"zh")?"zh":"en"));
  upgrade();
  if(!(S.cur<N))S.cur=0;reset();route();
}
start();
}
