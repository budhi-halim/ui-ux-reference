"""Trace every recovered candidate; emit measured results before publishing."""
from pathlib import Path
import json,gzip,hashlib,collections,concurrent.futures,sys
import numpy as np
from PIL import Image
from vectorize import vectorize,metrics
ROOT=Path('/workspace/scratch/5feebae4c366/vector_revision')

def trace_one(row):
 meta=row['metadata'];im=Image.open(meta['file']).convert('RGBA');sha=meta['pngSha256'];key=sha[:20]
 try:
  a=np.array(im);mask=a[:,:,3]>=32;v=a[:,:,:3][mask]
  chroma=float(np.quantile(v.max(axis=1)-v.min(axis=1),.95)) if len(v) else 0
  ncolors=len(np.unique((v//16),axis=0)) if len(v) else 0
  kind='painted-artwork' if chroma>12 and ncolors>32 else 'symbolic-ui'
  svg,detail=vectorize(im,colors=48 if kind=='painted-artwork' else 24)
  quality=metrics(svg,im);raw=svg.encode();out=ROOT/'traced';out.mkdir(exist_ok=True)
  (out/f'{key}.svg').write_bytes(raw);(out/f'{key}.svg.gz').write_bytes(gzip.compress(raw,compresslevel=9,mtime=0))
  originals=ROOT/'comparisons';originals.mkdir(exist_ok=True);im.save(originals/f'{key}.webp',format='WEBP',lossless=True,method=6,exact=True)
  # WebP comparison is an exact RGBA transport, verified after decoding.
  check=np.array(Image.open(originals/f'{key}.webp').convert('RGBA'))
  exact=bool(np.array_equal(a,check))
  result={'assetId':key,'originalSha256':sha,'kind':kind,'chroma95':round(chroma,4),'quantizedColorCount':ncolors,'w':im.width,'h':im.height,'svgBytes':len(raw),'svgGzipBytes':(out/f'{key}.svg.gz').stat().st_size,'comparisonBytes':(originals/f'{key}.webp').stat().st_size,'comparisonLosslessRgba':exact,'svgSha256':hashlib.sha256(raw).hexdigest(),**detail,'quality':quality}
 except Exception as err:result={'assetId':key,'originalSha256':sha,'error':str(err)}
 return result

def main():
 rows=[json.loads(l) for l in (ROOT/'recovery.jsonl').open()];unique={}
 for row in rows:
  if row['status']=='recovered':unique[row['metadata']['pngSha256']]=row
 total=len(unique);print('Tracing',total,'unique source images',flush=True);stats=collections.Counter();sizes=collections.Counter();done=0
 with (ROOT/'trace-results.jsonl').open('w') as log,concurrent.futures.ProcessPoolExecutor(max_workers=8) as pool:
  for rec in pool.map(trace_one,unique.values(),chunksize=8):
   log.write(json.dumps(rec,separators=(',',':'))+'\n');done+=1;stats[rec.get('kind','error')]+=1
   for k in ['svgBytes','svgGzipBytes','comparisonBytes']:sizes[k]+=rec.get(k,0)
   if done%100==0:log.flush();print(done,'/',total,dict(stats),{k:round(v/1048576,2) for k,v in sizes.items()},flush=True)
 print('Complete',dict(stats),dict(sizes),flush=True)
if __name__=='__main__':main()
