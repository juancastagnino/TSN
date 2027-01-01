"""Four-day proxy fit of existing lunar orientation coefficients."""
import csv
import json
from datetime import datetime
from pathlib import Path
import numpy as np

root=Path(__file__).resolve().parents[1]
folder=root/'lunar_phase_map/local_2027/january_trial'
def read(name):
    with (folder/name).open(encoding='utf-8-sig',newline='') as f:
        return [r for r in csv.DictReader(f) if '2027-01-01' <= r['date'] < '2027-01-07']
moon=read('moon_apparent_of_date_residuals.csv'); sun=read('sun_apparent_of_date_residuals.csv')
if len(moon)!=6*1440 or len(sun)!=len(moon) or any(a['date']!=b['date'] for a,b in zip(moon,sun)):
    raise SystemExit('Expected matching minute rows for January 1–6.')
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
de=rad(moon,'dra_app_deg')*np.cos(dec); dn=rad(moon,'ddec_app_deg')
fit=np.array([d.day<=4 and d.minute%10==0 for d in dates])
A=np.vstack([E[fit],N[fit]]); b=-np.r_[de[fit],dn[fit]]
for ridge in [1e-3,1e-5,1e-7,1e-9]:
    coeff=np.linalg.solve(A.T@A+ridge*np.eye(A.shape[1]),A.T@b)
    en=de+E@coeff; nn=dn+N@coeff
    print('ridge',ridge,'largest coefficient deg',np.rad2deg(np.max(np.abs(coeff))))
    for name,mask in [('fit Jan 1–4',np.array([d.day<=4 for d in dates])),('extrapolation Jan 5–6',np.array([d.day>=5 for d in dates]))]:
        rms=lambda v:np.rad2deg(np.sqrt(np.mean(v[mask]**2)))*3600
        print(name, 'sep arcsec',round(rms(np.hypot(de,dn)),2),'->',round(rms(np.hypot(en,nn)),2))
    print('increments deg',np.round(np.rad2deg(coeff.reshape(4,3)),8).tolist())
print('Approximate reconstructed phases, quantized text input, no direct simulator validation.')
