import requests,json
U='https://gisn.tel-aviv.gov.il/arcgis/rest/services/IView2/MapServer/513/query'
out=[];o=0
while 1:
    r=requests.get(U,params=dict(where='ms_komot>=11',geometry='34.735,32.015,34.790,32.080',geometryType='esriGeometryEnvelope',inSR=4326,outSR=4326,outFields='oid_mivne,ms_komot,gova_simplex_2019,year',f='json',resultOffset=o,resultRecordCount=1000),timeout=60).json()
    if 'error' in r: print(r['error']);break
    out+=r['features'];o+=len(r['features'])
    if not r.get('exceededTransferLimit'):break
json.dump(out,open('../data-jaffa/m_far.json','w'));print('far',len(out))
