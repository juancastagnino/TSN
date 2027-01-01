"""Fit changes to existing lunar phase rotations, using minute angular residuals.

This is a small-angle proxy, not a simulator export; source angles use apparent
coordinates and a fixed obliquity, not the model's exact geometric phases.
"""
import csv
import json
import sys
from datetime import datetime
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
reports = Path(sys.argv[1])
def read(name):
    with (reports / name).open(encoding='utf-8-sig', newline='') as f:
        return [r for r in csv.DictReader(f) if '2027-01-01' <= r['date'][:10] <= '2027-01-31']

moon = read('moon_apparent_of_date_residuals.csv')
sun = read('sun_apparent_of_date_residuals.csv')
if len(moon) != 31*24*60 or len(sun) != len(moon) or any(a['date'] != b['date'] for a,b in zip(moon,sun)):
    raise SystemExit('Expected matching minute Moon and Sun residuals for all of January 2027.')
rad = lambda rows, k: np.deg2rad(np.array([float(r[k]) for r in rows]))
ra, dec = rad(moon,'ty_ra_deg'), rad(moon,'ty_dec_deg')
sra, sdec = rad(sun,'ty_ra_deg'), rad(sun,'ty_dec_deg')
eps = np.deg2rad(23.4393)
lon = lambda a,d: np.arctan2(np.sin(a)*np.cos(eps)+np.tan(d)*np.sin(eps),np.cos(a))
dates = [datetime.fromisoformat(r['date']) for r in moon]
epoch = datetime(2000,6,21,12)
years = np.array([(t-epoch).total_seconds()/86400/365.2425 for t in dates])
cfg = json.loads((ROOT/'src/settings/celestial-model.json').read_text(encoding='utf-8'))
orbit = next(b for b in cfg['bodies'] if b['id']=='moon')['motion']['orbit']
M = float(orbit['speed'])*years-np.deg2rad(float(orbit['startPos']))
p = 2*(lon(ra,dec)-lon(sra,sdec))-M
phases = [np.cos(p),np.sin(p),np.cos(2*M),np.sin(2*M)]
east = np.column_stack((-np.sin(dec)*np.cos(ra),-np.sin(dec)*np.sin(ra),np.cos(dec)))
north = np.column_stack((np.sin(ra),-np.cos(ra),np.zeros(len(ra))))
design_e = np.concatenate([east*x[:,None] for x in phases],axis=1)
design_n = np.concatenate([north*x[:,None] for x in phases],axis=1)
err_e = rad(moon,'dra_app_deg')*np.cos(dec)
err_n = rad(moon,'ddec_app_deg')
train = np.array([d.day <= 23 for d in dates]); test = ~train
fit = train & np.array([d.minute == 0 for d in dates])
A=np.vstack((design_e[fit],design_n[fit])); b=-np.r_[err_e[fit],err_n[fit]]
# Ridge limits extreme changes caused by correlated phases over one month.
ridge=0.1 * fit.sum() / 23
coeff=np.linalg.solve(A.T@A+ridge*np.eye(A.shape[1]), A.T@b)
print('Coefficient adjustments, degrees, [2D-M cos, 2D-M sin, 2M cos, 2M sin]:')
print(np.rad2deg(coeff.reshape(4,3)))
for name,mask in [('fit Jan 1–23',train),('reserved Jan 24–31',test),('full January',np.ones(len(moon),dtype=bool))]:
    rms=lambda x: np.rad2deg(np.sqrt(np.mean(x[mask]**2)))*3600
    e2=err_e+design_e@coeff; n2=err_n+design_n@coeff
    print(name,'sep RMS arcsec',rms(np.hypot(err_e,err_n)),'->',rms(np.hypot(e2,n2)),'Dec RMS arcsec',rms(err_n),'->',rms(n2))
print('Proxy only: rounded minute-level model export; phase/frame approximations and prior data reuse apply.')
