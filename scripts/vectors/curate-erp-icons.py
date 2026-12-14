#!/usr/bin/env python3
"""Build the reviewed ERP icon set from measured authoring geometry.

This builder uses only the Python standard library. It never traces at runtime,
embeds a bitmap, fetches a resource, or changes the native source inventory.
The committed models retain source identities, measured geometry and fit data.
Run without arguments to regenerate; --check verifies exact reproducibility.
"""
from pathlib import Path
import argparse, gzip, hashlib, json, re, sys
import xml.etree.ElementTree as ET

ROOT=Path(__file__).resolve().parents[2]
BASE=ROOT/'dist/reference'
MODEL=ROOT/'scripts/vectors/erp-icon-models.json'
GROUPS=[
 {'id':'actions','label':'Actions'},
 {'id':'navigation','label':'Navigation & selection'},
 {'id':'status','label':'Status & feedback'},
 {'id':'access','label':'People & access'},
 {'id':'records','label':'Records & communication'},
 {'id':'inventory','label':'Inventory & packaging'},
 {'id':'production','label':'Production & equipment'},
 {'id':'food','label':'Food, ingredients & plants'},
 {'id':'facilities','label':'Facilities & utilities'},
 {'id':'logistics','label':'Transfers & logistics'},
 {'id':'finance','label':'Finance & analytics'},
]
NOTE=('Measured reconstruction of the recovered source sprite. Mathematical circles, '
      'straight edges and smooth curves replace raster anti-alias steps. Native canvas '
      'bounds and source colors are retained; this is not an original authoring SVG.')
ALLOWED={'svg','g','defs','mask','path','rect','circle','ellipse','line','polyline','polygon',
         'filter','feGaussianBlur','linearGradient','radialGradient','stop','title','desc'}

def sha(raw):return hashlib.sha256(raw).hexdigest()
def json_bytes(value):return (json.dumps(value,ensure_ascii=False,indent=2)+'\n').encode()
def geometry_for(model,models,source_items,trail=()):
 """Directional exports share the reviewed base geometry, never a second trace."""
 if model['id'] in trail:raise ValueError('Cyclic icon variant: '+model['id'])
 if not model.get('variantOf'):return model['geometry']
 parent=models[model['variantOf']]
 if parent['sourceId']!=model['sourceId']:raise ValueError('A direction variant changed its source identity')
 source=source_items[model['sourceId']]
 transform={'flip-x':f'matrix(-1 0 0 1 {source["w"]} 0)',
            'flip-y':f'matrix(1 0 0 -1 0 {source["h"]})'}.get(model.get('transform'))
 if not transform:raise ValueError('Unsupported icon direction transform')
 return f'<g transform="{transform}">'+geometry_for(parent,models,source_items,trail+(model['id'],))+'</g>'
def make_svg(item,model,models,source_items):
 body=geometry_for(model,models,source_items).replace('CUT','erp-'+model['id']+'-cut')
 return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{item["w"]}" height="{item["h"]}" '
         f'viewBox="0 0 {item["w"]} {item["h"]}" preserveAspectRatio="none"><g id="icon">{body}</g></svg>').encode()
def validate_svg(raw,w,h):
 root=ET.fromstring(raw);ids=set();refs=[]
 if root.attrib.get('viewBox')!=f'0 0 {w} {h}':raise ValueError('Native bounds were not preserved')
 for element in root.iter():
  tag=element.tag.split('}')[-1]
  if tag not in ALLOWED:raise ValueError('Unapproved SVG element: '+tag)
  for name,value in element.attrib.items():
   if name.lower().startswith('on') or name.split('}')[-1] in ('href','src'):
    raise ValueError('Active or external SVG reference')
   if name=='id':
    if value in ids:raise ValueError('Duplicate SVG ID: '+value)
    ids.add(value)
   refs.extend(re.findall(r'url\(#([^)]*)\)',value))
   if ('url(' in value and not re.fullmatch(r'url\(#[^)]+\)',value)) or 'data:' in value or 'javascript:' in value:
    raise ValueError('External SVG resource')
 if any(ref not in ids for ref in refs):raise ValueError('Unresolved local SVG resource')
 if 'icon' not in ids:raise ValueError('Reusable #icon group is missing')
 if len(raw)>15000:raise ValueError('Unexpectedly complex icon asset')

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--check',action='store_true');args=ap.parse_args()
 model=json.loads(MODEL.read_text());catalog=json.loads(gzip.decompress((BASE/'icons-catalog.json.gz').read_bytes()))
 source_items={x['id']:x for x in catalog['items']}
 registry_text=(BASE/'vector-registry-data.js').read_text()
 registry={name:json.loads(re.search(r'export const '+name+r'=(.*?);\n',registry_text,re.S).group(1)) for name in ('vectorBindings','vectorFiles','vectorIcons')}
 files={};items=[];records=[];seen=set();groups={g['id'] for g in GROUPS}
 models={x['id']:x for x in model['icons']}
 for measured in model['icons']:
  slug=measured['id'];item=source_items[measured['sourceId']]
  variant=measured.get('variantOf');provenance=measured.get('provenance',{})
  native_state=bool(variant and provenance.get('kind')=='native-runtime-state')
  currency=item.get('kind')=='adapted'
  adapted=currency or bool(variant and not native_state)
  if slug in seen or measured['category'] not in groups:raise ValueError('Duplicate icon or unknown category')
  seen.add(slug)
  original=dict(item['original']);raw=(BASE/original['file']).read_bytes()
  if sha(raw)!=original['sha256']:raise ValueError('Original asset hash mismatch: '+slug)
  native=item
  if currency:
   native=next((x for x in catalog['items'] if x.get('cab')==item.get('cab') and x.get('object')==item.get('object') and x.get('kind')!='adapted'),item)
  src={'id':item['id'],'type':('native-runtime-state' if native_state else 'erp-direction-variant' if variant else 'erp-adaptation' if adapted else 'native-reconstruction'),
       'path':native['path'],'name':native['name'],'cab':item.get('cab'),'object':item.get('object'),
       'ppu':item.get('ppu'),'border':item.get('border'),
       'originalPngSha256':original.get('pngSha256')}
  if variant:
   src.update(variantOf=variant,displayTransform=measured['transform'],evidence=provenance)
   original['displayTransform']=measured['transform']
  # A pre-oriented export must never replace the untransformed source binding:
  # the native caller still applies its own state transform.
  runtime_bindings=[] if variant else [key for key,value in registry['vectorBindings'].items() if value==item['id']]
  runtime_files=[] if variant else [key for key,value in registry['vectorFiles'].items() if value==item['id']]
  # This records an already-enabled native binding, not an assertion that every
  # future ERP caller has been converted. New catalogue entries are reusable.
  active=bool(runtime_bindings and registry['vectorIcons'].get(item['id'],{}).get('runtimeSafe'))
  src['runtimeBindings']=runtime_bindings;src['runtimeFiles']=runtime_files
  svg=make_svg(item,measured,models,source_items);validate_svg(svg,item['w'],item['h'])
  path='vector-assets/erp/'+slug+'.svg';files[BASE/path]=svg
  if currency and slug in ('currency-rp','currency-usd'):
   # Existing native-derived bill callers and the gallery share one authoring model.
   files[BASE/'vector-assets/primitives'/f'{slug}.svg']=svg
   # Raw inventory metadata owns the stored transport hash for these derived
   # aliases. Refresh only that vector record; original source bytes stay intact.
   item['vector']['sha256']=sha(svg)
   item['vector']['method']=measured['method']
   item['vector'].pop('quality',None)
  vector={'file':path,'sha256':sha(svg),'method':measured['method'],'runtimeSafe':active,
          'note':(provenance['note'] if variant else 'Explicit ERP currency substitution on the native Wuling bill frame. The currency mark is an ERP adaptation; its source is a design reference, not a pixel-equality target.' if currency else NOTE)}
  if not adapted:vector['quality']=measured['quality']
  entry={'id':slug,'name':measured['name'],'category':measured['category'],'keywords':measured['keywords'],
         'use':measured['use'],'adapted':adapted,'previewBackdrop':'light' if currency else 'dark',
         'w':item['w'],'h':item['h'],'source':src,'original':original,'vector':vector}
  if measured.get('counterparts'):entry['counterparts']=measured['counterparts']
  items.append(entry)
  records.append({'id':slug,'source':src,'original':original,'vector':vector,
                  'measurementParameters':dict(zip(measured['parameterNames'],measured['parameters'])) if measured.get('parameterNames') else measured.get('parameters'),'reusedGeometryFrom':measured.get('reusedFrom')})
 group_order={g['id']:i for i,g in enumerate(GROUPS)};items.sort(key=lambda x:(group_order[x['category']],x['name'].lower()))
 counts={'selected':len(items),'nativeReconstructions':sum(x['source']['type']=='native-reconstruction' for x in items),
         'nativeRuntimeStates':sum(x['source']['type']=='native-runtime-state' for x in items),
         'erpAdaptations':sum(x['adapted'] for x in items),
         'currencyAdaptations':sum(x['source']['type']=='erp-adaptation' for x in items),
         'directionAdaptations':sum(x['source']['type']=='erp-direction-variant' for x in items),
         'newReconstructions':sum(not x.get('reusedFrom') and not x.get('variantOf') for x in model['icons']),
         'derivedDirectionExports':sum(bool(x.get('variantOf')) for x in model['icons']),
         'reviewedExistingGeometry':sum(bool(x.get('reusedFrom')) for x in model['icons']),
         'alreadyEnabledNativeBindings':sum(bool(x['source']['runtimeBindings']) for x in items)}
 excluded={'policy':'The collection includes recognizable ERP controls and source symbols for production, packaging, food and plant ingredients, stock categories, purchasing, logistics, facilities, quality checks and finance. Franchise-specific insignia and combat symbols are excluded; usefulness is evaluated in the Sweet Times ERP domain, not only generic web interfaces.',
           'sourceIdentityCount':len(catalog['items']),'notShownInDemo':len(catalog['items'])-len({x['source']['id'] for x in items}),
           'categories':['Character portraits, combat and skill symbols','Originium, faction and other franchise-specific emblems',
                         'Controller and platform keycaps','Painted item art, decorative labels and control-surface layers',
                         'Duplicate aliases and shadows without a standalone action','Missing source assets and non-image records'],
           'specificExamples':[{'sourceId':'cbc70bfa5098d2253bed','reason':'The calendar includes a large yellow question badge; it would imply an uncertain date rather than generic date selection.'},
                               {'sourceId':'aeb2e9765293edfeff71','reason':'This is an hourglass plus a clock, not a calendar.'},
                               {'sourceId':'56fa0e3e76c5352640b6','reason':'The narrow chevron includes a baked offset shadow. The clean native common back arrow is used for the curated navigation entry instead.'}],
           'sourceRetention':'Original recovered assets, runtime dependencies and source evidence are retained. They are not browsable as the ERP icon collection.'}
 public={'schemaVersion':1,'title':'ERP icon collection','groups':GROUPS,'summary':counts,'items':items,'excluded':excluded}
 files[BASE/'erp-icons.json']=json_bytes(public)
 evidence={'schemaVersion':1,'revision':11,'date':'2026-12-14','scope':'The selected ERP icon collection is fully supplied as standalone SVGs. This does not claim conversion of the complete game asset archive.',
           'summary':counts,'authoringModel':'scripts/vectors/erp-icon-models.json','builder':'scripts/vectors/curate-erp-icons.py',
           'sourceOrder':'Recovered sprite dimensions and pixels are the primary source. Original authoring vectors are absent. Native runtime orientation is identified from the owning prefab and Lua. ERP direction counterparts are explicitly distinguished from recovered native states.',
           'pairAudit':model.get('pairAudit',{}),
           'geometryMethod':model['method'],'review':['Inspected recovered inventory, factory, workshop, food, plant, logistics, facility and analytics candidates before selection.','Compared every selected source and reconstruction at enlarged size.',
                'Replaced raster edge facets in circles, checks, crosses, triangles, slots and bars with geometric primitives.',
                'Refined clock ring and hand centers separately; retained the floppy inset slot; joined warning apex correctly.',
                'Retained the receive-goods negative spaces and rounded lower corners; separated the pause glyph from its measured broad shadow.',
                'Reconstructed warehouse stock boxes, package/cargo slots, plant categories, recipe and food silhouettes, process machinery, utility circles and quality marks.',
                'Separated multicolor cake and humidity badge layers. Used transparent masks for original holes; never baked a dark gallery backdrop into a monochrome icon.',
                'Currency adaptations share canonical geometry across curated files and primitive aliases; native pixel-match metrics are deliberately omitted for their substituted marks.',
                'Directional exports reuse the approved base model with a dimension-derived reflection. A pre-oriented export cannot override the original source binding; native callers keep their own state transform.'],
           'verification':{'svgValidation':'XML allow-list, native viewBox, local-only resource references, unique IDs, reusable #icon group, original hashes, and deterministic output.','originalBytes':'No original asset was edited.',
                'qualityMetrics':'librsvg rasterization at original dimensions. Alpha IoU is sensitive to threshold crossings on thin anti-aliased strokes; the RGBA metric and visual comparison are also retained.',
                'limitations':'A measured reconstruction is not an original authoring SVG. Browser SVG antialiasing, Unity materials, display scaling and TMP text rendering are not guaranteed pixel-identical.'},
           'excluded':excluded,'records':records}
 files[BASE/'erp-icon-evidence.json']=json_bytes(evidence)
 # Gzip mtime0 makes updates reproducible and keeps future --check runs stable.
 files[BASE/'icons-catalog.json.gz']=gzip.compress(json_bytes(catalog),mtime=0)
 for destination,raw in files.items():
  if args.check:
   if not destination.exists() or destination.read_bytes()!=raw:raise SystemExit('Rebuild required: '+str(destination.relative_to(ROOT)))
  else:destination.parent.mkdir(parents=True,exist_ok=True);destination.write_bytes(raw)
 # Only delete stale files inside this generated, curated output directory.
 expected={p for p in files if p.parent==BASE/'vector-assets/erp'}
 extras=set((BASE/'vector-assets/erp').glob('*.svg'))-expected
 if args.check and extras:raise SystemExit('Stale curated SVG: '+str(next(iter(extras))))
 for file in extras:file.unlink()
 print(('Verified' if args.check else 'Built')+f' {len(items)} ERP icons: {counts["nativeReconstructions"]} native reconstructions, {counts["nativeRuntimeStates"]} native runtime states, {counts["erpAdaptations"]} explicit ERP adaptations; original hashes and SVG resources validated.')
if __name__=='__main__':main()
