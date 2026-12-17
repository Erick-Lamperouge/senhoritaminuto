"""Build optional, fixed, offline reference. No live routing or visitor locations."""
from pathlib import Path
import io, tempfile, json, zipfile, hashlib, time, sys, array, urllib.request, shutil
base='https://zenodo.org/api/records/11400243'
def load(url,timeout):
    return urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'MinutoUtil/1.0 (https://senhoritaminuto.com.br/util/)'}),timeout=timeout)
def index_roads(out):
    # Keep the entire release usable when the optional archive cannot be fetched.
    locs=json.loads((out/'cities/br.json').read_text())
    codes={str(code).encode():i for i,(_,code) in enumerate(locs)}
    n=len(codes)
    started=time.monotonic()
    try:
        with load(base,12) as r:
            meta=json.load(r)
        if meta['doi']!='10.5281/zenodo.11400243': raise ValueError('DOI')
        rights=[str(d.get('id','')).lower() for d in meta['metadata']['rights']]
        if not set(rights).intersection({'cc-by-4.0','cc0-1.0'}):raise ValueError('licence '+str(rights))
        with tempfile.TemporaryDirectory() as td:
            digest=hashlib.md5(usedforsecurity=False)
            z=Path(td)/'br.zip'
            with load(base+'/files/dist_brasil.zip/content',35) as r, z.open('wb') as file:
                while buf:=r.read(1024*1024):
                    if file.tell()>165000000 or time.monotonic()-started>110:raise ValueError('download limit')
                    digest.update(buf)
                    file.write(buf)
            if digest.hexdigest()!='94208ec0638f028cede27ee03e602918':raise ValueError('checksum')
            table=array.array('H',[0])*(n*n)
            count=0
            with zipfile.ZipFile(z) as archive:
                src=next(f for f in archive.infolist() if f.filename.endswith('.csv') and f.file_size<2_000_000_000)
                with archive.open(src) as data:
                    headers=next(data).strip().replace(b'"',b'').split(b';')
                    if headers[:3]!=[b'orig',b'dest',b'dist']:raise ValueError('format')
                    for line in data:
                        a,b,m,*_=line.replace(b'"',b'').split(b';')
                        if a not in codes or b not in codes or m in [b'',b'NA',b'NaN',b'Inf']: continue
                        dist=round(float(m)/200)
                        if 0<dist<50000 and a!=b:
                            table[codes[a]*n+codes[b]]=dist
                            count+=1
            if count<25_000_000 or not 300<table[codes[b'2611606']*n+codes[b'2507507']]<1000:raise ValueError('coverage')
            if sys.byteorder!='little':table.byteswap()
            d=Path(td)/'roads'
            d.mkdir()
            for k in range(0,n,32):
                (d/f'{k//32}.bin').write_bytes(table[k*n:(k+32)*n].tobytes())
            shutil.copytree(d,out/'roads')
            print('Minuto Util | reference v1, 2024 |',count,'pairs',rights)
        return True
    except Exception as exc:
        print('Minuto Util | optional archive unavailable, using city search and manual distance |',str(exc)[:165])
        return False
