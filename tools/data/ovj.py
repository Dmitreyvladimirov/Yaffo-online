import io,sys,re,json,requests,concurrent.futures as cf
import pyarrow.parquet as pq
from shapely import wkb
from shapely.geometry import mapping
B='https://overturemaps-us-west-2.s3.amazonaws.com/'
R='release/2026-12-16.0/'
BB=(34.7500,32.0425,34.7665,32.0590)
S=requests.Session()
S.mount('https://',requests.adapters.HTTPAdapter(pool_maxsize=32,max_retries=4))
class F(io.RawIOBase):
    def __init__(s,k,n): s.k,s.n,s.p=k,n,0
    def readable(s):return True
    def seekable(s):return True
    def tell(s):return s.p
    def seek(s,o,w=0): s.p={0:o,1:s.p+o,2:s.n+o}[w];return s.p
    def read(s,n=-1):
        if n is None or n<0:n=s.n-s.p
        if n==0:return b''
        r=S.get(B+s.k,headers={'Range':f'bytes={s.p}-{s.p+n-1}'},timeout=90);r.raise_for_status();s.p+=len(r.content);return r.content
def ls(p):
    out=[];t=''
    while 1:
        r=S.get(B,params={'list-type':2,'prefix':p,**({'continuation-token':t} if t else {})},timeout=60).text
        out+=[(k,int(n)) for k,n in re.findall(r'<Key>([^<]+)</Key>.*?<Size>(\d+)</Size>',r,re.S)]
        m=re.search(r'<NextContinuationToken>([^<]+)',r)
        if not m:return out
        t=m[1]
def one(a):
    f=pq.ParquetFile(F(*a));md=f.metadata
    idx={md.row_group(0).column(i).path_in_schema:i for i in range(md.num_columns)}
    rows=[]
    for g in range(md.num_row_groups):
        rg=md.row_group(g);q=lambda c:rg.column(idx['bbox.'+c]).statistics
        if not(q('xmin').min<=BB[2] and q('xmax').max>=BB[0] and q('ymin').min<=BB[3] and q('ymax').max>=BB[1]):continue
        for r in f.read_row_group(g).to_pylist():
            b=r['bbox']
            if b['xmin']<=BB[2] and b['xmax']>=BB[0] and b['ymin']<=BB[3] and b['ymax']>=BB[1]:
                r['geometry']=mapping(wkb.loads(r['geometry']));rows.append(r)
    return rows
for th in sys.argv[1:]:
    fs=[x for x in ls(R+th+'/') if x[0].endswith('parquet')]
    with cf.ThreadPoolExecutor(12) as ex: rows=[r for l in ex.map(one,fs) for r in l]
    n=th.split('=')[-1]
    json.dump(rows,open(f'../data-jaffa/{n}.json','w'),default=str)
    print(n,len(fs),'files',len(rows),'rows',flush=True)
