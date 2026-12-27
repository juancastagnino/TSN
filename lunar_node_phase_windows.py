"""Inspect node-related declination phase over non-overlapping decades."""
import csv, sys
from datetime import datetime
import numpy as np

with open(sys.argv[1], newline='', encoding='utf-8-sig') as f:
    rows=list(csv.DictReader(f))
epoch=datetime(2000,6,21,12)
dates=np.array([datetime.fromisoformat(r['date']) for r in rows])
days=np.array([(date-epoch).total_seconds()/86400 for date in dates])
ra=np.deg2rad(np.array([float(r['ty_ra_deg']) for r in rows]))
dec=np.deg2rad(np.array([float(r['ty_dec_deg']) for r in rows]))
eps=np.deg2rad(23.4393)
lon=np.arctan2(np.sin(ra)*np.cos(eps)+np.tan(dec)*np.sin(eps),np.cos(ra))
node=-0.33780566*days/365.2425-np.deg2rad(-296)
y=np.array([float(r['ddec_deg']) for r in rows])
for a in range(1810,2020,10):
    mask=np.array([a<=date.year<a+10 for date in dates])
    if mask.sum()<1000: continue
    print(a,end=' ')
    for sign in [-1,1]:
        phase=lon[mask]+sign*node[mask]
        basis=np.column_stack((np.sin(phase),np.cos(phase),np.ones(mask.sum())))
        coef=np.linalg.lstsq(basis,y[mask],rcond=None)[0]
        print('minus' if sign==-1 else 'plus', 'amp',round(np.hypot(*coef[:2]),4),'phase',round(np.degrees(np.arctan2(coef[1],coef[0])),1),end='; ')
    print()
