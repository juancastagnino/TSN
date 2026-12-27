"""Test a few bounded PVP-dependent rotations, without changing the model.

The fitted phase vectors describe direction residuals only, not a physical
mechanism. 1600–1800 is not included unless a matched current export is supplied.
"""
import csv, json, sys
from datetime import datetime
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from lunar_residual_phase_map import metrics, rotate_directions
directory=Path(sys.argv[1])
with (directory/'moon_apparent_of_date_residuals.csv').open(encoding='utf-8-sig',newline='') as f: rows=list(csv.DictReader(f))
dates=np.array([r['date'] for r in rows]); epoch=datetime(2000,6,21,12)
years=np.array([(datetime.fromisoformat(d)-epoch).total_seconds()/86400/365.2425 for d in dates])
settings=json.loads((ROOT/'src/settings/celestial-model.json').read_text(encoding='utf-8'))
moon=next(b for b in settings['bodies'] if b['id']=='moon')['motion']
earth=next(b for b in settings['bodies'] if b['id']=='earth')['motion']['orbit']
node=float(moon['node']['speed'])*years-np.deg2rad(float(moon['node']['startPos']))
pvp=float(earth['speed'])*years
ra,dec,rra,rdec=[np.deg2rad(np.array([float(r[k]) for r in rows])) for k in ('ty_ra_deg','ty_dec_deg','jpl_ra_deg','jpl_dec_deg')]
dra=(ra-rra+np.pi)%(2*np.pi)-np.pi
east=dra*np.cos(dec); north=dec-rdec
ex=np.column_stack((-np.sin(dec)*np.cos(ra),-np.sin(dec)*np.sin(ra),np.cos(dec)))
nx=np.column_stack((np.sin(ra),-np.cos(ra),np.zeros(len(ra))))
train=dates<'1970-06-21'; select=(dates>='1970-06-21')&(dates<'2026-06-21')
checks=[('1882–1970 fit',train),('1970–2026 selection',select),('2026–2112 previously inspected',dates>='2026-06-21'),('1882–2112 total',np.ones(len(dates),dtype=bool))]
proposals=[('pvp_sin_times_node',np.column_stack((np.sin(pvp)*np.cos(node),np.sin(pvp)*np.sin(node)))),('pvp_sin_fixed_axis',np.sin(pvp)[:,None])]
results=[]
for name,comp in proposals:
    x=np.concatenate([ex*comp[:,i,None] for i in range(comp.shape[1])],axis=1)
    y=np.concatenate([nx*comp[:,i,None] for i in range(comp.shape[1])],axis=1)
    A=np.concatenate((x[train],y[train])); target=-np.concatenate((east[train],north[train]))
    coef,_,rank,s=np.linalg.lstsq(A,target,rcond=None)
    omega=sum(comp[:,i,None]*coef[3*i:3*i+3] for i in range(comp.shape[1]))
    ra2,dec2=rotate_directions(ra,dec,omega)
    a=metrics(ra,dec,rra,rdec,select); b=metrics(ra2,dec2,rra,rdec,select)
    results.append((name,comp,coef,rank,s,omega,ra2,dec2,a,b))
for name,comp,coef,rank,s,omega,ra2,dec2,a,b in results:
    print('\n',name,'fit degrees',np.rad2deg(coef).round(8).tolist(),'rank',rank,'condition',round(float(s[0]/s[-1]),2))
    for label,mask in checks[:2]:
        before=metrics(ra,dec,rra,rdec,mask);after=metrics(ra2,dec2,rra,rdec,mask)
        print(label,'n',int(mask.sum()),'RA/Dec/sep',*(f'{v:.6f}' for v in before[:3]),'->',*(f'{v:.6f}' for v in after[:3]))
eligible=[r for r in results if r[-1][2] < r[-2][2] and metrics(r[6],r[7],rra,rdec,train)[2] < metrics(ra,dec,rra,rdec,train)[2]]
if not eligible:
    print('\nNo candidate improves both fitting and selection intervals.');sys.exit()
chosen=min(eligible,key=lambda r:r[-1][2]); print('\nSelected on pre-2026 intervals:',chosen[0])
print('maximum applied rotation in 1882–2112, degrees:',float(np.rad2deg(np.linalg.norm(chosen[5],axis=1).max())))
for label,mask in checks[2:]:
    before=metrics(ra,dec,rra,rdec,mask);after=metrics(chosen[6],chosen[7],rra,rdec,mask)
    print(label,'n',int(mask.sum()),'RA/Dec/sep',*(f'{v:.6f}' for v in before[:3]),'->',*(f'{v:.6f}' for v in after[:3]))
for candidate in results:
    if candidate[0] == chosen[0]: continue
    print('Additional exploratory future check:', candidate[0])
    for label,mask in checks[2:]:
        before=metrics(ra,dec,rra,rdec,mask);after=metrics(candidate[6],candidate[7],rra,rdec,mask)
        print(label,'RA/Dec/sep',*(f'{v:.6f}' for v in before[:3]),'->',*(f'{v:.6f}' for v in after[:3]))
print('Approximate residual fit; geocentric norm conserved; future was inspected in previous investigations, not an untouched holdout.')
