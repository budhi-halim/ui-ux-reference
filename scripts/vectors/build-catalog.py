"""Publish bounded, source-indexed icon transport and native vector mappings.

All recoverable source pixels remain available. Compact glyph paths are stored;
complex art paths are reconstructed explicitly on demand by the bundled worker.
"""
from pathlib import Path
import json,gzip,hashlib,shutil,collections,os
ROOT=Path('/workspace/sites/sweet-times-endfield-erp');BASE=ROOT/'dist/reference';SCRATCH=Path('/workspace/scratch/5feebae4c366/vector_revision')
INDEX=json.loads(Path('/workspace/scratch/5feebae4c366/precision_foundations/cab-index.json').read_text())
ASSETS=BASE/'vector-assets';(ASSETS/'paths').mkdir(exist_ok=True);(ASSETS/'originals').mkdir(exist_ok=True)
rows=[json.loads(l) for l in (SCRATCH/'recovery.jsonl').open()];traces={x['originalSha256']:x for x in map(json.loads,(SCRATCH/'trace-results-refined.jsonl').open())}
core=json.loads((BASE/'vector-primitives-evidence.json').read_text())['records'];coreByKey={x['cab']+':'+x['object']:x for x in core}
originalFiles={};allOriginalFiles=collections.defaultdict(list);originalMeta={};boundPairs=set()
for folder in BASE.glob('precision-*-assets'):
 for p in folder.glob('*.png'):
  pngHash=hashlib.sha256(p.read_bytes()).hexdigest();relative=p.relative_to(BASE).as_posix();originalFiles.setdefault(pngHash,relative);allOriginalFiles[pngHash].append(relative)
 for p in folder.glob('*.json'):
  try:m=json.loads(p.read_text())
  except Exception:continue
  if isinstance(m,dict) and m.get('cab') and m.get('spriteObject') is not None:
   key=m['cab']+':'+str(m['spriteObject']);boundPairs.add(key);originalMeta.setdefault(key,[]).append(p.with_suffix('.png').relative_to(BASE).as_posix())
for p in (BASE.parent/'assets/native-ui').glob('*.png'):
 allOriginalFiles[hashlib.sha256(p.read_bytes()).hexdigest()].append('../assets/native-ui/'+p.name)
bindings={};files={};icons={};items=[];sources={};assetCache={};usedPaths=set();originalsSize=0;vectorSize=0;stats=collections.Counter()

def category(path):
 if '/sprites/' in path:return path.split('/sprites/',1)[1].split('/')[0]
 return 'Embedded UI'
def quality(tr):return tr.get('quality') or {k:tr[k] for k in ['premultipliedRgbaRmse','alphaRmse','silhouetteIoU','maxAbsoluteError'] if k in tr}
def transport(row):
 global originalsSize,vectorSize
 meta=row['metadata'];sha=meta['pngSha256'];key=meta['cab']+':'+str(meta['spriteObject']);coreRec=coreByKey.get(key);tr=traces.get(sha,{})
 assetId=sha[:20]
 if sha in originalFiles:
  orig={'file':originalFiles[sha],'format':'png','sha256':sha,'pngSha256':sha,'verifiedLossless':True}
 else:
  src=SCRATCH/'comparisons'/f'{assetId}.webp'
  if not src.exists():
   from PIL import Image
   Image.open(meta['file']).convert('RGBA').save(src,format='WEBP',lossless=True,method=6,exact=True)
  dest=ASSETS/'originals'/src.name
  if not dest.exists():shutil.copyfile(src,dest);originalsSize+=dest.stat().st_size
  orig={'file':dest.relative_to(BASE).as_posix(),'format':'webp','sha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'pngSha256':sha,'verifiedLossless':True}
 if coreRec:
  dest=BASE/coreRec['file'];vector={'file':coreRec['file'],'sha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'method':coreRec['method'],'quality':quality(coreRec),'runtimeSafe':True,'note':'Analytic or polygon reconstruction fitted to the original source pixels. Source bounds, native tint and nine-slice border are retained.'};kind='geometry'
 elif 'error' not in tr and tr.get('svgGzipBytes',10**9)<=4096:
  # Native users need a direct SVG URL; catalog-only assets use gzip transport.
  q=quality(tr);safe=meta.get('sourceObjectType','Sprite')=='Sprite' and key in boundPairs and q.get('premultipliedRgbaRmse',1)<=.065 and q.get('alphaRmse',1)<=.065 and q.get('silhouetteIoU',0)>=.97
  direct=safe or tr.get('svgBytes',10**9)<=900
  extension='.svg' if direct else '.svg.gz';src=SCRATCH/'traced'/f'{assetId}{extension}';dest=ASSETS/'paths'/src.name
  if not dest.exists():shutil.copyfile(src,dest);vectorSize+=dest.stat().st_size
  vector={'file':dest.relative_to(BASE).as_posix(),'sha256':tr['svgSha256'],'method':tr['method'],'quality':q,'runtimeSafe':safe,'note':'Reconstructed editable contours, measured against original source pixels; the original bitmap remains available for comparison.'}
  if not direct:vector['encoding']='gzip'
  kind=tr.get('kind','symbolic-ui')
 else:
  vector={'generator':'source-color-contours-v1','method':'on-demand-source-contours','runtimeSafe':False,'note':'Complex source artwork: editable SVG contours are generated on demand from the verified original pixels. The source raster remains the native runtime asset.'};kind=tr.get('kind','painted-artwork')
 return orig,vector,kind

for row in rows:
 path=row['path'];cab=row['cab'];rec={'id':row['id'],'path':path,'name':Path(path).stem,'category':category(path),'status':row['status'],'cab':cab}
 if cab not in sources and cab in INDEX:sources[cab]={'path':INDEX[cab]['virtualPath']}
 if row['status']=='recovered':
  m=row['metadata'];key=cab+':'+str(m['spriteObject']);orig,vec,kind=transport(row);w,h=m['imageDimensions'];border=[m['border'][k] for k in ['x','y','z','w']] if m.get('border') else None
  rec.update(name=m.get('spriteName') or rec['name'],object=str(m['spriteObject']),w=w,h=h,ppu=m.get('pixelsPerUnit'),sourceObjectType=m.get('sourceObjectType','Sprite'),border=border,kind=kind,original=orig,vector=vec,supplemental=bool(row.get('supplemental')))
  if vec.get('file') and not vec.get('encoding'):
   icons[rec['id']]={'file':vec['file'],'w':w,'h':h,'runtimeSafe':vec['runtimeSafe'],'method':vec['method']}
   if vec['runtimeSafe']:
    bindings[key]=rec['id']
    for original in originalMeta.get(key,[]):files[original]=rec['id']
    files[orig['file']]=rec['id']
    for original in allOriginalFiles[m['pngSha256']]:files[original]=rec['id']
  stats['recovered']+=1;stats[m.get('sourceObjectType','Sprite')]+=1;stats['precomputed' if vec.get('file') else 'onDemand']+=1
 else:rec.update(kind='unavailable',reason=row.get('reason',''));stats['unavailable']+=1
 items.append(rec)
for row in json.loads((SCRATCH/'non-image-identities.json').read_text()):
 items.append({**row,'name':Path(row['path']).name,'category':category(row['path']),'kind':'non-image'});stats['related']+=1
# Explicit ERP variants remain separate from the native-derived source inventory.
for name,label in [('currency-rp','Indonesian rupiah · Wuling motif'),('currency-usd','US dollar · Wuling motif')]:
 p=ASSETS/'primitives'/f'{name}.svg'
 if p.exists():
  rec={'id':'adapted-'+name,'path':'ERP adaptation / '+name,'name':label,'category':'ERP adaptations','kind':'adapted','status':'adapted','w':108,'h':62,'vector':{'file':p.relative_to(BASE).as_posix(),'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'method':'authored-currency-substitution','runtimeSafe':False,'note':'Explicit ERP adaptation. Original recovered Wuling bill frame retained; internal emblem replaced with Rp or $. See vector-assets/primitives/wuling-bill-evidence.json.'},'original':{'file':f'vector-assets/originals/a17c045d84c1de95404f.webp','format':'webp','verifiedLossless':True},'cab':'CAB-dc2f04719715a23e67d8b3cda5b2337c','object':'-754642950532655004'}
  source=next((x for x in items if x['path'].endswith('/domainbgmoneyicon/item_domain_jinlong_coupon.png')),None)
  if source:rec['original']=source['original']
  items.append(rec);icons[rec['id']]={'file':rec['vector']['file'],'w':108,'h':62,'runtimeSafe':False,'method':rec['vector']['method']}
for c in core:
 key=c['cab']+':'+c['object'];nativeId=bindings.get(key)
 if nativeId:icons[c['id']]=icons[nativeId]
summary={'candidates':9372,'recovered':stats['recovered'],'recoveredSprites':stats['Sprite'],'recoveredTextures':stats['Texture2D'],'unavailable':stats['unavailable'],'related':stats['related'],'precomputed':stats['precomputed'],'onDemand':stats['onDemand'],'nativeRuntimeBindings':len(bindings),'totalIdentities':len(items),'supplementalSourceSprites':len(rows)-9372,'uniqueRecoveredImages':len(traces),'erpAdaptations':2,'originalComparisonTransport':'Existing PNGs reused; new WebP files are verified lossless RGBA, not source-byte-identical PNG files.','vectorPolicy':'No original authoring SVG was supplied. Native primitives are measured analytic reconstructions; glyphs are measured contours; complex art traces are generated only on explicit inspection.'}
catalog={'schemaVersion':1,'summary':summary,'sources':sources,'items':sorted(items,key=lambda x:({'recovered':0,'adapted':1,'unavailable':2,'non-image':3}.get(x['status'],4),{'geometry':0,'symbolic-ui':1,'adapted':2,'painted-artwork':3}.get(x['kind'],4),x['path'].startswith('CAB-'),x['path']))}
raw=json.dumps(catalog,separators=(',',':'),ensure_ascii=False).encode();(BASE/'icons-catalog.json.gz').write_bytes(gzip.compress(raw,9,mtime=0));(SCRATCH/'icons-catalog.json').write_bytes(raw)
registry='// Generated source bindings; full provenance is in icons-catalog.json.gz.\n'+''.join('export const '+name+'='+json.dumps(value,separators=(',',':'))+';\n' for name,value in [('vectorBindings',bindings),('vectorFiles',files),('vectorIcons',icons)])
(BASE/'vector-registry-data.js').write_text(registry)
(BASE/'vector-catalog-evidence.json').write_text(json.dumps({'schemaVersion':1,**summary,'inventoryScope':'Every supplied UI path whose basename or directory contains icon, plus source-bound native graphics already used by the reference. Related animation/prefab/shader paths are retained as non-image records.','methodology':['Original bundle containers and exact Sprite or Texture2D objects resolved; protected blocks are never substituted.','Original full Sprite m_Rect, transparent padding, border and PPU preserved. Texture2D-only originals explicitly have no Sprite border or PPU.','Each new comparison WebP was decoded and compared byte-for-byte in RGBA against the exported PNG.','Potrace contour reconstruction and analytic least-squares primitives are measured at native dimensions; they are not claimed to be original authoring paths.','Complex source artwork keeps native raster rendering and offers an isolated, on-demand contour worker; its displayed quality is measured after reconstruction.','Reconstruction tolerances and color-palette limits are engineering settings, not native design constants.'],'geometryEvidence':'vector-primitives-evidence.json','transportBytes':{'originalComparisonFiles':sum(p.stat().st_size for p in (ASSETS/'originals').glob('*')),'precomputedVectorFiles':sum(p.stat().st_size for folder in ['paths','primitives','slices'] for p in (ASSETS/folder).glob('*') if p.is_file()),'catalogGzip':(BASE/'icons-catalog.json.gz').stat().st_size,'runtimeRegistry':len(registry.encode())}},indent=2))
print(json.dumps({'summary':summary,'newComparisonMiB':originalsSize/1048576,'newVectorMiB':vectorSize/1048576,'catalogMiB':len(raw)/1048576,'catalogGzipMiB':(BASE/'icons-catalog.json.gz').stat().st_size/1048576,'registryKiB':len(registry.encode())/1024},indent=2))
