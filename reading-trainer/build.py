#!/usr/bin/env python3
"""Build the four training pages (X-ray, CT, CT part 2, MRI). Usage: python3 build.py OUTPUT_DIR"""
import re,sys,os,json,shutil
D=os.path.dirname(os.path.abspath(__file__))+'/';O=sys.argv[1].rstrip('/')+'/'
CFG=json.load(open(D+'pages.json'))   # urls, old (case order before the split)
src=open(D+'index.html').read()
P={'x':dict(js='cases.js cases.en.js reports.js checker.js regions.js bone.js mammo.js xray2.js',zh='X 线',en='X-ray',sec=['胸片','骨关节 X 线','儿童腕关节 X 线','乳腺 X 线','口腔全景片'],sen=['Chest X-ray','Bone X-ray','Pediatric wrist X-ray','Mammography','Dental panoramic X-ray'],cont='胸片、骨关节、儿童腕关节、乳腺和口腔全景片病例'),
   'c':dict(js='ct.js checker.js regions.js head.js abd.js',zh='CT',en='CT',sec=['胸部 CT','头颅 CT','腹部 CT'],sen=['Chest CT','Head CT','Abdominal CT'],cont='胸部 CT、头颅 CT 和腹部 CT 病例'),
   'c2':dict(js='checker.js regions.js ct2.js',zh='CT（二）',en='CT part 2',sec=['脊柱 CT','骨盆 CT','肾脏 CT'],sen=['Spine CT','Pelvic CT','Kidney CT'],cont='脊柱、骨盆和肾脏 CT 病例'),
   'm':dict(js='checker.js regions.js mri.js mri2.js',zh='MRI',en='MRI',sec=['脑 MRI','腰椎 MRI','膝关节 MRI','前列腺 MRI','肝脏 MRI','子宫 MRI'],sen=['Brain MRI','Lumbar spine MRI','Knee MRI','Prostate MRI','Liver MRI','Uterus MRI'],cont='脑、腰椎、膝关节、前列腺、肝脏和子宫 MRI 病例')}
LIM={'x':(['X 线片都是压缩后的图片，不是 DICOM 原图，细小病变可能看不清。','X-rays are compressed pictures, not original DICOM, so small lesions may be hard to see.'],
          ['胸片的参考判断以数据集里的原始放射报告为准，没有 CT 或病理证实。乳腺 X 线以数据集附带的放射报告为准，没有病理证实。骨关节、儿童腕关节和口腔全景片的数据集没有放射报告，参考判断依据数据集标注，每例点评里写明了哪些由标注提供、哪些由 AI 看图得出。','Chest X-ray reference answers follow the original radiology reports in the dataset, without CT or pathology proof. Mammography answers follow the radiology reports supplied with that dataset, without pathology proof. The bone, wrist and dental datasets have no radiology reports, so those answers follow the dataset labels. Each review says what came from the labels and what AI read from the images.']),
     'c':(['CT 都是压缩后的图片，不是 DICOM 原图，细小病变可能看不清。只显示原有层面，没有插值，每例的层数和层距写在滑块旁边。','CTs are compressed pictures, not original DICOM, so small lesions may be hard to see. They show only the slices that exist, with no interpolation. The number of slices and their spacing are next to the slider.'],
          ['数据集没有放射报告，参考判断依据数据集标注，每例点评里写明了哪些由标注提供、哪些由 AI 看图得出。','The datasets have no radiology reports, so reference answers follow the dataset labels. Each review says what came from the labels and what AI read from the images.']),
     'm':(['MRI 都是压缩后的图片，不是 DICOM 原图，细小病变可能看不清。每例的层数和层距写在滑块旁边，处理方式见下面的来源说明。','MRIs are compressed pictures, not original DICOM, so small lesions may be hard to see. The number of slices and their spacing are next to the slider. The source notes below say how the slices were prepared.'],
          ['数据集没有放射报告，参考判断依据数据集标注，每例点评里写明了哪些由标注提供、哪些由 AI 看图得出。','The datasets have no radiology reports, so reference answers follow the dataset labels. Each review says what came from the labels and what AI read from the images.'])}
LIM['c2']=(['CT 都是压缩后的图片，不是 DICOM 原图，细小病变可能看不清。矢状面和冠状面由横断面重建，处理方式见下面的来源说明。每例的层数和层距写在滑块旁边。','CTs are compressed pictures, not original DICOM, so small lesions may be hard to see. Sagittal and coronal views were rebuilt from the axial slices, as the source notes below describe. The number of slices and their spacing are next to the slider.'],LIM['c'][1])
MORE={'c':('c2','更多 CT：脊柱、骨盆、肾脏','More CT: spine, pelvis, kidneys'),'c2':('c','更多 CT：胸部、头颅、腹部','More CT: chest, head, abdomen')}
def one(s,pat,rep):
  s,n=re.subn(pat,lambda m:rep,s,flags=re.S);assert n==1,(pat,n);return s
def secs(s,mark,keep):
  a,b=s.split(mark);i=b.index('<h3>');head,rest=b[:i],b[i:]
  e=rest.index('<!--');S=re.split(r'(?=<h3>)',rest[:e]);S={re.match(r'<h3>(.*?)</h3>',x)[1]:x for x in S if x.strip()}
  return a+mark+head+''.join(S[k] for k in keep)+rest[e:]
for k,p in P.items():
  s=src;zh=(p["zh"]+" 阅片与报告训练").replace("） ","）");en=p['en']+' reading and reporting trainer'
  s=one(s,r'<title>.*?</title>',f'<title>{zh}</title>')
  s=one(s,r'<h1 .*?</h1>',f'<h1 data-zh="{zh}" data-en="{en}">{zh}</h1>')
  s=one(s,r'包含胸片、.*?病例。','包含'+p['cont']+'，菜单可跳到另外两类影像的网页。')
  if k!='x':
    s=one(s,r'<a href="#fix".*?</a>','');s=one(s,r'<section id="fix".*?</section>\n','<section id="fix" hidden></section>\n');s=one(s,r'另有报告改错练习和成绩页','另有成绩页')
  for m,h in(('x','xray'),('c','ctscan'),('m','mri')):
    if m!=k[0]:s=one(s,f'<a href="#{h}"',f'<a href="{CFG["urls"][m]}"')
  s=one(s,r'平片、CT 和 MRI 都是压缩后.*?滑块旁边。',LIM[k][0][0]);s=one(s,r'X-rays, CTs and MRIs are compressed.*?next to the slider\.',LIM[k][0][1])
  s=one(s,r'胸片的参考判断以数据集.*?由 AI 看图得出。',LIM[k][1][0]);s=one(s,r'Chest X-ray reference answers follow.*?read from the images\.',LIM[k][1][1])
  s=secs(s,'<h2>影像来源</h2>',p['sec']);s=secs(s,'<h2>Image sources</h2>',p['sen'])
  if k in MORE:u,a,b=MORE[k];s=one(s,'<!--MORE-->',f'<p id="more"><a href="{CFG["urls"][u]}" data-zh="{a}" data-en="{b}">{a}</a></p>')
  else:s=one(s,'<!--MORE-->','')
  if k=='c2':s=one(s,r' <p>多个数据集不允许商业使用[^\n]*\n','');s=one(s,r' <p>[^\n<]*(?:non-?commercial|commercial use)[^\n]*</p>\n','')
  js=['page.js']+p['js'].split()+['app.js'];s=one(s,r'(?:<script src="[\w.]+"></script>)+',''.join(f'<script src="{j}"></script>' for j in js))
  if k=='x':cfg='const OLD='+json.dumps(CFG['old'])+'; // Case order before the pages were split, used to convert old records\nconst CT_SRC={};\n'
  else:cfg='const CASES=[],CASES_EN={},ORIG={},FIXES=[],FIXES_EN=[],KINDS={},BASE_N=0;\n'+('const CT_SRC={};\n' if k in('m','c2') else '')
  if k!='x':cfg+=next(l for l in open(D+'cases.js') if l.startswith('const LOBES'))
  os.makedirs(O+k,exist_ok=True)
  open(O+k+'/page.js','w').write(f'// Image type of this page (x X-ray, c CT, c2 CT part 2, m MRI) and the page addresses\nconst PAGE="{k}",URLS={json.dumps(CFG["urls"])};\n'+cfg)
  open(O+k+'/index.html','w').write(s)
  for j in js[1:]:shutil.copyfile(D+j,O+k+'/'+j)
  of=lambda f:'m' if f[:3] in('mb-','ls-','kn-','pr-','lv-','ut-') else 'c2' if f[:3] in('sp-','pv-','kd-') else 'c'
  want=[f for f in os.listdir(D+'ct') if of(f)==k]
  for d in want:
    os.makedirs(O+k+'/ct/'+d,exist_ok=True)
    for f in os.listdir(D+'ct/'+d):
      t=O+k+'/ct/'+d+'/'+f
      if not os.path.exists(t) or os.path.getsize(t)!=os.path.getsize(D+'ct/'+d+'/'+f):shutil.copyfile(D+'ct/'+d+'/'+f,t)
  if k=='x':shutil.copytree(D+'img',O+k+'/img',dirs_exist_ok=True)
