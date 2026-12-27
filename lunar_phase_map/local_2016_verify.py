"""Verify exported Tychosium trial vectors directly against the JPL series."""
import csv, json, sys
from datetime import datetime
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,r'C:\Users\admin\OneDrive\Documentos\00-juan\tychos-research\TSN\scripts')
from compare_ephemerides import read_jpl
year=sys.argv[1] if len(sys.argv)>1 else '2016'
if year not in ('2016','2026'): raise ValueError('Use 2016 or 2026')
folder=ROOT/f'lunar_phase_map/local_{year}'
def read(path):
    with path.open(encoding='utf-8-sig',newline='') as f:return list(csv.DictReader(f))
a=read(folder/'tychos_vectors_1min.csv');b=read(folder/'tychos_vectors_1min_trial.csv')
jpl={datetime.fromisoformat(k.isoformat()):v for k,v in read_jpl(folder/'jpl_1min.txt',strict=True,target_id='301').items()}
assert len(a)==len(b)==len(jpl)==5761
dates=[datetime.fromisoformat(r['date']+' '+r['time']) for r in b]
assert all(x['date']==y['date'] and x['time']==y['time'] for x,y in zip(a,b)) and set(dates)==set(jpl)
xyz=lambda rows,prefix:np.array([[float(r[prefix+'_'+axis]) for axis in 'xyz'] for r in rows])
ua=xyz(a,'earth_to_moon_equatorial');ub=xyz(b,'earth_to_moon_equatorial')
sa=xyz(a,'earth_to_sun_equatorial');sb=xyz(b,'earth_to_sun_equatorial')
ra=np.deg2rad([jpl[t]['ra_app'] for t in dates]);dec=np.deg2rad([jpl[t]['dec_app'] for t in dates])
v=np.column_stack((np.cos(dec)*np.cos(ra),np.cos(dec)*np.sin(ra),np.sin(dec)))
unit=lambda x:x/np.linalg.norm(x,axis=1)[:,None]
u=unit(ub); err=np.rad2deg(np.arctan2(np.linalg.norm(np.cross(u,v),axis=1),np.sum(u*v,axis=1)))*3600
fit=json.loads((folder/'local_fit.json').read_text())['candidates'][-1]['all_4days']
print('N',len(err),'rms arcsec',np.sqrt(np.mean(err**2)),'max arcsec',np.max(err),'p95',np.percentile(err,95))
print('Difference vs offline RMS arcsec',np.sqrt(np.mean(err**2))-fit['rms_arcsec'])
print('Max absolute geocentric Moon distance difference km',np.max(np.abs(np.linalg.norm(ua,axis=1)-np.linalg.norm(ub,axis=1)))*1495978.707)
print('Max absolute Sun position-vector difference km',np.max(np.linalg.norm(sa-sb,axis=1))*1495978.707)
if abs(np.sqrt(np.mean(err**2))-fit['rms_arcsec'])>0.02: raise SystemExit('Actual and offline fits diverged')
