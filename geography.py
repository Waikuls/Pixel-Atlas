"""Read NE Admin 1 boundary data. Grid samples are in units of 1/4 Atlas pixel."""
from pathlib import Path
import json, shapefile, pyproj, shapely
import numpy as np
from collections import Counter, defaultdict
W,H,S=2000,996,4
r=shapefile.Reader('data/ne_10m_admin_1_states_provinces.shp')
geo=pyproj.Geod(ellps='WGS84')
result={}
borders=defaultdict(Counter)
segments={}
grid=np.zeros((H*S,W*S),dtype=np.uint16)
for idx,rec in enumerate(r.iterShapeRecords(),1):
 d=rec.record
 if d.adm0_a3=='ATA' or not (d.name or d.name_en):continue
 name=d.name_en or d.name
 ends=list(rec.shape.parts)+[len(rec.shape.points)]
 area=0
 for ni,(l,u) in enumerate(zip(ends,ends[1:])):
  pts=np.array(rec.shape.points[l:u])
  lon,lat=pts.T
  area+=geo.polygon_area_perimeter(lon,lat)[0]/1e6
  p=np.rint((lon+180)*1e6).astype('int64')*200000000+np.rint((lat+90)*1e6).astype('int64')
  for a,b in zip(p[:-1].tolist(),p[1:].tolist()):
   if a==b:continue
   key=(a,b) if a<b else (b,a)
   other=segments.pop(key,None)
   if other and other!=idx:
    dist=((a//200000000-b//200000000)**2+(a%200000000-b%200000000)**2)**.5
    borders[idx][other]+=dist;borders[other][idx]+=dist
   else:segments[key]=idx
  x=(lon+180)/.18
  xx=(x-60.4-np.clip((x-700)/650,0,1))*S
  yy=((90-lat)/.18-10.9)/.99155*S
  a,b=int(np.floor(min(xx))),int(np.ceil(max(xx)))
  c,e=max(0,int(np.floor(min(yy)))),min(H*S,int(np.ceil(max(yy))))
  if b<=a or e<=c:continue
  geom=shapely.Polygon(np.stack((xx,yy),axis=-1))
  mask=shapely.contains_xy(geom,np.arange(a,b)[None,:]+.5,np.arange(c,e)[:,None]+.5)
  rows,cols=np.nonzero(mask);ii=rows+c,(cols+a)%(W*S)
  if not shapely.is_ccw(geom.exterior):grid[ii]=np.where(grid[ii]==idx,0,grid[ii])
  else:grid[ii]=idx
 result[idx]=dict(n=name,alt=d.name if d.name!=name else '',iso=d.iso_3166_2,cc=d.adm0_a3,a2=d.iso_a2,c=d.admin,t=d.type_en,km=round(abs(area)),adj=borders[idx])
np.save('native.npy',grid)
Path('places.json').write_text(json.dumps(result,ensure_ascii=False))
print(len(result),sum(len(a['adj']) for a in result.values())//2,np.count_nonzero(grid))
print('Thailand',[(a['n'],a['km']) for a in result.values() if a['cc']=='THA' and a['km']<2000])
print('totals',[(k,sum(a['km']>=k for a in result.values())) for k in [800,1000,1200,1500,2000]])
print('biggest isolated regions',sorted([(a['km'],a['n']) for a in result.values() if not a['adj']],reverse=True)[:20])
