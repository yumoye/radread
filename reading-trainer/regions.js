// Settings for each section. find: selectable findings (any is a general term used only to check reports; sn means the matched text contains its own negation). areas: regions the report must cover.
// wins: CT windows [code, Chinese, English]; image file names start with the code. views: X-ray projections. at: where a CT opens (0 to 1).
CASES.forEach(c=>c.rg=c.ct?"cct":"cxr");
const FIND_CHEST=FIND,noCt=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>!v.ct));
// mod: image type used by the menu. part: name in the section list within a type
const MODS={x:["X 线","X-ray","xray"],c:["CT","CT","ctscan"],m:["MRI","MRI","mri"]};
const RG={
 cxr:{mod:"x",part:["胸部","Chest"],name:["胸片","Chest X-ray"],hash:"read",find:noCt(FIND_CHEST),areas:AREAS,views:[["正位","Frontal"],["侧位","Lateral"]]},
 cct:{mod:"c",part:["胸部","Chest"],name:["胸部 CT","Chest CT"],hash:"ct",at:.3,find:FIND_CHEST,areas:AREAS_CT,wins:[["l","肺窗","Lung"],["m","纵隔窗","Soft tissue"],["b","骨窗","Bone"]]},
 head:{mod:"c",part:["头颅","Head"],name:["头颅 CT","Head CT"],hash:"head",at:.45,clear:/未见[^。；\n]{0,6}出血|\bno\b[^.;\n]{0,30}(?:h(?:a)?emorrhage|bleed)/i,wins:[["h","脑窗","Brain"],["s","硬膜下窗","Subdural"],["b","骨窗","Bone"]],
  find:{
   edh:{sn:1,zh:"硬膜外血肿",en:"epidural hematoma",re:/硬膜外[^，。；]{0,4}(?:血肿|出血|积血)/g,er:/\b(?:epidural|extradural) (?:h(?:a)?ematomas?|h(?:a)?emorrhages?|bleed(?:ing|s)?|collections?)\b|\bEDHs?\b/gi},
   sdh:{sn:1,zh:"硬膜下血肿",en:"subdural hematoma",re:/硬膜下[^，。；]{0,4}(?:血肿|出血|积血|积液)/g,er:/\bsubdural (?:h(?:a)?ematomas?|h(?:a)?emorrhages?|bleed(?:ing|s)?|collections?)\b|\bSDHs?\b/gi},
   sah:{sn:1,zh:"蛛网膜下腔出血",en:"subarachnoid hemorrhage",re:/蛛网膜下腔[^，。；]{0,4}(?:出血|积血)|蛛血/g,er:/\bsubarachnoid (?:h(?:a)?emorrhages?|blood|bleed(?:ing|s)?)\b|\bSAH\b/gi},
   iph:{sn:1,zh:"脑内血肿或挫伤",en:"brain hematoma or contusion",re:/脑(?:实质|内|叶)[^，。；]{0,4}(?:出血|血肿)|脑出血|挫裂?伤|[额颞顶枕]叶[^，。；]{0,6}(?:出血|血肿)|(?:基底节区?|丘脑|小脑|脑干)[^，。；]{0,4}(?:出血|血肿)/g,er:/\b(?:intraparenchymal|parenchymal|intracerebral|lobar|cerebral|cerebellar|basal ganglia|brain|(?:frontal|temporal|parietal|occipital)(?: lobe)?) (?:h(?:a)?ematomas?|h(?:a)?emorrhages?|bleed(?:ing|s)?)\b|\bcontusions?\b/gi},
   ivh:{sn:1,zh:"脑室内出血",en:"intraventricular hemorrhage",re:/脑室[^，。；]{0,5}(?:出血|积血)/g,er:/\bintraventricular (?:h(?:a)?emorrhages?|blood)\b|\bIVH\b/gi},
   shift:{sn:1,zh:"中线移位或占位效应",en:"midline shift or mass effect",re:/中线[^，。；]{0,8}(?:移位|偏移|[左右]移|偏)|占位效应/g,er:/\bmidline shift\b|\bmass effect\b|\bshift of (?:the )?midline\b|\bmidline (?:structures )?(?:is |are )?(?:not )?(?:shifted|displaced)\b/gi},
   hfx:{zh:"颅骨骨折",en:"skull fracture",re:/骨折/g,er:/\bfractures?\b/gi},
   inf:{zh:"脑梗死或软化灶",en:"infarct or encephalomalacia",re:/梗死|软化灶|脑软化/g,er:/\binfarct(?:s|ion|ions)?\b|\bencephalomalacia\b/gi},
   ich:{sn:1,any:["edh","sdh","sah","iph","ivh"],zh:"颅内出血",en:"intracranial hemorrhage",re:/颅内[^，。；]{0,4}(?:出血|血肿)/g,er:/\bintracranial (?:h(?:a)?emorrhages?|bleed(?:ing|s)?|h(?:a)?ematomas?)\b/gi}
  },
  areas:[
   ["脑实质","brain parenchyma",/脑实质|灰白质|白质|皮层|大脑|基底节|脑叶|[额颞顶枕]叶|小脑|脑干|脑内|parenchyma|gr[ae]y|lobes?\b|basal gangl|cerebell|cerebral|cortex|white matter/i],
   ["脑室、脑沟与脑池","ventricles, sulci and cisterns",/脑室|脑沟|脑池|ventric|sulc|cistern/i],
   ["中线结构","midline",/中线|midline/i],
   ["脑外间隙","extra-axial spaces",/硬膜|蛛网膜|脑外|subdural|epidural|extradural|extra-?axial|subarachnoid/i],
   ["颅骨","skull",/颅骨|骨折|骨质|颅底|skull|calvari|fracture|\bbones?\b/i]]},
 abd:{mod:"c",part:["腹部","Abdomen"],name:["腹部 CT","Abdominal CT"],hash:"abdomen",at:.35,multi:1,clear:/未见[^。；\n]{0,8}(?:急腹症|急性病变|占位|明显异常)|\bno\b[^.;\n]{0,40}(?:acute|mass|lesion)/i,wins:[["s","软组织窗","Soft tissue"],["v","肝窗","Liver"],["b","骨窗","Bone"]],
  find:{
   hl:{sn:1,zh:"肝脏占位",en:"liver lesion",re:/肝(?!门|内胆管|外胆管|动脉|静脉|周)[^，。；]{0,16}?(?:占位|肿块|结节|低密度灶|低密度影|低密度区|病灶|转移瘤?|癌|囊肿|血管瘤|肿瘤)/g,er:/\b(?:liver|hepatic)\b[^.;,]{0,40}?\b(?:mass(?:es)?|lesions?|nodules?|tumou?rs?|metastas[ie]s|cysts?|carcinomas?|hypodensit(?:y|ies))\b|\b(?:mass(?:es)?|lesions?|nodules?|tumou?rs?|metastas[ie]s)\b[^.;,]{0,30}?\b(?:liver|hepatic)\b/gi},
   pm:{sn:1,zh:"胰腺占位",en:"pancreatic lesion",re:/胰[^，。；]{0,14}?(?:占位|肿块|病灶|囊性灶|囊性病变|囊肿|肿瘤|癌|结节)/g,er:/\bpancrea(?:s|tic)\b[^.;,]{0,40}?\b(?:mass(?:es)?|lesions?|nodules?|tumou?rs?|cysts?|carcinomas?|cancer)\b|\b(?:mass(?:es)?|lesions?|tumou?rs?|cysts?)\b[^.;,]{0,30}?\bpancrea(?:s|tic)\b/gi},
   bm:{sn:1,zh:"肠道肿块",en:"bowel mass",re:/(?:直肠|结肠|肠道|肠壁|肠腔)[^，。；]{0,12}?(?:肿块|占位|肿瘤|癌|增厚)/g,er:/\b(?:rect(?:al|um)|colon(?:ic)?|colorectal|sigmoid|bowel)\b[^.;,]{0,40}?\b(?:mass(?:es)?|tumou?rs?|carcinomas?|cancer|thicken(?:ing|ed))\b|\b(?:mass|tumou?r|thickening)\b[^.;,]{0,30}?\b(?:rectum|rectal|colon|bowel)\b/gi},
   bo:{sn:1,zh:"肠梗阻",en:"bowel obstruction",re:/肠梗阻|肠管?[^，。；]{0,8}扩张/g,er:/\b(?:bowel|intestinal) obstruction\b|\bobstruct(?:ion|ed)\b[^.;,]{0,20}\bbowel\b|\b(?:dilated|distended)\b[^.;,]{0,24}\b(?:bowel|loops)\b|\bbowel\b[^.;,]{0,30}\b(?:dilat|disten)\w+/gi},
   hn:{sn:1,zh:"肾积水",en:"hydronephrosis",re:/肾积水|肾盂[^，。；]{0,8}扩张/g,er:/\bhydronephrosis\b|\bhydroureteronephrosis\b|\brenal pelvis\b[^.;,]{0,24}\bdilated\b|\bdilated\b[^.;,]{0,16}\brenal pelvis\b/gi},
   st:{sn:1,zh:"肾或输尿管结石",en:"urinary stone",re:/(?:肾|输尿管|泌尿系|尿路)[^，。；]{0,10}?结石/g,er:/\b(?:renal|kidney|ureter(?:al|ic)?|urinary|collecting system)\b[^.;,]{0,24}?\b(?:stones?|calcul(?:us|i))\b|\b(?:stones?|calcul(?:us|i))\b[^.;,]{0,30}?\b(?:kidneys?|ureters?|renal)\b|\b(?:nephro|uretero|uro)lithiasis\b/gi},
   an:{sn:1,zh:"腹主动脉瘤",en:"abdominal aortic aneurysm",re:/主动脉[^，。；]{0,8}?(?:瘤|扩张)/g,er:/\baneurysms?\b|\baneurysmal\b|\bAAA\b|\baort(?:a|ic)\b[^.;,]{0,24}\bdilat\w+/gi},
   fl:{sn:1,zh:"腹盆腔积液",en:"free abdominal fluid",re:/(?:腹盆?腔|盆腔)[^，。；]{0,8}?积液|腹水/g,er:/\bascites\b|\bfree (?:abdominal |pelvic |intraperitoneal )?fluid\b/gi},
   air:FIND_CHEST.air
  },
  areas:[
   ["肝","liver",/肝|\bliver\b|hepatic/i],
   ["胆、胰、脾","gallbladder, pancreas and spleen",/胆|胰|脾|gallbladder|bil(?:e|iary)|pancrea|spleen/i],
   ["肾与输尿管","kidneys and ureters",/肾|输尿管|kidney|renal|ureter|hydroneph/i],
   ["胃肠道","stomach and bowel",/肠|胃|bowel|colon|stomach|rect(?:al|um)|intestin/i],
   ["腹盆腔与大血管","peritoneal cavity and vessels",/腹盆?腔|盆腔|腹水|积液|游离气|主动脉|血管|淋巴|ascites|free (?:fluid|air|gas)|peritone|aort|vessel|lymph/i]]},
 bone:{mod:"x",part:["骨与关节","Bones and joints"],name:["骨关节 X 线","Bone X-ray"],hash:"bone",multi:1,clear:/未见[^。；\n]{0,8}(?:骨折|骨质异常)|\bno\b[^.;\n]{0,40}(?:fracture|bone lesion|osseous abnormality)/i,views:[["正位","Frontal"],["侧位","Lateral"]],
  find:{
   fx:FIND_CHEST.fx,
   disl:{zh:"关节脱位",en:"dislocation",re:/脱位/g,er:/\b(?:dislocations?|dislocated|subluxations?|subluxed)\b/gi},
   lyt:{zh:"骨质破坏或骨肿瘤",en:"bone destruction or bone tumor",re:/骨质破坏|溶骨|骨肿瘤|骨肉瘤|骨巨细胞瘤|骨囊肿|骨质缺损|透亮区|纤维瘤|内生软骨瘤|骨转移/g,er:/\b(?:bone|osseous|cortical) destruction\b|\b(?:lytic|blastic|destructive|lucent) (?:bone )?(?:lesions?|areas?|defects?)\b|\b(?:bone|giant[- ]cell) tumou?rs?\b|\bosteosarcomas?\b|\bbone cysts?\b|\bfibromas?\b|\benchondromas?\b|\bmetasta(?:sis|ses)\b/gi},
   exo:{zh:"骨软骨瘤或骨性突起",en:"osteochondroma or bony outgrowth",re:/骨软骨瘤|外生骨疣|骨性突起/g,er:/\bosteochondromas?\b|\bexostos[ie]s\b|\bbony outgrowths?\b/gi}
  },
  areas:[
   ["骨质","bones",/骨皮质|骨质|骨小梁|骨折|溶骨|cort(?:ex|ical)|trabecul|lytic|fracture|\bbones?\b|osseous/i],
   ["关节与对位","joints and alignment",/关节|对位|对线|脱位|joint|align|disloc/i],
   ["软组织","soft tissues",/软组织|soft tissue|swelling/i]]},
 mg:{mod:"x",part:["乳腺","Breast"],name:["乳腺 X 线","Mammography"],hash:"breast",multi:1,uni:1,clear:/未见[^。；\n]{0,8}(?:肿块|恶性征象|明确异常)|\bno\b[^.;\n]{0,40}(?:mass|malignan|abnormal)/i,views:[["CC 位","CC"],["MLO 位","MLO"]],
  find:{
   ms:{zh:"乳腺肿块",en:"breast mass",re:/肿块|占位|结节/g,er:/\b(?:mass(?:es)?|nodules?|tumou?rs?)\b/gi},
   mc:{zh:"可疑微钙化",en:"suspicious microcalcifications",re:/微钙化|可疑钙化|细小[^，。；]{0,6}钙化|多形性[^，。；]{0,6}钙化|沙砾样[^，。；]{0,4}钙化/g,er:/\bmicro-?calcifications?\b|\b(?:suspicious|pleomorphic|fine|clustered|grouped) (?:\w+ )?calcifications?\b/gi},
   bc:{zh:"典型良性钙化",en:"typically benign calcification",re:/良性钙化|爆米花样[^，。；]{0,4}钙化|蛋壳样[^，。；]{0,4}钙化|粗大[^，。；]{0,4}钙化|环形钙化|血管钙化/g,er:/\b(?:benign|popcorn|coarse|rim|eggshell|vascular)(?:[- ]\w+)? calcifications?\b/gi},
   di:{zh:"结构扭曲",en:"architectural distortion",re:/结构扭曲|结构紊乱/g,er:/\b(?:architectural )?distortion\b/gi},
   sk:{zh:"皮肤增厚或乳头回缩",en:"skin thickening or nipple retraction",re:/皮肤[^，。；未无不]{0,4}增厚|乳头[^，。；未无不]{0,4}(?:回缩|内陷|凹陷)|(?<=(?:皮肤|乳头)(?:未见|无|未|不)[^，。；]{0,4})(?:增厚|回缩|内陷|凹陷)/g,er:/\b(?:skin|nipple)[- ](?:\w+ )?(?:thickening|retraction|inversion)\b|\b(?:skin|nipple) is (?:thickened|retracted)\b|\bthickened skin\b|\bretracted nipple\b/gi},
   nd:{zh:"腋窝淋巴结肿大",en:"enlarged axillary lymph nodes",re:/淋巴结[^，。；]{0,8}(?:肿大|增大)|肿大[^，。；]{0,6}淋巴结/g,er:/\benlarged (?:\w+ ){0,3}nodes?\b|\blymphadenopathy\b|\badenopathy\b/gi}
  },
  areas:[
   ["腺体构成和肿块","breast composition and masses",/腺体|致密|脂肪|肿块|dens(?:e|ity)|fatty|fibroglandular|\bmass/i],
   ["钙化","calcifications",/钙化|calcif/i],
   ["皮肤与乳头","skin and nipple",/皮肤|乳头|\bskin\b|nipple/i],
   ["腋窝","axilla",/腋窝|腋下|淋巴结|axilla|lymph|node/i]]},
};
NOSIDE.push("sah","ivh","shift","hl","pm","bm","bo","an","fl");
const ALLF=Object.assign({},...Object.values(RG).map(r=>r.find));
const useRg=c=>{FIND=RG[c.rg].find};
