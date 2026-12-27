"""Fit local Earth-centred rotation candidates to high-precision vectors.

This is a descriptive fit to a model, not a physical explanation or a test of
the reported topocentric observation. No Tychosium source is changed.
"""
import csv, hashlib, json, sys
from datetime import datetime
from pathlib import Path
import numpy as np

ROOT=Path(__file__).resolve().parents[1]
RESEARCH=Path(r'C:\Users\admin\OneDrive\Documentos\00-juan\tychos-research\TSN')
sys.path.insert(0,str(RESEARCH/'scripts'))
from compare_ephemerides import read_jpl

year = sys.argv[1] if len(sys.argv)>1 else '2016'
if year not in ('2016','2026'): raise ValueError('Use 2016 or 2026')
local=ROOT/f'lunar_phase_map/local_{year}'
model=local/'tychos_vectors_1min.csv'
reference=local/'jpl_1min.txt'
with model.open(encoding='utf-8-sig',newline='') as f: rows=list(csv.DictReader(f))
jpl={datetime.fromisoformat(k.isoformat()): value for k,value in read_jpl(reference,strict=True,target_id='301').items()}
dates=[datetime.fromisoformat(r['date']+' '+r['time']) for r in rows]
if len(rows)!=5761 or len(set(dates))!=len(dates) or set(dates)!=set(jpl): raise ValueError('Timestamp grids differ or contain duplicates')
u=np.array([[float(r['earth_to_moon_equatorial_'+a]) for a in 'xyz'] for r in rows]);u/=np.linalg.norm(u,axis=1)[:,None]
ra=np.deg2rad(np.array([jpl[t]['ra_app'] for t in dates])); dec=np.deg2rad(np.array([jpl[t]['dec_app'] for t in dates]))
v=np.column_stack((np.cos(dec)*np.cos(ra),np.cos(dec)*np.sin(ra),np.sin(dec)))
config=json.loads((ROOT/'src/settings/celestial-model.json').read_text(encoding='utf-8'))
moon=next(b for b in config['bodies'] if b['id']=='moon')['motion']['orbit']
times=np.array([float(r['model_time_years']) for r in rows])
phase=float(moon['speed'])*(times-times[2880])
index=np.arange(len(rows)); train=(index%10==0); between=~train
first3=train&(index<=4320); lastday=index>4320
mid=u[2880]; east_axis=np.array([-mid[1],mid[0],0.0]); east_axis/=np.linalg.norm(east_axis)
north_axis=np.cross(mid,east_axis); north_axis/=np.linalg.norm(north_axis)
axes=np.stack((east_axis,north_axis))

def apply(u,w):
    magnitude=np.linalg.norm(w,axis=1); axis=w/np.where(magnitude>0,magnitude,1)[:,None]
    c=np.cos(magnitude)[:,None];s=np.sin(magnitude)[:,None]
    return u*c+np.cross(axis,u)*s+axis*np.sum(axis*u,axis=1)[:,None]*(1-c)

def scores(a,b,mask):
    aa=a[mask];bb=b[mask]
    errors=np.arctan2(np.linalg.norm(np.cross(aa,bb),axis=1),np.sum(aa*bb,axis=1))*180/np.pi*3600
    return {'count':int(mask.sum()),'rms_arcsec':float(np.sqrt(np.mean(errors**2))),'mean_arcsec':float(np.mean(errors)),'p95_arcsec':float(np.percentile(errors,95)),'max_arcsec':float(np.max(errors))}

def fit(basis,mask):
    A=basis[mask];uu=u[mask];vv=v[mask]
    def calc(p): return apply(uu,(A@p.reshape((-1,2)))@axes)
    p=np.zeros(A.shape[1]*2)
    for iteration in range(15):
        cur=calc(p); residual=(vv-cur).ravel(); h=1e-6
        jac=np.column_stack([((calc(p+np.eye(len(p))[i]*h)-cur)/h).ravel() for i in range(len(p))])
        delta,_,rank,s=np.linalg.lstsq(jac,residual,rcond=None)
        cost=np.linalg.norm(residual)
        step=1.0
        while step>1e-6 and np.linalg.norm((vv-calc(p+step*delta)).ravel())>=cost: step*=0.5
        if step<=1e-6: break
        p+=step*delta
        if np.linalg.norm(step*delta)<1e-12: break
    return p.reshape((-1,2)),int(rank),float(s[0]/s[-1]),int(iteration+1)

def run(name,basis):
    full,rank,condition,it=fit(basis,train)
    result=apply(u,(basis@full)@axes)
    prior,_,_,_=fit(basis,first3)
    extrap=apply(u,(basis@prior)@axes)
    return {'name':name,'parameters':int(full.size),'rank':rank,'jacobian_condition':condition,'iterations':it,'coefficients_degrees':np.rad2deg(full).tolist(),
      'maximum_rotation_degrees':float(np.rad2deg(np.linalg.norm((basis@full)@axes,axis=1).max())),
      'train_10min':scores(result,v,train),'intermediate_1min':scores(result,v,between),'all_4days':scores(result,v,index>=0),
      'first_3day_fit':scores(extrap,v,first3),'fourth_day_extrapolation':scores(extrap,v,lastday)}

output={'start':dates[0].isoformat(' '),'end':dates[-1].isoformat(' '),'cadence_minutes':1,'n':len(rows),
 'model_sha256':hashlib.sha256(model.read_bytes()).hexdigest(),'jpl_sha256':hashlib.sha256(reference.read_bytes()).hexdigest(),
 'reference':'JPL Horizons apparent-of-date Moon, geocentric; model Earth-equatorial frame; frame equivalence is not established',
 'rotation_basis_axes_equatorial':axes.tolist(),
 'phase_origin':dates[2880].isoformat(' '),'baseline':scores(u,v,index>=0),
 'candidates':[
    run('constant_rotation',np.ones((len(rows),1))),
    run('constant_plus_lunar_phase',np.column_stack((np.ones(len(rows)),np.sin(phase),1-np.cos(phase)))),
    run('lunar_phase_plus_second_harmonic',np.column_stack((np.ones(len(rows)),np.sin(phase),1-np.cos(phase),(np.sin(2*phase)-2*np.sin(phase))/2,(1-np.cos(2*phase)-4*(1-np.cos(phase)))/4)))
 ]}
(local/'local_fit.json').write_text(json.dumps(output,indent=2)+'\n',encoding='utf-8')
print(json.dumps(output,indent=2))
