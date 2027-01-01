"""Fit incremental changes to existing phases using ten-second report data."""
import csv
import json
from datetime import datetime
from pathlib import Path
import sys
import numpy as np

root=Path(__file__).resolve().parents[1]
folder=Path(sys.argv[1])
def read(name):
    with (folder/name).open(encoding='utf-8-sig',newline='') as f:
        return list(csv.DictReader(f))
moon=read('moon_apparent_of_date_residuals.csv');sun=read('sun_apparent_of_date_residuals.csv')
if len(moon)!=34561 or len(sun)!=len(moon) or any(a['date']!=b['date'] for a,b in zip(moon,sun)):
    raise SystemExit('Expected matching ten-second rows Jan 1–5 inclusive.')
rad=lambda rows,k:np.deg2rad(np.array([float(r[k]) for r in rows]))
ra,dec=rad(moon,'ty_ra_deg'),rad(moon,'ty_dec_deg')
eps=np.deg2rad(23.4393)
lon=lambda a,d:np.arctan2(np.sin(a)*np.cos(eps)+np.tan(d)*np.sin(eps),np.cos(a))
dates=np.array([datetime.fromisoformat(r['date']) for r in moon])
years=np.array([(d-datetime(2000,6,21,12)).total_seconds()/86400/365.2425 for d in dates])
cfg=json.loads((root/'src/settings/celestial-model.json').read_text(encoding='utf8'))
orbit=next(b for b in cfg['bodies'] if b['id']=='moon')['motion']['orbit']
M=float(orbit['speed'])*years-np.deg2rad(float(orbit['startPos']))
p=2*(lon(ra,dec)-lon(rad(sun,'ty_ra_deg'),rad(sun,'ty_dec_deg')))-M
phases=[np.cos(p),np.sin(p),np.cos(2*M),np.sin(2*M)]
east=np.column_stack((-np.sin(dec)*np.cos(ra),-np.sin(dec)*np.sin(ra),np.cos(dec)))
north=np.column_stack((np.sin(ra),-np.cos(ra),np.zeros(len(ra))))
E=np.concatenate([east*x[:,None] for x in phases],axis=1)
N=np.concatenate([north*x[:,None] for x in phases],axis=1)
de=rad(moon,'dra_deg')*np.cos(dec);dn=rad(moon,'ddec_deg')
sample=np.array([d.minute%10==0 and d.second==0 for d in dates])
first=np.array([d<datetime(2027,1,4) for d in dates])
whole=np.ones(len(dates),dtype=bool)
for label,train in [('three-day fit',first),('four-day fit',whole)]:
    fit=sample&train
    A=np.vstack((E[fit],N[fit]));b=-np.r_[de[fit],dn[fit]]
    ridge=0.001 * fit.sum() / 576
    coef=np.linalg.solve(A.T@A+ridge*np.eye(12),A.T@b)
    en=de+E@coef;nn=dn+N@coef
    print(label,'increments deg',np.round(np.rad2deg(coef.reshape(4,3)),8).tolist())
    for name,mask in [('all four days',whole),('first three days',first),('fourth day',~first)]:
        rms=lambda v:np.rad2deg(np.sqrt(np.mean(v[mask]**2)))*3600
        print(name,'separation RMS',round(rms(np.hypot(de,dn)),3),'->',round(rms(np.hypot(en,nn)),3),'Dec RMS',round(rms(dn),3),'->',round(rms(nn),3))
print('Proxy only; model phase, later rotations, frame conventions and actual export may differ.')
