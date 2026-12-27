"""Explore distance-preserving small rotations; fit early and report later periods."""
import csv
import sys
from datetime import datetime
import numpy as np

def read(path):
    with open(path, newline='', encoding='utf-8-sig') as stream:
        return list(csv.DictReader(stream))

moon, sun = read(sys.argv[1]), read(sys.argv[2])
if len(moon) != len(sun) or any(m['date'] != s['date'] for m,s in zip(moon,sun)):
    raise ValueError('Moon and Sun timestamps differ')
def angle(rows,key):
    return np.deg2rad(np.array([float(r[key]) for r in rows]))
ra,dec=angle(moon,'ty_ra_deg'),angle(moon,'ty_dec_deg')
sra,sdec=angle(sun,'ty_ra_deg'),angle(sun,'ty_dec_deg')
eps=np.deg2rad(23.4393)
def lon(a,d):
    return np.arctan2(np.sin(a)*np.cos(eps)+np.tan(d)*np.sin(eps),np.cos(a))
d=lon(ra,dec)-lon(sra,sdec)
epoch=datetime(2000,6,21,12)
days=np.array([(datetime.fromisoformat(r['date'])-epoch).total_seconds()/86400 for r in moon])
m=83.28521004*days/365.2425-np.deg2rad(317.83)
node=-0.33780566*days/365.2425-np.deg2rad(-296)
solar=lon(sra,sdec)-np.pi/2
apsis=lon(ra,dec)-np.pi/2-m
east=angle(moon,'dra_deg')*np.cos(dec)
north=angle(moon,'ddec_deg')
ex=np.stack((-np.sin(dec)*np.cos(ra),-np.sin(dec)*np.sin(ra),np.cos(dec)),axis=1)
nx=np.stack((np.sin(ra),-np.cos(ra),np.zeros(len(ra))),axis=1)
dates=np.array([r['date'] for r in moon])
train=dates<'1900-06-21'
periods=[('fit',train),('1900-2000',(dates>='1900-06-21')&(dates<'2000-06-21')),('2000-2026',dates>='2000-06-21')]
for label,phase in [('M+solar',m+solar),('M-solar',m-solar),('M+2solar',m+2*solar),('M-2solar',m-2*solar),('D+apsis',d+apsis),('D-apsis',d-apsis),('D+2apsis',d+2*apsis),('D-2apsis',d-2*apsis),('node',node),('2node',2*node),('3node',3*node),('solar-node',solar-node),('solar+node',solar+node),('2D-M',2*d-m),('2D-M+node',2*d-m+node),('2D-M-node',2*d-m-node),('2D-M+2node',2*d-m+2*node),('2D-M-2node',2*d-m-2*node),('2D',2*d),('2D+node',2*d+node),('2D-node',2*d-node),('2D+2node',2*d+2*node),('2D-2node',2*d-2*node),('M',m),('D',d),('2M',2*m),('2D-2M',2*(d-m)),('solar',solar),('2solar-node',2*solar-node),('2D+M',2*d+m)]:
    def design(x): return np.concatenate((x*np.cos(phase)[:,None],x*np.sin(phase)[:,None]),axis=1)
    xe,xn=design(ex),design(nx)
    coeff=np.linalg.lstsq(np.concatenate((xe[train],xn[train])),-np.concatenate((east[train],north[train])),rcond=None)[0]
    print('\n',label,'coeff degrees',np.round(np.rad2deg(coeff),8))
    for desc,sel in periods:
        e0,n0=east[sel],north[sel]
        e1,n1=e0+xe[sel]@coeff,n0+xn[sel]@coeff
        def rms(v): return np.rad2deg(np.sqrt(np.mean(v*v)))
        print(desc,'RA',round(rms(e0/np.cos(dec[sel])),5),'->',round(rms(e1/np.cos(dec[sel])),5),'Dec',round(rms(n0),5),'->',round(rms(n1),5),'sep',round(rms(np.hypot(e0,n0)),5),'->',round(rms(np.hypot(e1,n1)),5))
