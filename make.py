from base import *
from collections import Counter, defaultdict
TH={}
for start,names in [
 (10,'Bangkok|Samut Prakan|Nonthaburi|Pathum Thani|Phra Nakhon Si Ayutthaya|Ang Thong|Lopburi|Sing Buri|Chai Nat|Saraburi|Chonburi|Rayong|Chanthaburi|Trat|Chachoengsao|Prachinburi|Nakhon Nayok|Sa Kaeo'),
 (30,'Nakhon Ratchasima|Buriram|Surin|Si Sa Ket|Ubon Ratchathani|Yasothon|Chaiyaphum|Amnat Charoen|Bueng Kan|Nong Bua Lamphu|Khon Kaen|Udon Thani|Loei|Nong Khai|Maha Sarakham|Roi Et|Kalasin|Sakon Nakhon|Nakhon Phanom|Mukdahan|Chiang Mai|Lamphun|Lampang|Uttaradit|Phrae|Nan|Phayao|Chiang Rai|Mae Hong Son'),
 (60,'Nakhon Sawan|Uthai Thani|Kamphaeng Phet|Tak|Sukhothai|Phitsanulok|Phichit|Phetchabun'),
 (70,'Ratchaburi|Kanchanaburi|Suphan Buri|Nakhon Pathom|Samut Sakhon|Samut Songkhram|Phetchaburi|Prachuap Khiri Khan'),
 (80,'Nakhon Si Thammarat|Krabi|Phang Nga|Phuket|Surat Thani|Ranong|Chumphon'),
 (90,'Songkhla|Satun|Trang|Phatthalung|Pattani|Yala|Narathiwat')]:
 for j,n in enumerate(names.split('|')):TH['TH-'+str(start+j)]=n
def title(i):
 r=rec[i]
 return TH.get(r['iso'],r['n']) if r['cc']=='THA' else r['n']

# Only absorb small neighbours sharing a boundary inside the same country.
cut=1200
own={i:i for i,r in rec.items() if r['km']>=cut}
while True:
 batch={}
 for i,r in rec.items():
  if i in own:continue
  options=[(l,int(k)) for k,l in r['adj'].items() if int(k) in own and rec[int(k)]['cc']==r['cc']]
  if options:batch[i]=own[max(options)[1]]
 if not batch:break
 own.update(batch)
# Group neighboring small provinces without dropping islands or crossing a national border.
district_min_km=10000
groups=defaultdict(set)
for i,v in own.items():groups[v].add(i)
area={v:sum(rec[i]['km'] for i in ids) for v,ids in groups.items()}
for v in sorted(groups,key=area.get):
 if area[v]>=district_min_km:continue
 edges=Counter()
 for i in groups[v]:
  for j,length in rec[i]['adj'].items():
   u=own.get(int(j))
   if u and u!=v and rec[u]['cc']==rec[v]['cc']:edges[u]+=length
 if not edges:continue
 # Prefer another small neighbor, then the longest shared boundary.
 u=max(edges,key=lambda k:(area[k]<district_min_km,edges[k]))
 for i in groups[v]:own[i]=u
 area[u]+=area[v]
 groups[u].update(groups.pop(v))
for ids in groups.values():
 # Keep the metropolitan area searchable under Bangkok as its primary label.
 primary=max(ids,key=lambda i:(rec[i]['iso']=='TH-10',rec[i]['km'],-i))
 for i in ids:own[i]=primary
members=defaultdict(list)
adj=defaultdict(set)
lookup=np.zeros(max(rec)+1,np.uint16)
for i,v in own.items():
 lookup[i]=v
 if i!=v:members[v].append(i)
 for j in rec[i]['adj']:
  u=own.get(int(j))
  if u and v!=u:adj[v].add(u)

# Match the coastline of the existing pixel texture. Don't invent adjacency here.
unmatched=land&(raw==0)
for _ in range(12):
 y,x=np.where(unmatched)
 vals=np.zeros(len(y),np.uint16)
 for dy,dx in [(0,1),(1,0),(0,-1),(-1,0)]:
  v=raw[y+dy,(x+dx)%W]
  vals[vals==0]=v[vals==0]
 raw[y,x]=vals
 unmatched[y,x]=vals==0
grid=lookup[raw]
grid[~land]=0

def outline(mask,dx,dy):
 edges=defaultdict(list)
 for vertical in (0,1):
  y,x=np.where(mask[1:,1:]!=(mask[1:,:-1] if vertical else mask[:-1,1:]))
  forward=mask[y+1,x+1] ^ bool(vertical)
  for i,j,fw in zip(x.tolist(),y.tolist(),forward.tolist()):
   a=(i,j);b=(i+1-vertical,j+vertical)
   if fw:edges[a].append(b)
   else:edges[b].append(a)
 out=[]
 while edges:
  start=p=next(iter(edges))
  out.append(f'M{start[0]+dx} {start[1]+dy}')
  axis='';dist=0
  while True:
   q=edges[p].pop()
   if not edges[p]:del edges[p]
   x,y=q[0]-p[0],q[1]-p[1]
   next_axis='h' if x else 'v'
   if axis!=next_axis:
    if axis:out.append(axis+str(dist))
    dist=0;axis=next_axis
   dist+=x+y;p=q
   if p==start:break
  out.append('Z')
 return ''.join(out)

def regions(grid):
 for i,slices in enumerate(nd.find_objects(grid),1):
  if not slices:continue
  mask=grid[slices]==i
  parts,n=nd.label(mask)
  counts=np.bincount(parts.ravel());counts[0]=0
  if counts.max()<12:continue
  mask=counts[parts]>=4
  y0,x0=[s.start for s in slices]
  yy,xx=np.nonzero(mask)
  x0+=int(xx.min());y0+=int(yy.min())
  mask=mask[yy.min():yy.max()+1,xx.min():xx.max()+1]
  h,w=mask.shape
  m=np.pad(mask,1)
  d=nd.distance_transform_edt(m)
  y,x=np.unravel_index(d.argmax(),d.shape)
  yield i,dict(x=float(x+x0-.5),y=float(y+y0-.5),box=[x0,y0,x0+w,y0+h],size=int(mask.sum()),path=outline(m,x0,y0))
# Match the navigable ocean component of the full world, excluding inland lakes.
water,_=nd.label(~land[::S,::S])
ocean=water==water[0,0]
coast=np.zeros(grid.shape,np.int32)
for dy,dx in [(1,0),(-1,0),(0,1),(0,-1)]:
 y,x=np.nonzero(~ocean & np.roll(ocean,(-dy,-dx),axis=(0,1)))
 valid=(x+dx>=0)&(x+dx<W//S)&(y+dy>=0)&(y+dy<H//S)
 y,x=y[valid],x[valid]
 for offset in range(S):
  yy=y*S+(offset if dx else (S-1 if dy>0 else 0))
  xx=x*S+(offset if dy else (S-1 if dx>0 else 0))
  coast[yy,xx]=(y+dy)*(W//S)+x+dx
areas={}
for i,shape in regions(grid):
 r=rec[i]
 areas[i]=dict(id=i,km=r["km"]+sum(rec[j]["km"] for j in members[i]),n=title(i),en=r['n'] if title(i)!=r['n'] else r['alt'],cc=r['cc'],a2=r['a2'],c=r['c'],iso=r['iso'],merged=[title(j) for j in members[i]],**shape)
 if members[i]:
  areas[i]['aliases']=sorted({name for j in members[i] for name in (rec[j]['iso'],rec[j]['n'],rec[j]['alt']) if name and name!=title(j)})
 x0,y0,x1,y1=shape['box']
 shore=coast[y0:y1,x0:x1]
 yy,xx=np.where((shore!=0)&(grid[y0:y1,x0:x1]==i))
 if len(xx):
  j=np.argmin((xx+x0+.5-shape['x'])**2+(yy+y0+.5-shape['y'])**2)
  areas[i]['port']=int(shore[yy[j],xx[j]])
for i,r in areas.items():
 r['adj']=sorted(adj[i]&areas.keys())
 assert all(i in adj[j] for j in r['adj'])
 assert grid[int(r['y']),int(r['x'])]==i
countries={c:i for i,c in enumerate(sorted({r['cc'] for r in areas.values()}),1)}
countryLUT=np.zeros(len(lookup),np.uint16)
for i,v in areas.items():countryLUT[i]=countries[v['cc']]
outlines=[shape for i,shape in regions(countryLUT[grid])]
def dump(obj):return json.dumps(obj,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
Path('kit/game/regions.js').write_text('// Natural Earth Admin 1, v5.1.1. Four boundary units per map pixel.\nconst regions='+dump(areas)+', countryEdges='+dump(outlines)+';\n')
print('total',len(areas),'countries/territories',len(countries),'merged',sum(len(r['merged']) for r in areas.values()),'isolated',sum(not r['adj'] for r in areas.values()))
print('Thai',sum(r['cc']=='THA' for r in areas.values()),[(r['n'],r['merged']) for r in areas.values() if r['cc']=='THA' and r['merged']])
print('bounds',[(r['n'],r['box'],r['size']) for r in areas.values() if r['n'] in ('Chiang Mai','Bangkok','California','Shan State','Tokyo')])
