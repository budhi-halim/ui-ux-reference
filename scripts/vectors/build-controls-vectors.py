"""Native quantity/slider vector primitives with source pixel measurements."""
from pathlib import Path
import importlib.util,json,sys,re,hashlib
import numpy as np
from PIL import Image
from scipy.optimize import minimize
from vectorize import svg_document,metrics,vectorize,fmt
spec=importlib.util.spec_from_file_location('primitives',Path(__file__).with_name('fit-primitives.py'));P=importlib.util.module_from_spec(spec);spec.loader.exec_module(P)
ROOT=Path('/workspace/sites/sweet-times-endfield-erp');BASE=ROOT/'dist/reference';OUT=BASE/'vector-assets/primitives';OUT.mkdir(parents=True,exist_ok=True)
SCRATCH=Path('/workspace/scratch/5feebae4c366');sourceSprites={x['name']:x for x in json.loads((SCRATCH/'precision_controls/sprites.json').read_text())}

def fit_endpoint(im):
 w,h=im.size
 def svg(v):
  top,outer,tip,inner,dy=v
  return svg_document(w,h,f'<path fill="#fff" d="M0 0H4V20H0ZM{fmt(top)} 0L{fmt(outer)} {fmt(dy)} {fmt(inner)} 10 {fmt(outer)} {fmt(20-dy)} {fmt(top)} 20 {fmt(tip)} 10Z"/>')
 result=minimize(lambda v:metrics(svg(v),im)['premultipliedRgbaRmse'],[16,19,6,12,3],method='Powell',bounds=[(14,17),(17.5,20),(4.5,8),(9,13),(1,4)],options={'xtol':.002,'ftol':1e-7,'maxiter':30})
 s=svg(result.x)
 return s,{'method':'measured-chevron-polygon','parameters':dict(zip(['topX','outerX','tipX','innerX','endY'],map(float,result.x))),'measurement':'Source 19×20 alpha and exact four-pixel endpoint bar; symmetric polygon least-squares fit, original direction preserved',**metrics(s,im)}

def metadata(name):
 p=BASE/'precision-controls-assets'/f'{name}.json'
 if p.exists():return json.loads(p.read_text())
 s=sourceSprites[name];d=s['sprite'];return {'cab':s['cab'],'spriteObject':int(s['pathId']),'spriteName':d['m_Name'],'rect':d['m_Rect'],'border':d['m_Border'],'pixelsPerUnit':d['m_PixelsToUnits'],'pngSha256':s['outputSha256'],'sources':[s['source']]}

records=[]
for name in ['quantity-button','endpoint-button','quantity-track','compact-track','quantity-plus','quantity-minus','quantity-endpoint','slider-handle','slider-background','slider-fill','purchase-strip','purchase-owned']:
 original=BASE/'precision-controls-assets'/f'{name}.png';im=Image.open(original).convert('RGBA');m=metadata(name);w,h=im.size
 if name in ['quantity-button','endpoint-button','slider-handle']:svg,data=P.fit_round_button(im,name=='slider-handle')
 elif name in ['quantity-plus','quantity-minus']:
  svg=svg_document(w,h,'<path fill="#fff" d="M12 0H16V12H28V16H16V28H12V16H0V12H12Z"/>' if name=='quantity-plus' else '<path fill="#fff" d="M0 0H28V4H0Z"/>');data={'method':'exact-source-rectangles','measurement':'Every source alpha pixel is binary; plus is union of x12..16 and y12..16 in28×28, minus is the full28×4 rectangle',**metrics(svg,im)}
 elif name=='quantity-endpoint':svg,data=fit_endpoint(im)
 elif name=='slider-background':
  outer,data=P.fit_capsule(im);a=np.array(im);inner=a.copy();inner[:,:,3]=np.where((a[:,:,:3].mean(axis=2)<230)&(a[:,:,3]>=128),255,0);inner[:,:,:3]=209
  innerSvg,innerData=P.fit_capsule(Image.fromarray(inner));b=re.search(r'<g id="icon">(.*)</g>',outer).group(1);b=re.sub(r'fill="#[0-9a-f]+"','fill="#fff"',b)
  c=re.search(r'<g id="icon">(.*)</g>',innerSvg).group(1);svg=svg_document(w,h,b+c);data={'method':'measured-nested-capsules','outer':data,'inner':innerData,**metrics(svg,im)}
 else:svg,data=P.fit_capsule(im)
 filename=f'vector-assets/primitives/{name}.svg';(BASE/filename).write_text(svg)
 entry={'id':'native-'+name,'file':filename,'w':w,'h':h,'cab':m['cab'],'object':str(m['spriteObject']),'border':[m['border'][k] for k in ['x','y','z','w']],'ppu':m.get('pixelsPerUnit',100),'original':'precision-controls-assets/'+name+'.png','originalPngSha256':hashlib.sha256(original.read_bytes()).hexdigest(),'sourceName':m['spriteName'],'sources':m.get('sources',[]),'runtimeSafe':True,**data};records.append(entry)
 print(name,data['premultipliedRgbaRmse'],data['silhouetteIoU'],flush=True)
(BASE/'vector-primitives-evidence.json').write_text(json.dumps({'schemaVersion':1,'status':'Measured SVG reconstructions of original raster sprites; these are not original authoring vectors.','colorPolicy':'Native source RGBA retained; source Image and Selectable tint remain runtime multipliers.','records':records},indent=2))
