"""Reconstruct only demonstration primitives with circles and straight edges.
Raster alpha supplies measured dimensions, never contour vertices. Reproducible
fit; does not claim original authoring SVGs or full-catalog completion.
"""
from pathlib import Path
import gzip,hashlib,json,math,re
import numpy as np
from PIL import Image
from scipy.optimize import minimize
from vectorize import svg_document,render,metrics,fmt
ROOT=Path(__file__).resolve().parents[2];BASE=ROOT/'dist/reference';OUT=BASE/'vector-assets/primitives'
catalog=json.loads(gzip.decompress((BASE/'icons-catalog.json.gz').read_bytes()));items={x['id']:x for x in catalog['items']};updates=[]
def fit_shape(id,fn,initial,bounds,name,alpha=True):
 item=items[id];im=Image.open(BASE/item['original']['file']).convert('RGBA');w,h=im.size;src=np.array(im,dtype=float)/255;src[:,:,:3]*=src[:,:,3:4]
 def doc(p):return svg_document(w,h,fn(p))
 def loss(p):
  v=render(doc(p),w,h);return np.mean((v[:,:,3]-src[:,:,3])**2) if alpha else np.mean((v-src)**2)
 fit=minimize(loss,initial,method='Powell',bounds=bounds,options={'maxiter':30,'xtol':.0005,'ftol':1e-8})
 svg=doc(fit.x);file='vector-assets/primitives/'+name+'.svg';(BASE/file).write_text(svg)
 vector={'file':file,'sha256':hashlib.sha256(svg.encode()).hexdigest(),'method':'analytic-circle-and-straight-edge-reconstruction','quality':metrics(svg,im),'runtimeSafe':True,'note':'Measured source raster dimensions reconstructed as mathematical circles, straight lines and exact angle constraints. No traced raster stair steps. Original source RGBA and bounds retained; not an original authoring SVG.'};item['vector']=vector
 updates.append({'id':id,'original':item['original'],'vector':vector,'parameters':list(map(float,fit.x))});print(name,vector['quality'],flush=True);return fit.x,svg

def check_shape(p,color='#fff'):
 x,y,left,right,t=p
 return f'<path d="M{fmt(x-left)} {fmt(y-left)}L{fmt(x)} {fmt(y)}L{fmt(x+right)} {fmt(y-right)}" fill="none" stroke="{color}" stroke-width="{fmt(t)}" stroke-linecap="butt" stroke-linejoin="miter"/>'
fit_shape('96aed6eb63393dad9af4',check_shape,[16.5,26,10,16,5.5],[(15,18),(24,28),(8,12),(14,18),(4,7)],'demo-selection-check')

def polar(x,y,r,a):a=math.radians(a);return x+r*math.cos(a),y+r*math.sin(a)
def arc(x,y,r,start,end):
 a,b=polar(x,y,r,start);c,d=polar(x,y,r,end);return f'M{fmt(a)} {fmt(b)}A{fmt(r)} {fmt(r)} 0 1 1 {fmt(c)} {fmt(d)}'
# Color is measured from opaque native pixels rather than theme substitution.
green=np.array(Image.open(BASE/items['dec9cfd06dd67c8fa208']['original']['file']).convert('RGBA'));rgb=np.median(green[:,:,:3][green[:,:,3]>=250],axis=0).round().astype(int);color='#'+''.join(f'{v:02x}' for v in rgb)
def correct(p):
 x,y,r,t,start,end,cx,cy,left,right,ct=p
 return f'<path d="{arc(x,y,r,start,end)}" fill="none" stroke="{color}" stroke-width="{fmt(t)}" stroke-linecap="butt"/>'+check_shape([cx,cy,left,right,ct],color)
fit_shape('dec9cfd06dd67c8fa208',correct,[20,20,14.5,3.5,-5,300,18.5,26,7,15,3.8],[(19,21),(19,21),(13.5,15.5),(2.8,4.5),(-12,6),(295,310),(17,20),(24.5,28),(6,8),(14,17),(3,4.8)],'demo-status-correct')

def magnifier(p):
 x,y,r,t,start,end,base,length,width=p
 # The handle is a true rectangle at45deg. Its4corners remain90deg.
 return f'<path d="{arc(x,y,r,start,end)}" fill="none" stroke="#fff" stroke-width="{fmt(t)}" stroke-linecap="butt"/><rect x="{fmt(base)}" y="{fmt(-width/2)}" width="{fmt(length)}" height="{fmt(width)}" fill="#fff" transform="translate({fmt(x)} {fmt(y)}) rotate(45)"/>'
fit_shape('f5cf32e055b79921b793',magnifier,[29.5,29,14.5,7,75,413,10,21,9],[(28,31),(27.5,31),(13.5,16),(6,8.5),(70,85),(400,420),(8,12),(18,23),(7,10.5)],'demo-search')

def triangle(p):
 left,top,width,height=p;return f'<path fill="#fff" d="M{fmt(left)} {fmt(top)}H{fmt(left+width)}L{fmt(left+width/2)} {fmt(top+height)}Z"/>'
fit_shape('4fbd8faee270cbc1ce5f',triangle,[0,0,45,23],[(0,2),(0,2),(41,45),(20,23)],'demo-dropdown-arrow')

def cap(p,mirror=False):
 x,y,r,t,sigma,opacity=p
 path=lambda rr:f'M100 {fmt(y-rr)}H{fmt(x)}A{fmt(rr)} {fmt(rr)} 0 0 0 {fmt(x)} {fmt(y+rr)}H100Z'
 body=f'<defs><filter id="shadow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="{fmt(sigma)}"/></filter></defs><path d="{path(r)}" fill="#000" opacity="{fmt(opacity)}" filter="url(#shadow)"/><path d="{path(r)}" fill="#fff"/><path d="{path(r-t)}" fill="#eee"/>'
 return f'<g transform="translate(34 0) scale(-1 1)">{body}</g>' if mirror else body
p,svg=fit_shape('d4df452b713604702b97',cap,[31.5,31.5,26.5,1.5,2,.45],[(30.5,32.5),(31,32),(25.5,27.5),(.5,2.5),(1,3),(.2,.7)],'demo-sort-left',False)
# One shared cap construction guarantees left/right radii agree. Preserve the
# owning source separate files and mirrored nine-slice borders.
item=items['b2872acf8f240683253a'];im=Image.open(BASE/item['original']['file']).convert('RGBA');svg=svg_document(34,63,cap(p,True));file='vector-assets/primitives/demo-sort-right.svg';(BASE/file).write_text(svg);item['vector']={**items['d4df452b713604702b97']['vector'],'file':file,'sha256':hashlib.sha256(svg.encode()).hexdigest(),'quality':metrics(svg,im)};updates.append({'id':item['id'],'original':item['original'],'vector':item['vector'],'parameters':list(map(float,p))})
# Normalize the round button primitive centers, not the authored RectTransforms.
#68px source bounds and27/25px visible radii are measured pixel primitives.
for name in ['quantity-button','endpoint-button']:
 file=OUT/(name+'.svg');svg=file.read_text();svg=re.sub(r'cx="[^"]+"','cx="34"',svg);svg=re.sub(r'cy="[^"]+"','cy="34"',svg);svg=svg.replace('r="26.993"','r="27"').replace('r="26.999"','r="27"').replace('r="24.987"','r="25"').replace('r="25.015"','r="25"');file.write_text(svg)
# Source glyph holes are check/cross primitives, not raster contour zigzags.
for id,name,kind in [('d46c39272ccdc274aa6d','icon-suffix-confirm','check'),('506e99f232a94e4a0267','icon-suffix-cancel','cross')]:
 def suffix(p):
  if kind=='check':hole=check_shape(p,'#000')
  else:
   x,y,length,t=p;hole=f'<path d="M{fmt(x-length)} {fmt(y-length)}L{fmt(x+length)} {fmt(y+length)}M{fmt(x+length)} {fmt(y-length)}L{fmt(x-length)} {fmt(y+length)}" fill="none" stroke="#000" stroke-width="{fmt(t)}" stroke-linecap="butt"/>'
  return f'<defs><mask id="cut"><rect width="52" height="52" fill="#fff"/>{hole}</mask></defs><circle cx="26" cy="26" r="20" fill="#fff" mask="url(#cut)"/>'
 params=[22.5,33,8,14,5] if kind=='check' else [26,26,8,5]
 bounds=[(21,24),(31,34),(6,10),(12,16),(3.5,6.5)] if kind=='check' else [(25,27),(25,27),(7,9),(4,6)]
 p,full=fit_shape(id,suffix,params,bounds,name+'-full')
 #44×44 sprite crop used by CommonBtn at native suffix placement(3,5).
 body=re.search(r'<g id="icon">(.*)</g>',full).group(1);cropped=svg_document(44,44,f'<g transform="translate(-3 -5)">{body}</g>');(OUT/(name+'.svg')).write_text(cropped)
# JumpHint/NormalIcon: same two exact45-degree chevrons, source points up.
def chevrons(p):
 x,y,length,gap,t=p
 return ''.join(f'<path d="M{fmt(x-length)} {fmt(y+length+off)}L{fmt(x)} {fmt(y+off)}L{fmt(x+length)} {fmt(y+length+off)}" fill="none" stroke="#fff" stroke-width="{fmt(t)}" stroke-linecap="butt" stroke-linejoin="miter"/>' for off in [0,gap])
fit_shape('acc73107fb1147795391',chevrons,[20.5,4.5,16.5,15,6],[(19.5,21.5),(3,6),(15,18),(13,17),(4,8)],'demo-source-chevron')
# Purchase/interact suffix: two true circular arcs separated by diagonal gaps.
def interactive(p):
 x,y,r,t,start,sweep=p
 paths=[]
 for offset in [0,180]:
  a,b=polar(x,y,r,start+offset);c,d=polar(x,y,r,start+sweep+offset)
  paths.append(f'<path d="M{fmt(a)} {fmt(b)}A{fmt(r)} {fmt(r)} 0 0 1 {fmt(c)} {fmt(d)}" fill="none" stroke="#000" stroke-width="{fmt(t)}" stroke-linecap="butt"/>')
 return '<defs><mask id="cut"><rect width="52" height="52" fill="#fff"/>'+''.join(paths)+'</mask></defs><circle cx="26" cy="26" r="20" fill="#fff" mask="url(#cut)"/>'
p,full=fit_shape('c946ebe2ecee8c512221',interactive,[26,26,10.5,5,-125,160],[(25.5,26.5),(25.5,26.5),(9.5,11.5),(3.5,6),(-140,-120),(145,170)],'icon-suffix-interactive-full')
body=re.search(r'<g id="icon">(.*)</g>',full).group(1);(OUT/'icon-suffix-interactive.svg').write_text(svg_document(44,44,f'<g transform="translate(-3 -5)">{body}</g>'))
# Background rings share cap centers. Height/2 defines a true semicircle, rather
# than preserving a subpixel straight side produced by the former raster fit.
def capsule(l,r,y,radius):
 return f'M{fmt(l)} {fmt(y-radius)}H{fmt(r)}A{fmt(radius)} {fmt(radius)} 0 0 1 {fmt(r)} {fmt(y+radius)}H{fmt(l)}A{fmt(radius)} {fmt(radius)} 0 0 1 {fmt(l)} {fmt(y-radius)}Z'
for id,name,w,h,l,r,y,radii in [
 ('bb7ff22666cb475d0026','btn-common-normal-bg',116,96,48.185,67.826,42.509,[38.269038867341175,35.275543549720965,33.27886713451464]),
 ('487d5f53cb9da68f8294','line-common-btn-bg-outline',100,80,40.399626452657,59.6095041274378,39.51008097435269,[38.39652171166531,33.40989942398835])]:
 body='<path fill="#fff" fill-rule="evenodd" d="'+''.join(capsule(l,r,y,rad) for rad in radii)+'"/>';svg=svg_document(w,h,body);file='vector-assets/primitives/'+name+'.svg';(BASE/file).write_text(svg);item=items[id];im=Image.open(BASE/item['original']['file']).convert('RGBA');item['vector']={**item['vector'],'sha256':hashlib.sha256(svg.encode()).hexdigest(),'method':'analytic-concentric-capsules','quality':metrics(svg,im),'note':'Source raster bounds/radii reconstructed as concentric semicircles; source node geometry and border-image slices retained.'};updates.append({'id':id,'original':item['original'],'vector':item['vector'],'parameters':{'leftCenter':l,'rightCenter':r,'centerY':y,'radii':radii}})
 # The CSS uses three independently sized SVG viewport slices. Regenerate their
 # viewBox only; arc geometry is identical in all three files.
 for f in (BASE/'vector-assets/slices').glob(name+'-*.svg'):
  old=f.read_text();box=re.search(r'viewBox="([^"]+)"',old).group(1);dims=re.search(r'width="([^"]+)" height="([^"]+)"',old).groups();f.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="{dims[0]}" height="{dims[1]}" viewBox="{box}" preserveAspectRatio="none"><g id="icon">{body}</g></svg>')

# Update every catalog alias of modified files, plus runtime registry entries.
for item in catalog['items']:
 v=item.get('vector',{});f=v.get('file')
 if f and not f.endswith('.gz') and Path(f).name in ['quantity-button.svg','endpoint-button.svg']:
  v['sha256']=hashlib.sha256((BASE/f).read_bytes()).hexdigest()
text=(BASE/'vector-registry-data.js').read_text()
registries={name:json.loads(re.search(r'export const '+name+r'=(.*?);\n',text,re.S).group(1)) for name in ['vectorBindings','vectorFiles','vectorIcons']}
for item in catalog['items']:
 if item['id'] not in [u['id'] for u in updates]:continue
 v=item['vector'];registries['vectorIcons'][item['id']]={'file':v['file'],'w':item['w'],'h':item['h'],'border':item['border'],'ppu':item['ppu'],'method':v['method'],'runtimeSafe':True}
 registries['vectorFiles'][item['original']['file']]=item['id'];registries['vectorBindings'][item['cab']+':'+item['object']]=item['id']
(BASE/'vector-registry-data.js').write_text('// Generated source bindings; full provenance is in icons-catalog.json.gz.\n'+''.join('export const '+k+'='+json.dumps(v,separators=(',',':'))+';\n' for k,v in registries.items()))
catalog['summary']['precomputed']=sum(bool(x.get('vector',{}).get('file')) for x in catalog['items'] if x['status']=='recovered');catalog['summary']['onDemand']=sum(bool(x.get('vector',{}).get('generator')) for x in catalog['items'] if x['status']=='recovered');catalog['summary']['nativeRuntimeBindings']=sum(bool(v.get('runtimeSafe')) for v in registries['vectorIcons'].values())
(BASE/'icons-catalog.json.gz').write_bytes(gzip.compress(json.dumps(catalog,separators=(',',':')).encode(),mtime=0))
(BASE/'demo-vector-refinement-evidence.json').write_text(json.dumps({'scope':'Only primitives currently used in demonstration controls or explicitly shown by the user. Remaining catalog held.','method':'Constrained analytic circles, arcs and straight-edge primitives fitted to original alpha. Anti-alias pixel steps are never input vertices.','caveat':'Measured reconstructions, not original authoring vectors. Raster fit is a shape metric, not a browser screenshot match.','records':updates},indent=2))
