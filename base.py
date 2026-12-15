import numpy as np, scipy.ndimage as nd
import json,base64,re
from pathlib import Path
S=4
H,W=996*S,2000*S
land=np.zeros(996*2000,dtype=bool)
pos=0;gap=0;sh=0;val=0
for b in base64.b64decode(re.search(r'"([^"]+)"',Path('kit/game/land.js').read_text())[1]):
 gap|=(b&127)<<sh
 if b>=128:sh+=7;continue
 if val:land[pos:pos+gap]=1
 pos+=gap;gap=0;sh=0;val=1-val
if val:land[pos:]=1
land=land.reshape(996,2000)
land[836:]=0
land=land.repeat(S,axis=0).repeat(S,axis=1)
raw=np.load('native.npy')
rec={int(i):v for i,v in json.loads(Path('places.json').read_text()).items()}
if __name__=='__main__':
 print('coverage',np.count_nonzero((raw!=0)&land)/land.sum(),np.count_nonzero(land&(raw!=0))/np.count_nonzero(raw))
 old=np.bincount(raw.ravel(),minlength=4600);new=np.bincount(raw[land],minlength=4600)
 print('poor:',[(v['n'],v['cc'],old[i].item(),new[i].item()) for i,v in rec.items() if v['km']>1200 and new[i]<old[i]*.4][:48])
 print('thai',[(v['n'],round(new[i]/max(old[i],1),2).item()) for i,v in rec.items() if v['cc']=='THA' and new[i]<old[i]*.85])
 print('off by',[(dx,dy,round(100*np.count_nonzero((np.roll(raw,(dy,dx),axis=(0,1))!=0)&land)/land.sum(),3)) for dx,dy in [(1,0),(-1,0),(0,1),(0,-1),(4,0),(0,-4),(0,4)]])
