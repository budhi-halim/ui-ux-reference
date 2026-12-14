"""Rebuild the daily milestone completion glyph from measured analytic geometry.

The supplied sprite has a white glyph over a yellow halo. The blue channel
isolates the glyph; it does not recover the source author's vector file. The
circle is truly circular, and both check arms are straight at 45 degrees.
"""
from pathlib import Path
import hashlib,json,math
import numpy as np
from PIL import Image
from vectorize import render,fmt
ROOT=Path(__file__).resolve().parents[2]
BASE=ROOT/'dist/reference'
# Constrained least-squares fit to original premultiplied blue coverage at 4x.
# Analytic circle/planes/polyline only: no raster contour vertices.
PARAMS={'centerX':51.97349931042009,'centerY':52.006561951594584,
 'outerRadius':29.986937881008874,'innerRadius':23.349536379092388,
 'startAngleDegrees':-47.352452999874934,'endCutXPlusY':126.67087707068916,
 'checkX':50.68303448098286,'checkY':63.43125036443683,
 'checkLeftArm':15.050366366695426,'checkRightArm':29.465278398402685,
 'checkWeight':7.57762256585254}
p=PARAMS;cx,cy=p['centerX'],p['centerY'];angle=math.radians(p['startAngleDegrees'])
def top(r):return cx+r*math.cos(angle),cy+r*math.sin(angle)
def bottom(r):
 k=p['endCutXPlusY']-cx-cy
 dx=(k+math.sqrt(2*r*r-k*k))/2
 return cx+dx,cy+k-dx
def point(v):return ' '.join(map(fmt,v))
ro,ri=p['outerRadius'],p['innerRadius']
ring=f'M{point(top(ro))}A{fmt(ro)} {fmt(ro)} 0 1 0 {point(bottom(ro))}L{point(bottom(ri))}A{fmt(ri)} {fmt(ri)} 0 1 1 {point(top(ri))}Z'
bx,by,left,right=p['checkX'],p['checkY'],p['checkLeftArm'],p['checkRightArm']
check=f'M{point((bx-left,by-left))}L{point((bx,by))}L{point((bx+right,by-right))}'
svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="104" height="104" viewBox="0 0 104 104"><g id="icon"><path fill="currentColor" d="{ring}"/><path fill="none" stroke="currentColor" stroke-width="{fmt(p["checkWeight"])}" stroke-linecap="butt" stroke-linejoin="miter" d="{check}"/></g></svg>\n'
file='vector-assets/primitives/daily-completion.svg';(BASE/file).write_text(svg)
source_file=BASE/'daily-progress-assets/completed.png'
a=np.asarray(Image.open(source_file).convert('RGBA'),dtype=float)/255
source=a[:,:,2]*a[:,:,3];vector=render(svg,104,104)[:,:,3]
x,y=source>=.5,vector>=.5
record={'source':{'file':'daily-progress-assets/completed.png','name':'icon_adventure_correct_halo','sha256':hashlib.sha256(source_file.read_bytes()).hexdigest()},'output':{'file':file,'sha256':hashlib.sha256(svg.encode()).hexdigest()},'method':'Constrained circular annulus with two straight cuts; straight 45-degree mitered check. No bitmap embedding or traced pixel steps.','parameters':PARAMS,'validation':{'glyphCoverageRmse':round(float(np.sqrt(np.mean((source-vector)**2))),6),'glyphSilhouetteIoU':round(float((x&y).sum()/(x|y).sum()),6),'comparison':'Original premultiplied blue channel versus librsvg SVG alpha at104x104. Blue isolates white glyph from yellow halo.'},'scope':'Shared ERP purchase approval and production milestones. Native daily-task specimen retains its original yellow-halo sprite. Gray disc and theme remain the documented ERP adaptation.'}
(BASE/'daily-completion-evidence.json').write_text(json.dumps(record,indent=2)+'\n')
print(json.dumps(record['validation']))
