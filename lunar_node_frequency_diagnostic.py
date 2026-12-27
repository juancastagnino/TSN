"""Fit a slowly drifting nodal phase on early data and inspect later intervals."""
import csv
import sys
from datetime import datetime
import numpy as np

with open(sys.argv[1], newline='', encoding='utf-8-sig') as stream:
    rows=list(csv.DictReader(stream))
dates=np.array([r['date'] for r in rows])
epoch=datetime(2000,6,21,12)
years=np.array([(datetime.fromisoformat(r['date'])-epoch).total_seconds()/86400/365.2425 for r in rows])
ra=np.deg2rad(np.array([float(r['ty_ra_deg']) for r in rows]))
dec=np.deg2rad(np.array([float(r['ty_dec_deg']) for r in rows]))
east=np.deg2rad(np.array([float(r['dra_deg']) for r in rows]))*np.cos(dec)
north=np.deg2rad(np.array([float(r['ddec_deg']) for r in rows]))
ex=np.stack((-np.sin(dec)*np.cos(ra),-np.sin(dec)*np.sin(ra),np.cos(dec)),axis=1)
nx=np.stack((np.sin(ra),-np.cos(ra),np.zeros(len(ra))),axis=1)
node=-0.33780566*years-np.deg2rad(-296)
train=(dates<'1900-06-21') & (np.arange(len(rows)) % 7 == 0)

def design(x, phase):
    return np.concatenate((x*np.cos(phase)[:,None],x*np.sin(phase)[:,None]),axis=1)

best=None
for drift in np.linspace(-0.04,0.04,161):
    p=node[train]+drift*years[train]
    matrix=np.concatenate((design(ex[train],p),design(nx[train],p)))
    target=-np.concatenate((east[train],north[train]))
    coef=np.linalg.lstsq(matrix,target,rcond=None)[0]
    cost=np.mean((matrix@coef-target)**2)
    if best is None or cost<best[0]: best=(cost,drift)
_,drift=best
p=node+drift*years
xe,xn=design(ex,p),design(nx,p)
training=dates<'1900-06-21'
coef=np.linalg.lstsq(np.concatenate((xe[training],xn[training])),-np.concatenate((east[training],north[training])),rcond=None)[0]
print('Nodal drift rad/year',drift,'degrees/year',np.rad2deg(drift),'coeff degrees',np.rad2deg(coef))
for label,sel in [('1800-1900 fit',training),('1900-2000',(dates>='1900-06-21')&(dates<'2000-06-21')),('2000-2026',dates>='2000-06-21')]:
    for name,e,n in [('baseline',east[sel],north[sel]),('trial',east[sel]+xe[sel]@coef,north[sel]+xn[sel]@coef)]:
        print(label,name,'RA RMS',np.rad2deg(np.sqrt(np.mean((e/np.cos(dec[sel]))**2))),'Dec RMS',np.rad2deg(np.sqrt(np.mean(n*n))),'separation approx RMS',np.rad2deg(np.sqrt(np.mean(e*e+n*n))))
