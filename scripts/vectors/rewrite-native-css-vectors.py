"""Replace only verified native CSS URL strings; layout and tint stay intact."""
from pathlib import Path
import json,re,os,posixpath,hashlib
ROOT=Path('/workspace/sites/sweet-times-endfield-erp');BASE=ROOT/'dist/reference'
registry=(BASE/'vector-registry-data.js').read_text()
files=json.loads(re.search(r'export const vectorFiles=(.*);\n',registry).group(1));icons=json.loads(re.search(r'export const vectorIcons=(.*);\n',registry).group(1));mapping={p:icons[i]['file'] for p,i in files.items()}
parents=json.loads((BASE/'precision-foundations-evidence.json').read_text())['sprites'];sliceRecords=[]
sliceDir=BASE/'vector-assets/slices';sliceDir.mkdir(exist_ok=True)
for parent in parents:
 original=parent['file'].removeprefix('reference/')
 vector=mapping.get(original)
 # This owner consumes alpha only; its RGB source is intentionally not remapped.
 if original.endswith('/btn-common-hover-bg.png'):vector='vector-assets/primitives/btn-common-hover-bg.svg'
 if not vector or not parent.get('slices'):continue
 svg=(BASE/vector).read_text();body=re.search(r'<svg[^>]*>(.*)</svg>',svg,re.S).group(1)
 for part in parent['slices']:
  x0,y0,x1,y1=part['originalPixelRect'];w=x1-x0;h=y1-y0
  if not w or not h:continue
  filename=Path(part['file']).with_suffix('.svg').name;dest=sliceDir/filename
  data=f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{x0} {y0} {w} {h}" preserveAspectRatio="none" overflow="hidden">{body}</svg>'
  dest.write_text(data);old=str(Path(original).parent/part['file']);mapping[old]=dest.relative_to(BASE).as_posix();sliceRecords.append({'original':old,'vector':mapping[old],'sourceParent':original,'sourcePixelRect':part['originalPixelRect'],'sourceVector':vector})
changed=[]
for css in list(BASE.glob('*.css'))+list((ROOT/'dist/demo').glob('*.css')):
 old=css.read_text();replacements=[]
 def replace(match):
  quote=match.group(1);url=match.group(2)
  if url.startswith(('data:','http:','https:','#')):return match.group(0)
  absolute=(css.parent/url).resolve();key=os.path.relpath(absolute,BASE).replace(os.sep,'/')
  vector=mapping.get(key)
  if not vector:return match.group(0)
  target=os.path.relpath(BASE/vector,css.parent).replace(os.sep,'/');replacements.append({'original':url,'vector':target});return 'url('+quote+target+quote+')'
 new=re.sub(r'url\(([\'"]?)([^\)\'"]+)\1\)',replace,old)
 if new!=old:css.write_text(new);changed.append({'file':css.relative_to(ROOT).as_posix(),'replacements':replacements})
(BASE/'vector-css-slices-evidence.json').write_text(json.dumps({'schemaVersion':1,'rule':'Only source URL strings changed; native mask sizes, nine-slice geometry, tint, opacity, state selectors and animation declarations are unchanged.','slices':sliceRecords,'cssChanges':changed},indent=2))
print(json.dumps({'slices':len(sliceRecords),'cssFiles':len(changed),'URLReplacements':sum(len(x['replacements']) for x in changed),'files':[x['file'] for x in changed]},indent=2))
