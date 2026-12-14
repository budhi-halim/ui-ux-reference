#!/usr/bin/env python3
"""Preserve full evidence JSON, serve verified gzip, keep source-address pointers.
Run after evidence generators and before package-reference-kit.py.
"""
import gzip,hashlib,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
NAMES=('precision-world-evidence.json','precision-transfer-evidence.json','precision-feedback-evidence.json','precision-motion-evidence.json')
def sha(data):return hashlib.sha256(data).hexdigest()
def main():
 entries=[]
 for name in NAMES:
  public=ROOT/'dist/reference'/name;original=ROOT/'reference-evidence'/name
  data=public.read_bytes();parsed=json.loads(data)
  if isinstance(parsed,dict) and parsed.get('transport')=='gzip':data=original.read_bytes()
  else:original.parent.mkdir(exist_ok=True);original.write_bytes(data)
  json.loads(data)
  zipped=gzip.compress(data,compresslevel=9,mtime=0);location=f'evidence/documents/{name}.gz';destination=ROOT/'dist/reference'/location;destination.parent.mkdir(parents=True,exist_ok=True);destination.write_bytes(zipped)
  entry={'path':name,'encoding':'gzip','publicPath':location,'bytes':len(data),'sha256':sha(data),'compressedBytes':len(zipped),'compressedSha256':sha(zipped)};entries.append(entry)
  pointer={'transport':'gzip','description':'The full unchanged evidence document is available through the verified reader or gzip transport. The portable kit contains the original JSON directly.','reader':f'evidence-reader.html?document={name}',**entry}
  public.write_text(json.dumps(pointer,indent=2)+'\n')
 (ROOT/'dist/reference/evidence-documents.json').write_text(json.dumps({'schemaVersion':1,'entries':entries},indent=2)+'\n')
 print(json.dumps({'documents':len(entries),'originalBytes':sum(e['bytes'] for e in entries),'hostedBytes':sum(e['compressedBytes'] for e in entries),'savedBytes':sum(e['bytes']-e['compressedBytes'] for e in entries)}))
if __name__=='__main__':main()
