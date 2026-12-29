import requests,json,time,collections
U='https://gisn.tel-aviv.gov.il/arcgis/rest/services/IView2/MapServer/'
def q(l,name):
    out=[];o=0
    while 1:
        for t in range(4):
            try:
                r=requests.get(U+f'{l}/query',params=dict(where='1=1',geometry='34.7500,32.0425,34.7665,32.0590',geometryType='esriGeometryEnvelope',inSR=4326,outSR=4326,spatialRel='esriSpatialRelIntersects',outFields='*',returnGeometry='true',f='json',resultOffset=o,resultRecordCount=1000,orderByFields=''),timeout=90).json();break
            except Exception as e: print('retry',e);time.sleep(3)
        if 'error' in r: print(l,r['error']);break
        f=r['features'];out+=f;o+=len(f)
        if not f or not r.get('exceededTransferLimit'):break
    json.dump(out,open(f'../data-jaffa/m_{name}.json','w'),ensure_ascii=False);print(name,len(out));return out
b=q(513,'build')
a=[x['attributes'] for x in b]
for k in a[0]:
    v=[x[k] for x in a if x[k] not in(None,'',' ')]
    print('  ',k,len(v),collections.Counter(map(str,v)).most_common(4))
t=q(628,'trees');print(collections.Counter(x['attributes']['tree_name'] for x in t).most_common(25))
c=q(574,'canopy');print(c[0]['attributes'] if c else '')
p=q(682,'heritage');print(p[0]['attributes'] if p else '')
q(507,'axes')
