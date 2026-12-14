"""Enumerate and export every supplied UI icon candidate, preserving failures.

Read-only original bundle inputs. Asset identity is its original container path,
not a guessed display name. Existing non-icon native UI sprites are also included
so the shared renderer can use the same vector treatment for basic geometry.
"""
from pathlib import Path
import os,sys,json,hashlib,collections,concurrent.futures
ROOT=Path('/workspace/scratch/5feebae4c366')
REPO=Path('/workspace/sites/sweet-times-endfield-erp')
OUT=ROOT/'vector_revision'
sys.path.insert(0,str(ROOT/'precision_foundations'))
import export_sprite as E

def ident(path):return hashlib.sha256(path.encode()).hexdigest()[:20]
def recover(task):
 cab,paths,extra=task
 result=[]
 try:
  raw=Path(E.INDEX[cab]['localPath']).read_bytes();_,files=E.decode(raw)
  env=E.UnityPy.Environment()
  for n,b in files.items():env.load_file(b,name=n)
  E._CACHE[cab]=(env,[{'virtualBundle':E.INDEX[cab]['virtualPath'],'bundleSha256':hashlib.sha256(raw).hexdigest(),'assetPaths':E.INDEX[cab]['assetPaths']}])
  textures={}
  container={}
  for p,ref in env.container.items():
   if ref.type.name=='Sprite':container[p]=int(ref.path_id)
   elif ref.type.name=='Texture2D':textures[p]=ref
  for path in paths:
   if path in textures:
    ref=textures[path];pid=int(ref.path_id);entry={'id':ident(path),'path':path,'cab':cab,'spriteObject':str(pid)}
    try:
     tex=ref.deref_parse_as_object();image=tex.image.convert('RGBA');dest=OUT/'originals'/f'{entry["id"]}.png';image.save(dest)
     rec={'file':str(dest),'sourceObjectType':'Texture2D','spriteObject':pid,'spriteName':tex.m_Name,'cab':cab,'sources':E._CACHE[cab][1],'border':None,'pixelsPerUnit':None,'imageDimensions':list(image.size),'pngSha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'note':'Original Texture2D pixels; no Sprite component, border, pivot or PPU is authored.'}
     entry.update(status='recovered',metadata=rec)
    except Exception as err:entry.update(status='unavailable',reason=str(err))
    result.append(entry);continue
   if path not in container:
    result.append({'id':ident(path),'path':path,'cab':cab,'status':'unavailable','reason':'The exact container path has no recoverable Sprite object.'});continue
   pid=container[path];entry={'id':ident(path),'path':path,'cab':cab,'spriteObject':str(pid)}
   try:
    rec=E.export(cab,pid,OUT/'originals'/f'{entry["id"]}.png')
    entry.update(status='recovered',metadata=rec)
   except Exception as err:entry.update(status='unavailable',reason=str(err))
   result.append(entry)
  for pid,meta in extra:
   if any(x.get('spriteObject')==str(pid) for x in result):continue
   path=next((p for p,pid0 in container.items() if pid0==int(pid)),f'{cab}:{pid}')
   entry={'id':ident(path),'path':path,'cab':cab,'spriteObject':str(pid),'supplemental':True}
   try:
    rec=E.export(cab,pid,OUT/'originals'/f'{entry["id"]}.png')
    entry.update(status='recovered',metadata=rec)
   except Exception as err:entry.update(status='unavailable',reason=str(err))
   result.append(entry)
 except Exception as err:
  result=[{'id':ident(p),'path':p,'cab':cab,'status':'unavailable','reason':str(err)} for p in paths]
 finally:E._CACHE.clear()
 return result

def main():
 OUT.mkdir(parents=True,exist_ok=True)
 tasks={};nonimage=[];paths={}
 for cab,rec in E.INDEX.items():
  if cab.endswith('.resS'):continue
  for p in rec['assetPaths']:
   if '/ui/' in p and ('icon' in Path(p).name.lower() or any('icon' in s.lower() for s in p.split('/')[:-1])):paths[p]=cab
 for p,cab in sorted(paths.items()):
  if p.endswith('.png'):tasks.setdefault(cab,[[],[]])[0].append(p)
  else:nonimage.append({'id':ident(p),'path':p,'cab':cab,'status':'non-image','reason':'Source component/animation/shader identity; not a Sprite image.'})
 seen=set()
 for mp in (REPO/'dist/reference').glob('precision-*-assets/*.json'):
  try:m=json.loads(mp.read_text())
  except Exception:continue
  if isinstance(m,dict) and m.get('cab') and m.get('spriteObject') is not None:
   key=(m['cab'],str(m['spriteObject']))
   if key in seen:continue
   seen.add(key);tasks.setdefault(m['cab'],[[],[]])[1].append((str(m['spriteObject']),str(mp)))
 for m in json.loads((ROOT/'precision_controls/sprites.json').read_text()):
  key=(m['cab'],str(m['pathId']))
  if key not in seen:seen.add(key);tasks.setdefault(key[0],[[],[]])[1].append((key[1],None))
 (OUT/'non-image-identities.json').write_text(json.dumps(nonimage,indent=2))
 (OUT/'inventory-summary.json').write_text(json.dumps({'iconCandidates':len(paths)-len(nonimage),'nonImageIdentities':len(nonimage),'bundleTasks':len(tasks)},indent=2))
 print('Inventory',len(paths)-len(nonimage),'PNG identities;',len(nonimage),'non-image;',len(tasks),'bundle tasks',flush=True)
 done=0;stats=collections.Counter()
 with (OUT/'recovery.jsonl').open('w') as log,concurrent.futures.ProcessPoolExecutor(max_workers=8) as pool:
  jobs={pool.submit(recover,(cab,p,e)):cab for cab,(p,e) in tasks.items()}
  for future in concurrent.futures.as_completed(jobs):
   for row in future.result():log.write(json.dumps(row,separators=(',',':'))+'\n');stats[row['status']]+=1
   done+=1
   if done%200==0:log.flush();print(done,'/',len(tasks),dict(stats),flush=True)
 print('Complete',dict(stats),flush=True)
if __name__=='__main__':main()
