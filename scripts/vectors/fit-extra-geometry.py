from pathlib import Path
import sys,json,importlib.util
import numpy as np
from PIL import Image
from scipy.ndimage import label,binary_fill_holes,binary_erosion
from scipy.optimize import least_squares
sys.path.insert(0,'/workspace/sites/sweet-times-endfield-erp/scripts/vectors')
from vectorize import svg_document,metrics,trace,fmt
ROOT=Path('/workspace/sites/sweet-times-endfield-erp/dist/reference');OUT=Path('/workspace/scratch/5feebae4c366/vector_revision/extra-primitives');OUT.mkdir(exist_ok=True)
def cov(p,x,y):
 cx,cy,w,h,r=p;r=min(r,w/2,h/2);qx=np.abs(x-cx)-(w/2-r);qy=np.abs(y-cy)-(h/2-r);d=np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-r;return np.clip(.5-d,0,1)
def initial(mask):
 yy,xx=np.where(mask);w=xx.max()-xx.min()+1;h=yy.max()-yy.min()+1;return[(xx.min()+xx.max()+1)/2,(yy.min()+yy.max()+1)/2,w,h,min(w,h)/2-.1]
def path(p):
 cx,cy,w,h,r=map(float,p);r=min(r,w/2,h/2);x=cx-w/2;y=cy-h/2
 return f'M{fmt(x+r)} {fmt(y)}H{fmt(x+w-r)}A{fmt(r)} {fmt(r)} 0 0 1 {fmt(x+w)} {fmt(y+r)}V{fmt(y+h-r)}A{fmt(r)} {fmt(r)} 0 0 1 {fmt(x+w-r)} {fmt(y+h)}H{fmt(x+r)}A{fmt(r)} {fmt(r)} 0 0 1 {fmt(x)} {fmt(y+h-r)}V{fmt(y+r)}A{fmt(r)} {fmt(r)} 0 0 1 {fmt(x+r)} {fmt(y)}Z'
def fit_shapes(im,masks,signs):
 a=np.array(im.convert('RGBA'),dtype=float)/255;h,w=a.shape[:2];yy,xx=np.mgrid[:h,:w];x=xx+.5;y=yy+.5;params=np.array([initial(m) for m in masks]);v=params.ravel();lo=(params-np.array([2,2,4,4,4])).ravel();hi=(params+np.array([2,2,4,4,4])).ravel();lo[4::5]=np.maximum(lo[4::5],.01)
 def model(v):return np.clip(sum(sign*cov(p,x,y) for p,sign in zip(v.reshape(-1,5),signs)),0,1)
 fitted=least_squares(lambda p:(model(p)-a[:,:,3]).ravel(),v,bounds=(lo,hi),max_nfev=200,ftol=1e-10,gtol=1e-10,xtol=1e-10).x.reshape(-1,5)
 body=f'<path fill="#fff" fill-rule="evenodd" d="'+''.join(path(p) for p in fitted)+'"/>'
 svg=svg_document(w,h,body);return svg,{'method':'measured-concentric-capsules','parameters':fitted.tolist(),'signedCoverage':signs,**metrics(svg,im)}
records=[]
for name in ['btn-common-normal-bg','btn-common-hover-bg','btn-common-mask','line-common-btn-bg-outline']:
 im=Image.open(ROOT/'precision-foundations-assets'/f'{name}.png').convert('RGBA');a=np.array(im);binary=a[:,:,3]>=128;lab,n=label(binary);sizes=sorted([(i,np.count_nonzero(lab==i)) for i in range(1,n+1)],key=lambda x:-x[1])
 if name=='btn-common-normal-bg':
  inside=lab==sizes[0][0];ring=lab==sizes[1][0];outer=binary_fill_holes(ring);mid=outer&~ring;masks=[outer,mid,inside];signs=[1,-1,1]
 elif name=='btn-common-hover-bg':outer=binary_fill_holes(binary);masks=[outer,binary_erosion(outer,iterations=2),binary_erosion(outer,iterations=4)];signs=[1,-1,1]
 elif name=='line-common-btn-bg-outline':outer=binary_fill_holes(binary);masks=[outer,outer&~binary];signs=[1,-1]
 else:masks=[binary_fill_holes(binary)];signs=[1]
 svg,rec=fit_shapes(im,masks,signs);(OUT/f'{name}.svg').write_text(svg);rec.update(name=name,original=f'precision-foundations-assets/{name}.png');records.append(rec);print(name,rec['alphaRmse'],rec['silhouetteIoU'],flush=True)
# The deco link consists of two native circles and their single horizontal rail.
name='deco-btnline';im=Image.open(ROOT/'precision-foundations-assets'/f'{name}.png').convert('RGBA');a=np.array(im)[:,:,3]/255;h,w=a.shape;yy,xx=np.mgrid[:h,:w];x=xx+.5;y=yy+.5
ys,xs=np.where(a>=.5);cy=(ys.min()+ys.max()+1)/2;left=xs[xs<w/2];right=xs[xs>w/2]
def dec(v):
 x1,x2,cy,r1,r2,thick=v;c1=np.clip(r1-np.hypot(x-x1,y-cy)+.5,0,1);c2=np.clip(r2-np.hypot(x-x2,y-cy)+.5,0,1);rail=np.clip(thick/2-np.abs(y-cy)+.5,0,1)*np.clip(x-x1+.5,0,1)*np.clip(x2-x+.5,0,1);return np.maximum(np.maximum(c1,c2),rail)
f=least_squares(lambda v:(dec(v)-a).ravel(),[3.5,20,cy,2.5,2.5,1],bounds=([1,18,cy-2,1,1,.1],[6,24,cy+2,4,4,3]),max_nfev=150).x
x1,x2,cy,r1,r2,t=f;svg=svg_document(w,h,f'<path d="M{fmt(x1)} {fmt(cy)}H{fmt(x2)}" stroke="#fff" stroke-width="{fmt(t)}"/><circle cx="{fmt(x1)}" cy="{fmt(cy)}" r="{fmt(r1)}" fill="#fff"/><circle cx="{fmt(x2)}" cy="{fmt(cy)}" r="{fmt(r2)}" fill="#fff"/>');rec={'name':name,'original':f'precision-foundations-assets/{name}.png','method':'measured-circle-link','parameters':list(map(float,f)),**metrics(svg,im)};(OUT/f'{name}.svg').write_text(svg);records.append(rec);print(name,rec['alphaRmse'],rec['silhouetteIoU'],flush=True)
# Suffix discs use an analytic outer circular edge and the recovered negative glyph.
for suffix in ['confirm','interactive','cancel']:
 name='icon-suffix-'+suffix;original=ROOT.parent/'assets/native-ui'/('icon_suffix_'+suffix+'.png');im=Image.open(original).convert('RGBA');a=np.array(im);binary=a[:,:,3]>=128;outer=binary_fill_holes(binary);inside=outer&~binary;outerAlpha=a[:,:,3]/255;outerAlpha[inside]=1;h,w=outer.shape;yy,xx=np.mgrid[:h,:w];x=xx+.5;y=yy+.5
 f=least_squares(lambda v:(np.clip(v[2]-np.hypot(x-v[0],y-v[1])+.5,0,1)-outerAlpha).ravel(),[w/2,h/2,min(w,h)/2-2],bounds=([w/2-3,h/2-3,min(w,h)/2-5],[w/2+3,h/2+3,min(w,h)/2]),max_nfev=100).x
 p,n=trace(inside,.05,alphamax=0 if suffix in ['confirm','cancel'] else .5);cx,cy,r=f;circle=f'M{fmt(cx+r)} {fmt(cy)}A{fmt(r)} {fmt(r)} 0 1 0 {fmt(cx-r)} {fmt(cy)}A{fmt(r)} {fmt(r)} 0 1 0 {fmt(cx+r)} {fmt(cy)}Z';svg=svg_document(w,h,f'<path fill="#fff" fill-rule="evenodd" d="{circle}{p}"/>');rec={'name':name,'original':'../assets/native-ui/'+original.name,'method':'measured-circle-and-source-negative-contour','parameters':list(map(float,f)),**metrics(svg,im)};(OUT/f'{name}.svg').write_text(svg);records.append(rec);print(name,rec['alphaRmse'],rec['silhouetteIoU'],flush=True)
(OUT/'evidence.json').write_text(json.dumps(records,indent=2))
