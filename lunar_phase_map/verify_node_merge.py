"""Compare simulator exports before/after nodal consolidation in 2026."""
import csv,sys
from datetime import datetime
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,r'C:\Users\admin\OneDrive\Documentos\00-juan\tychos-research\TSN\scripts')
from compare_ephemerides import read_jpl
p=ROOT/'lunar_phase_map/local_2026'
def read(name):
 with (p/name).open(encoding='utf-8-sig',newline='') as f:return list(csv.DictReader(f))
before=sys.argv[1] if len(sys.argv)>1 else 'tychos_vectors_1min.csv'
after=sys.argv[2] if len(sys.argv)>2 else 'tychos_vectors_1min_merged.csv'
a=read(before);b=read(after)
if len(a)!=len(b):
 selected={(r['date'],r['time']) for r in b}
 a=[r for r in a if (r['date'],r['time']) in selected]
dates=[datetime.fromisoformat(r['date']+' '+r['time']) for r in a]
jpl={datetime.fromisoformat(k.isoformat()):v for k,v in read_jpl(p/'jpl_1min.txt',strict=True,target_id='301').items()}
assert len(a)==len(b)>0 and len(set(dates))==len(dates)
assert all(x['date']==y['date'] and x['time']==y['time'] for x,y in zip(a,b)) and set(dates)<=set(jpl)
def vec(rows,prefix):return np.array([[float(r[prefix+'_'+k]) for k in 'xyz'] for r in rows])
ma,mb=vec(a,'earth_to_moon_equatorial'),vec(b,'earth_to_moon_equatorial')
sa,sb=vec(a,'earth_to_sun_equatorial'),vec(b,'earth_to_sun_equatorial')
ra=np.deg2rad([jpl[d]['ra_app'] for d in dates]);dec=np.deg2rad([jpl[d]['dec_app'] for d in dates])
j=np.column_stack((np.cos(dec)*np.cos(ra),np.cos(dec)*np.sin(ra),np.sin(dec)))
def angles(x,y):
 x=x/np.linalg.norm(x,axis=1)[:,None];y=y/np.linalg.norm(y,axis=1)[:,None]
 return np.arctan2(np.linalg.norm(np.cross(x,y),axis=1),np.sum(x*y,axis=1))*180/np.pi*3600
rms=lambda x:np.sqrt(np.mean(x*x))
d=angles(ma,mb);before=angles(ma,j);after=angles(mb,j)
print('Samples',len(a),'model before/after RMS/max arcsec',rms(d),d.max())
print('JPL angular separation RMS before/after arcsec',rms(before),rms(after))
print('max Moon distance change km',np.max(np.abs(np.linalg.norm(ma,axis=1)-np.linalg.norm(mb,axis=1)))*1495978.707)
print('max Sun vector difference km',np.max(np.linalg.norm(sa-sb,axis=1))*1495978.707)
