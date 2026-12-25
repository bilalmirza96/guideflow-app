import sys,glob,json,os,numpy as np
from PIL import Image
R={}
for f in glob.glob(sys.argv[1]+'/res_*.json'):
  for r in json.load(open(f)): R[(r['name'],r['i'])]=r
o={}
for (n,i),r in R.items():
  fs=sorted(glob.glob(r['d']+'/*.png'));A=[(float(os.path.basename(f)[5:-4]),f) for f in fs]
  if not A: o.setdefault(n,[]).append((0,0,0,r,0));continue
  im=[np.asarray(Image.open(f).convert('RGB')).astype(np.int16) for _,f in A];sh=im[-1].shape;fin=im[-1]
  d=[np.abs(x-fin) if x.shape==sh else np.full(sh,99) for x in im]
  cnt=[int((x.max(2)>8).sum()) for x in d];s=[float(x.sum()) for x in d]
  pre=[k for k,(t,_) in enumerate(A) if t<=0];k0=pre[-1] if pre else 0
  post=[k for k in range(len(A)) if A[k][0]>0]
  first=next((A[k][0] for k in post if im[k].shape!=im[k0].shape or (np.abs(im[k]-im[k0]).max(2)>8).sum()>=5),0)
  bad=[k for k in post if cnt[k]>=5];last=(A[bad[-1]+1][0] if bad else first)
  mx=max([s[k0]]+[s[k] for k in post]);b2=[k for k in post if s[k]>.05*mx];t95=(A[b2[-1]+1][0] if b2 and b2[-1]+1<len(A) else first)
  o.setdefault(n,[]).append((first,t95,last,r,len(post)))
m=lambda v:sorted(v)[len(v)//2]
print('%-22s %6s %6s %6s %-13s %5s %6s %6s %6s %6s %4s'%('op','first','t95','FINAL','range','js','script','layout','style','task','frm'))
for n,v in o.items():
  c=[x[2] for x in v];print('%-22s %6.0f %6.0f %6.0f [%.0f-%.0f]%s %5.1f %6.1f %6.1f %6.1f %6.1f %4d'%(n,m([x[0] for x in v]),m([x[1] for x in v]),m(c),min(c),max(c),' '*max(0,11-len('%.0f-%.0f'%(min(c),max(c)))),*[m([x[3][k] for x in v]) for k in('js','script','layout','style','task')],m([x[4] for x in v])))
