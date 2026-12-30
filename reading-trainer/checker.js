// Rule-based report checks for Chinese and English. Splits sentences, finds findings, negation and side, then compares with the answer and with the report itself.
let LANG="zh";
const T=(zh,en)=>LANG==="en"?en:zh;
const isZh=s=>/[\u4e00-\u9fff]/.test(s);
let FIND = {
  ptx:{zh:"气胸",en:"pneumothorax",re:/气胸/g,er:/\b(?:hydro)?pneumothora(?:x|ces)\b/gi},
  eff:{zh:"胸腔积液",en:"pleural effusion",re:/胸腔积液|胸水|胸膜腔积液|(?<!心包[^，。；]{0,6})积液/g,er:/(?<!pericardial )\b(?:pleural(?= and pericardial)|effusions?|pleural fluid|h(?:a)?emothorax)\b/gi},
  con:{zh:"肺实变或不张",en:"consolidation or atelectasis",re:/实变|不张|肺炎|渗出|斑片|浸润|致密影/g,er:/\b(?:consolidations?|atelectasis|atelectatic|collapsed?|pneumonia|infiltrates?|air-?space disease|(?:air-?space|patchy|hazy|basilar|streaky) opacit(?:y|ies))\b/gi},
  mass:{zh:"肿块或结节",en:"mass or nodule",re:/肿块|结节|占位|团块/g,er:/\b(?:mass(?:es)?|nodules?|tumou?rs?)\b/gi},
  cm:{zh:"心影增大",en:"enlarged heart",re:/心影[^，。；]{0,6}(增大|饱满|扩大)|心脏[^，。；]{0,4}(增大|扩大)|心胸比[^，。；]{0,6}(增大|增高|大于)/g,er:/\bcardiomegaly\b|\bcardiac enlargement\b|\benlarged (?:heart|cardiac|cardiomediastinal)\b|\benlargement of the (?:heart|cardiac)\b|\b(?:heart|cardiac silhouette|cardiomediastinal silhouette|cardiothoracic ratio)\b[^.,;]{0,28}\b(?:enlarged|increased|enlargement)\b/gi},
  fx:{zh:"骨折",en:"fracture",re:/骨折/g,er:/\bfractures?\b/gi},
  hh:{zh:"食管裂孔疝",en:"hiatal hernia",re:/裂孔疝|膈疝/g,er:/\b(?:hiatal|hiatus|diaphragmatic) hernias?\b/gi},
  edema:{zh:"肺水肿或肺淤血",en:"pulmonary edema or congestion",re:/肺水肿|间质性水肿|肺(?:血管)?[淤瘀]血/g,er:/\bedema\b|\b(?:vascular|pulmonary|venous) congestion\b/gi},
  emph:{zh:"肺气肿",en:"emphysema",re:/肺气肿|过度充气/g,er:/(?<!subcutaneous )\bemphysema\b|\bhyper(?:inflat|expan)\w*/gi},
  cav:{zh:"空洞",en:"cavity",re:/空洞/g,er:/(?<!(?:pleural|thoracic|peritoneal|abdominal|chest) )\bcavit(?:y|ies|ary|ation)\b/gi},
  air:{zh:"膈下游离气体",en:"free air under the diaphragm",re:/(?<!胸膜?腔[^，。；]{0,16})游离气体|气腹|膈下积气/g,er:/\bpneumoperitoneum\b|\bfree (?:intraperitoneal |subdiaphragmatic |subphrenic )?(?:air|gas)\b(?! in the| within)/gi},
  // The next three appear only in CT cases
  pe:{ct:1,zh:"肺动脉栓塞",en:"pulmonary embolism",re:/肺(?:动脉)?栓塞|充盈缺损|血栓|栓子/g,er:/\b(?:pulmonary )?embol(?:ism|us|i)\b|\bfilling defects?\b|\bthromb(?:us|i)\b/gi},
  peri:{ct:1,zh:"心包积液",en:"pericardial effusion",re:/心包[^，。；]{0,6}积液/g,er:/\bpericardial (?:and pleural )?(?:effusions?|fluid)\b|\bh(?:a)?emopericardium\b/gi},
  ggo:{ct:1,zh:"磨玻璃影",en:"ground-glass opacity",re:/磨玻璃/g,er:/\bground[- ]glass\b|\bGGOs?\b/gi}
};
const SIDE_T={L:["左侧","left"],R:["右侧","right"],B:["双侧","bilateral"],M:["",""]};
const sideN=s=>SIDE_T[s]?T(...SIDE_T[s]):"";
const findN=f=>T(ALLF[f].zh,ALLF[f].en);
const nameOf=(f,s)=>LANG==="en"?(sideN(s)+" "+findN(f)).trim():sideN(s)+findN(f);
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const AREAS = [
  ["肺野","lungs",/肺野|双肺|两肺|左肺|右肺|肺[上中下]|[上中下]肺|肺纹理|肺叶|\blungs?\b|\blobes?\b|pulmonary/i],
  ["胸膜腔","pleural space",/气胸|胸腔积液|胸膜|胸水|积液|肋膈角|pneumothora|pleura|effusion|costophrenic/i],
  ["心影与纵隔","heart and mediastinum",/心影|心脏|心胸比|纵隔|心缘|\bheart\b|cardi|mediastin/i],
  ["膈与肋膈角","diaphragm and costophrenic angles",/膈(?!疝)|diaphragm(?!atic hernia)|costophrenic/i],
  ["骨骼","bones",/骨|肋(?!膈)|脊柱|胸椎|\bbon(?:e|es|y)\b|osseous|\bribs?\b|clavicle|spine|skelet|fracture/i]
];
const AREAS_CT = [
  ["肺","lungs",/双肺|两肺|左肺|右肺|余肺|肺野|肺[上中下]|[上中下]肺|\blungs?\b|\blobes?\b/i],
  AREAS[1],
  ["心脏与心包","heart and pericardium",/心脏|心影|心包|心室|\bheart\b|cardi/i],
  ["纵隔与大血管","mediastinum and great vessels",/纵隔|血管|肺动脉|主动脉|淋巴|肺门|mediastin|vessel|arter|aort|lymph|hil(?:ar|um)/i],
  AREAS[4]
];
const HEAD=/^[^：:\n]{1,40}[：:][ \t]*$/gm;

/* Chinese */
const NEG=/未见|未发现|未显示|没有|(?<![有])无(?!法)|否认|不伴|排除/g,POS=/可见|另见|伴有|伴|但见|(?<!未)见/g;
function sideZh(s){
  s=s.replace(/中线[^，。；]*?[左右]侧?[移偏]位?|纵隔[^，。；]*?[左右][移偏]位?|向[左右]侧?[^，。；]{0,2}[移偏]位?|左心|右心|左右/g,m=>"□".repeat(m.length));
  const h=[...s.matchAll(/双侧|双肺|两肺|两侧|双下|双上|左|右/g)].pop();
  return h?h[0]==="左"?"L":h[0]==="右"?"R":"B":null;
}
function parseZh(text){
  const out=[];
  const t=text.replace(HEAD,"").replace(/不能除外|不能排除|不除外|未除外|待除外|待排除?|无法排除/g,"可疑").replace(/,/g,"，").replace(/;/g,"；");
  for(const sent of t.split(/[。；\n]|\d[.、]\s?(?=\D)/)){
    let carry=null;
    for(const cl of sent.split("，")){
      const hits=[];
      for(const f in FIND)for(const m of cl.matchAll(FIND[f].re))hits.push({f,i:m.index,end:m.index+m[0].length,txt:m[0]});
      hits.sort((a,b)=>a.i-b.i);
      for(const h of hits){
        const pre=cl.slice(0,h.i),last=re=>{let p=-1;for(const m of pre.matchAll(re))p=m.index;return p};
        const n=last(NEG),p=last(POS);
        let neg=n>=0&&n>=p; // A negation counts only if it comes after the latest affirmative word
        if(/^(未见|不明显|消失|已吸收|未见显示)/.test(cl.slice(h.end).replace(/^本次/,"")))neg=true;
        if((h.f==="cm"||h.f==="peri"||FIND[h.f].sn)&&/不大|未|无|没有/.test(h.txt))neg=true;
        out.push({f:h.f,neg,side:sideZh(pre)||sideZh(cl.slice(h.end).split(/[、及和伴]/)[0])||carry,cl:cl.trim()});
      }
      carry=sideZh(cl)||carry;
    }
  }
  return out;
}

/* English */
const mask=s=>s.replace(/\b(?:shift(?:ed|ing)?|deviat(?:ed|ion)|displaced)\b[^.,;]{0,12}\b(?:left|right)\b|\b(?:left|right)ward\b|\b(?:left|right) (?:atri\w+|ventric\w+|heart)/gi,m=>"_".repeat(m.length));
const SIDE_E=/\b(?:bilateral(?:ly)?|both|bibasilar|biapical|left|right)\b/gi;
const code=w=>/^left$/i.test(w)?"L":/^right$/i.test(w)?"R":"B";
function sideEn(cl,i,end,carry){
  const m=mask(cl),after=m.slice(end),of=after.match(/^\s*(?:line\s*)?(?:is |are )?(?:seen |noted |present )?(?:of|in|on|at|along)\b[^,;]{0,40}?\b(left|right|both)\b/i);
  if(of)return code(of[1]);
  const p=[...m.slice(0,i).matchAll(SIDE_E)].pop();if(p)return code(p[0]);
  const n=[...after.matchAll(SIDE_E)][0];return n?code(n[0]):carry;
}
const NEG_E=/\b(?:no|not|without|negative for|free of|absence of|rather than|resolution of|resolved)\b/gi;
const BRK=/\b(?:but|however|although|except|there (?:is|are)|with(?!in|out)|and (?:an? )?(?:new |stable )?(?:small|moderate|large|mild|left|right|bilateral))\b/gi;
function parseEn(text){
  const out=[];
  const t=text.replace(HEAD,"").replace(/\b(?:cannot|can not|can't|could not|not)(?: be)? (?:entirely |completely )?(?:excluded?|ruled? out)\b/gi,"possible");
  for(const sent of t.split(/\.(?!\d)|[;\n]/)){
    let carry=null,negOn=false;const parts=sent.split(/,/);
    parts.forEach((cl,ci)=>{
      const hits=[];
      for(const f in FIND)for(const m of cl.matchAll(FIND[f].er))hits.push({f,i:m.index,end:m.index+m[0].length,txt:m[0]});
      hits.sort((a,b)=>a.i-b.i);
      // "No A, B or C": the negation covers the whole list
      const rest=parts.slice(ci).join(","),bare=cl.trim().split(/\s+/).length<=3&&!/\b(?:left|right|small|large|moderate|mild|new)\b/i.test(cl);
      const listed=/\b(?:or|nor)\b/i.test(rest)&&!/\b(?:is|are|was|were|seen|noted|present)\b/i.test(cl);
      const inherit=negOn&&(bare||listed)&&!/^\s*(?:but|however|with(?!out)|there)\b/i.test(cl);
      let endNeg=inherit;
      for(const h of hits){
        const pre=cl.slice(0,h.i),last=re=>{let p=-1;for(const m of pre.matchAll(re))p=m.index;return p};
        const n=last(NEG_E),b=last(BRK);
        let neg=n>=0?n>b:inherit&&b<0;
        const post=cl.slice(h.end);
        if(/^[^,;]{0,24}?\b(?:is|are|has|have|was|were)?\s*(?:not (?:\w+ )?(?:seen|visible|visuali[sz]ed|identified|present|evident)|(?:has |have )?(?:now )?resolved|absent)\b/i.test(post)&&!FINDANY(post.split(/\b(?:not|resolved|absent)\b/i)[0]))neg=true;
        if((h.f==="cm"||FIND[h.f].sn)&&/\b(?:not|no)\b/i.test(h.txt))neg=true;
        out.push({f:h.f,neg,side:sideEn(cl,h.i,h.end,carry),cl:cl.trim()});endNeg=neg;
      }
      if(!hits.length)endNeg=inherit||[...cl.matchAll(NEG_E)].length>0;
      negOn=endNeg;
      const s=[...mask(cl).matchAll(SIDE_E)].pop();if(s)carry=code(s[0]);
    });
  }
  return out;
}
function FINDANY(s){return Object.values(FIND).some(f=>new RegExp(f.er.source,"i").test(s))}

const parse=t=>isZh(t)?parseZh(t):parseEn(t);
const NOSIDE=["cm","hh","edema","emph","air","peri"]; // regions.js adds the findings without a side for other body parts
const sideOK=(want,got)=>want.includes("M")||want.includes(got);

// Checks are keyed by Chinese name, as in saved results; CHECK_EN gives the English labels
const CHECK_EN={描述完整:"Complete",关键征象:"Key findings",左右准确:"Correct side",有无准确:"Present or absent",前后一致:"Consistent",结论清楚:"Clear impression",危急沟通:"Urgent contact",后续建议:"Next step",导管位置:"Line position",部位准确:"Correct lobe"};
const checkN=n=>T(n,CHECK_EN[n]||n);

// Tooth numbers (FDI, such as 38) and liver segments (such as S5) imply a side. If a sentence gives no side, insert an invisible mark plus the side before the number, and remove it when quoting
const TAG=/\u2060(?:左侧|右侧|双侧|left |right |bilateral )/g;
function tagSide(t,rg){
  const re=rg.fdi?/(?<![\d.])[1-4][1-8](?![\d.]*\d|\s*(?:mm|cm|岁|%|years?))(?:(?:\s*(?:、|，|,|和|及|与|\/|and)\s*)+[1-4][1-8](?!\d))*/g:/(?<![A-Za-z])S[2-8](?!\d)(?:(?:\s*(?:、|，|,|和|及|与|\/|and)\s*)+S?[2-8](?!\d))*/g;
  const side=n=>rg.fdi?/^[23]/.test(n):/[2-4]/.test(n);
  return t.replace(/[^。；;\n]+/g,s=>s.replace(re,(m,i)=>{
    const cl=s.slice(0,i).split(/[，,]/).pop()+s.slice(i+m.length).split(/[，,]/)[0];
    if(/[左右]|双侧|两侧|\b(?:left|right|both|bilateral)\b/i.test(cl))return m;
    const L=new Set((m.match(rg.fdi?/\d\d/g:/\d/g)||[]).map(side)),k=L.size>1?2:L.has(true)?0:1;
    return"\u2060"+(isZh(t)?["左侧","右侧","双侧"]:["left ","right ","bilateral "])[k]+m;
  }));
}
function check(c,find,imp){
  useRg(c);
  if(RG[c.rg].fdi||RG[c.rg].seg){find=tagSide(find,RG[c.rg]);imp=tagSide(imp,RG[c.rg])}
  const F=parse(find),I=parse(imp),A=[...F,...I],R=[],all=find+"\n"+imp;
  if(RG[c.rg].uni){ // One-sided exam: once the side is stated, later sentences may omit it
    const one=t=>{const m=isZh(t)?t.match(/[左右]/):t.match(/\b(?:left|right)\b/i);return m?/左|left/i.test(m[0])?"L":"R":null},f=one(find)||one(imp),i=one(imp)||f;
    F.forEach(x=>x.side=x.side||f);I.forEach(x=>x.side=x.side||i);
  }
  const add=(n,ok,d)=>R.push({n,ok,d});
  const q=s=>{s=s.replace(TAG,"");return T("“"+s+"”","“"+s+"” ")},J=a=>[...new Set(a)].join(T("；","; "))+T("。","."),L=a=>a.join(T("、",", "));
  const body=find.replace(HEAD,"");
  const AR=RG[c.rg].areas,miss=AR.filter(a=>!a[2].test(body)).map(a=>T(a[0],a[1]));
  add("描述完整",!miss.length,miss.length?T("所见没有写到：","Not covered in the findings: ")+L(miss)+T("。","."):T("要求的"+"零一二三四五六"[AR.length]+"个部位都写到了。","All "+["","","two","three","four","five","six"][AR.length]+" regions are covered."));

  const keys=Object.keys(c.key),lat=[],neg=[];
  for(const x of A){
    const any=FIND[x.f].any,hit=any&&any.some(f=>c.key[f]);
    if(any&&(x.neg?hit&&!x.side:!hit&&!any.some(f=>c.ok[f])))neg.push(q(x.cl)+(x.neg?T("与本例存在的"+nameOf(any.find(f=>c.key[f]),"M")+"矛盾","contradicts the "+findN(any.find(f=>c.key[f]))+" in this case"):T("写成有"+findN(x.f)+"，本例并没有","reports "+findN(x.f)+", which this case does not have")));
    if(any)continue;
    const want=c.key[x.f]||c.ok[x.f];
    const said=RG[c.rg].multi&&A.some(y=>y.f===x.f&&!y.neg&&want&&sideOK(want,y.side)); // Several bones on one film: once one is correct, others may be negative or have no side
    if(x.neg){if(!said&&c.key[x.f]&&(!x.side||c.key[x.f].includes("M")||c.key[x.f].includes(x.side)||x.side==="B"))neg.push(q(x.cl)+T("否定了本例存在的"+findN(x.f),"denies the "+findN(x.f)+" present in this case"));}
    else if(!want)neg.push(q(x.cl)+T("写成有"+findN(x.f)+"，本例并没有","reports "+findN(x.f)+", which this case does not have"));
    else if(!sideOK(want,x.side)&&!(said&&!x.side)&&!(want[0]==="B"&&x.side&&A.some(y=>y.f===x.f&&!y.neg&&(y.side==="B"||y.side===(x.side==="L"?"R":"L"))))&&!(c.also&&c.also[x.f]===x.side&&A.some(y=>y.f===x.f&&!y.neg&&sideOK(want,y.side))))
      lat.push(q(x.cl)+(x.side?T("写成"+sideN(x.side)+"，应为"+sideN(want[0]),"says "+sideN(x.side)+", should be "+sideN(want[0])):T("没有写左右","gives no side")));
  }
  const has=(l,f)=>l.some(x=>x.f===f&&!x.neg),nm=a=>L(a.map(f=>nameOf(f,c.key[f][0])));
  const no=keys.filter(f=>!has(F,f));
  if(keys.length)add("关键征象",!no.length,no.length?T("所见没有写出：","Missing from the findings: ")+nm(no)+T("。","."):T("关键征象都写进了所见。","The findings include every key finding."));
  add("左右准确",!lat.length,lat.length?J(lat):T("没有发现左右错误。","No side error found."));
  if(c.loc){const[z,e,re,bad]=LOBES[c.loc],good=re.test(imp)||re.test(find)&&!bad.test(imp);add("部位准确",good,good?T("肺叶写对了。","The lobe is right."):T("应写明"+z+"。","The report should say "+e+"."));}
  add("有无准确",!neg.length,neg.length?J(neg):T("没有发现有无写反。","No present or absent error found."));

  const con=[];
  for(const f in FIND){
    if(FIND[f].any)continue;
    const a=F.filter(x=>x.f===f),b=I.filter(x=>x.f===f);if(!a.length||!b.length)continue;
    const ap=a.filter(x=>!x.neg),bp=b.filter(x=>!x.neg);
    if(!!ap.length!==!!bp.length)con.push(T(findN(f)+"在所见和印象里一有一无",findN(f)+" is present in one section and absent in the other"));
    else if(ap.length){
      const sa=new Set(ap.map(x=>x.side).filter(Boolean)),sb=new Set(bp.map(x=>x.side).filter(Boolean));
      if(sa.size&&sb.size&&![...sb].some(s=>sa.has(s)||sa.has("B")||s==="B"))con.push(T(findN(f)+"在所见和印象里左右不同",findN(f)+" changes side between findings and impression"));
    }
  }
  add("前后一致",!con.length,con.length?cap(J(con)):T("所见与印象没有矛盾。","Findings and impression agree."));

  let ok,d;
  if(keys.length){
    const m=keys.filter(f=>!has(I,f));ok=!!imp.trim()&&!m.length;
    d=ok?T("印象回答了主要问题。","The impression answers the main question."):T("印象缺少：","Missing from the impression: ")+nm(m)+T("。",".");
  }else{
    ok=/(未见|无)[^。；\n]{0,8}(异常|病变|疾病)|正常|\bno\b[^.;\n]{0,40}(abnormalit|disease|process|finding)|\bnormal\b|unremarkable/i.test(imp)||!!RG[c.rg].clear&&RG[c.rg].clear.test(imp);ok=ok&&!I.some(x=>!x.neg&&!c.ok[x.f]);
    d=ok?T("印象给出了明确的阴性结论。","The impression gives a clear negative conclusion."):T("印象应明确写出未见急性异常。","The impression should state that there is no acute abnormality.");
  }
  add("结论清楚",ok,d);

  if(c.act==="urgent")add("危急沟通",/通知|联系|电话|沟通|告知|危急|notif|\bcall|communicat|inform|discuss|contact|critical|urgent|immediate|phone/i.test(all),T("本例需要立即联系临床，并在报告里记录。","This case needs an immediate call to the clinical team, recorded in the report."));
  if(c.act==="ct")add("后续建议",/CT|复查|进一步|随访|增强|recommend|follow-?up|further|痰|活检|穿刺|sputum|biopsy|PET|MRI|磁共振|会诊|骨扫描|旧片|\bprior (?:scans?|films?|images?)|\bbone scan|\breferral/i.test(all),T("本例需要给出进一步检查或随访的建议。","This case needs a recommendation for further workup or follow-up."));
  if(c.act==="tube")add("导管位置",/导管|PICC|置管|管头|管端|catheter|\btips?\b|central line/i.test(all),T("检查目的是看置管，报告应写明导管头端位置。","The film was taken to check a line, so give the position of each tip."));
  return R;
}
