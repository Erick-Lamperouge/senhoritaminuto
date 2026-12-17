"""Build optional, fixed, offline reference. No live routing or visitor locations."""
from pathlib import Path
import tempfile, json, zipfile, hashlib, time, sys, array, urllib.request, shutil
base='https://zenodo.org/api/records/11400243'
def load(url,timeout):
    return urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'MinutoUtil/1.0 (https://senhoritaminuto.com.br/util/)'}),timeout=timeout)
def licence(meta):
    # Zenodo returns legacy license.id or InvenioRDM rights[].id depending on its API.
    info=meta.get("metadata",{})
    doi=meta.get('doi') or meta.get('pids',{}).get('doi',{}).get('identifier') or info.get('doi')
    if doi!='10.5281/zenodo.11400243':raise ValueError('DOI')
    data=info.get('rights') or [info.get('license',{})]
    if not isinstance(data,list):data=[data]
    rights={str(d.get('id','') if isinstance(d,dict) else d).lower().strip() for d in data}
    if rights=={'cc-by-4.0'}:return 'cc-by-4.0'
    if rights=={'cc0-1.0'}:return 'cc0-1.0'
    raise ValueError('licence '+str(rights))

def index_roads(out):
    # Keep the entire release usable when the optional archive cannot be fetched.
    locs=json.loads((out/'cities/br.json').read_text())
    codes={str(code).encode():i for i,(_,code) in enumerate(locs)}
    n=len(codes)
    started=time.monotonic()
    try:
        with load(base,12) as r:
            meta=json.load(r)
        rights=licence(meta)
        with tempfile.TemporaryDirectory() as td:
            digest=hashlib.md5(usedforsecurity=False)
            z=Path(td)/'br.zip'
            try:
                conn=load(base+'/files/dist_brasil.zip/content',35)
            except OSError:
                conn=load('https://zenodo.org/records/11400243/files/dist_brasil.zip?download=1',35)
            with conn as r, z.open('wb') as file:
                while buf:=r.read(1024*1024):
                    if file.tell()+len(buf)>165000000:raise ValueError('unexpected archive size')
                    if time.monotonic()-started>330:raise ValueError(f'download timeout at {file.tell()} bytes')
                    digest.update(buf)
                    file.write(buf)
            if digest.hexdigest()!='94208ec0638f028cede27ee03e602918':raise ValueError('checksum')
            print('Minuto Util | verified source',z.stat().st_size,'bytes,',round(time.monotonic()-started),'seconds')
            table=array.array('H',[0])*(n*n)
            count=0
            with zipfile.ZipFile(z) as archive:
                src=max((f for f in archive.infolist() if f.filename.lower().endswith('.csv') and f.file_size<2_000_000_000),key=lambda f:f.file_size)
                with archive.open(src) as data:
                    headers=next(data).removeprefix(bytes.fromhex('efbbbf')).strip().replace(b'"',b'').split(b';')
                    if headers[:3]!=[b'orig',b'dest',b'dist']:raise ValueError('format '+str(headers[:4]))
                    for line in data:
                        a,b,m,_=line.replace(b'"',b'').split(b';',3)
                        if a not in codes or b not in codes or m in (b'',b'NA',b'NaN',b'Inf',b'null'): continue
                        dist=round(float(m)/200)
                        if 0<dist<50000 and a!=b:
                            # One unordered pair, per the published v1 methodology.
                            i,j=codes[a],codes[b]
                            if table[i*n+j]:raise ValueError('unexpected duplicate pair')
                            table[i*n+j]=table[j*n+i]=dist
                            count+=1
            if count!=15_437_346 or not 300<table[codes[b'2611606']*n+codes[b'2507507']]<1000:raise ValueError(f'coverage {count}')
            if not 650<table[codes[b'2504009']*n+codes[b'2611606']]<1500:raise ValueError('invalid reference distance')
            if sys.byteorder!='little':table.byteswap()
            d=Path(td)/'roads'
            d.mkdir()
            for k in range(0,n,32):
                (d/f'{k//32}.bin').write_bytes(table[k*n:(k+32)*n].tobytes())
            shutil.copytree(d,out/'roads')
            print('Minuto Util | reference v1, 2024 |',count,'pairs',rights)
        return rights
    except Exception as exc:
        print('Minuto Util | optional archive unavailable, using city search and manual distance |',str(exc)[:165])
        return False
