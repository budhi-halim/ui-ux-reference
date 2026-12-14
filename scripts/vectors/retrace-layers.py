"""Separate source RGB regions from antialias alpha to avoid noisy SVG bands.

Output remains a measured reconstruction, not an exact source-vector claim.
"""
from pathlib import Path
import json,gzip,hashlib,concurrent.futures,collections
import numpy as np
from PIL import Image
from vectorize import trace,fmt,svg_document,metrics,vectorize
ROOT=Path('/workspace/scratch/5feebae4c366/vector_revision')

def layers(im,colors=12):
 im=im.convert('RGBA');a=np.array(im);h,w=a.shape[:2];alpha=a[:,:,3];peak=int(alpha.max())
 if not peak:return vectorize(im)
 visible=alpha>=max(1,peak*.5)
 rgb=a[:,:,:3].copy();rgb[~visible]=np.median(rgb[visible],axis=0).astype(np.uint8)
 quant=Image.fromarray(rgb).quantize(colors=colors,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
 labels=np.array(quant);palette=np.array(quant.convert('RGB'));items=[];segments=0
 # Each original color region is reconstructed once; source AA is represented
 # by SVG coverage. This avoids tracing dozens of compression/noise fringe bands.
 for i in np.unique(labels):
  region=(labels==i)&visible
  if not region.any():continue
  color=np.median(a[:,:,:3][region],axis=0).round().astype(int);op=float(np.median(alpha[region]))/255
  p,n=trace(region,.2);segments+=n
  items.append(f'<path fill="#{color[0]:02x}{color[1]:02x}{color[2]:02x}" fill-opacity="{fmt(op)}" fill-rule="evenodd" d="{p}"/>')
 return svg_document(w,h,''.join(items)),{'method':'separated-color-region-contours','paths':len(items),'segments':segments,'paletteSize':colors,'reconstructionNote':'Original color regions traced separately from raster antialias coverage; comparison quantifies reconstruction error.'}

def work(pair):
 row,old=pair;meta=row['metadata'];im=Image.open(meta['file']).convert('RGBA');key=meta['pngSha256'][:20]
 try:
  svg,detail=layers(im,24 if old.get('kind')=='painted-artwork' else 8)
  q=metrics(svg,im);raw=svg.encode();gz=gzip.compress(raw,9,mtime=0)
  # Keep the smaller measured representation. No runtime substitution is made
  # here; the runtime registry has its own stricter quality gate.
  if len(gz)<old.get('svgGzipBytes',10**10) or 'error'in old:
   (ROOT/'traced'/f'{key}.svg').write_bytes(raw);(ROOT/'traced'/f'{key}.svg.gz').write_bytes(gz)
   rec={**old,**detail,'quality':q,'svgBytes':len(raw),'svgGzipBytes':len(gz),'svgSha256':hashlib.sha256(raw).hexdigest()};rec.pop('error',None)
   if 'comparisonBytes' not in rec:
    dest=ROOT/'comparisons'/f'{key}.webp';im.save(dest,format='WEBP',lossless=True,method=6,exact=True)
    rec.update(kind='symbolic-ui',w=im.width,h=im.height,comparisonBytes=dest.stat().st_size,comparisonLosslessRgba=bool(np.array_equal(np.array(im),np.array(Image.open(dest).convert('RGBA')))))
   return rec
  return old
 except Exception as e:return {**old,'retraceError':str(e)}

def main():
 old=[json.loads(l) for l in (ROOT/'trace-results.jsonl').open()];rows={x['metadata']['pngSha256']:x for x in map(json.loads,(ROOT/'recovery.jsonl').open()) if x['status']=='recovered'}
 selected=[x for x in old if x.get('svgGzipBytes',10**10)>4096 or 'error'in x];jobs=[(rows[x['originalSha256']],x) for x in selected]
 done=[];print('Refining',len(jobs),'layered reconstructions',flush=True)
 with concurrent.futures.ProcessPoolExecutor(max_workers=8) as pool:
  for i,rec in enumerate(pool.map(work,jobs,chunksize=8)):
   done.append(rec)
   if (i+1)%200==0:print(i+1,'done',flush=True)
 lookup={x['assetId']:x for x in done};final=[lookup.get(x['assetId'],x) for x in old]
 (ROOT/'trace-results-refined.jsonl').write_text(''.join(json.dumps(x,separators=(',',':'))+'\n' for x in final))
 print('Complete',len(final),{k:round(sum(x.get(k,0) for x in final)/1048576,2) for k in ['svgBytes','svgGzipBytes','comparisonBytes']},flush=True)
if __name__=='__main__':main()
