"""Fit Sun-derived rotations per block; measure Moon response diagnostically."""
import argparse
import csv
import hashlib
from pathlib import Path
import numpy as np

def read(path):
    with path.open(newline='',encoding='utf-8-sig') as f:
        return list(csv.DictReader(f))

def vector(ra,dec):
    return np.column_stack((np.cos(dec)*np.cos(ra),np.cos(dec)*np.sin(ra),np.sin(dec)))

def sep(a,b):
    return np.arctan2(np.linalg.norm(np.cross(a,b),axis=1),np.sum(a*b,axis=1))

def rms(x):
    return float(np.rad2deg(np.sqrt(np.mean(x*x))))

def rotate(v,w):
    theta=np.linalg.norm(w)
    if theta==0: return v.copy()
    axis=w/theta
    return v*np.cos(theta)+np.cross(axis,v)*np.sin(theta)+axis[None,:]*np.sum(v*axis,axis=1)[:,None]*(1-np.cos(theta))

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--sun',required=True,type=Path)
    p.add_argument('--moon',required=True,type=Path)
    p.add_argument('--output',type=Path,default=Path(__file__).with_name('frame_time_1600_1800.md'))
    a=p.parse_args()
    sun,moon=read(a.sun),read(a.moon)
    if not sun or len(sun)!=len(moon) or any(s['date']!=m['date'] for s,m in zip(sun,moon)):
        raise SystemExit('Sun and Moon timestamps must match')
    angle=lambda rows,key:np.deg2rad(np.array([float(row[key]) for row in rows]))
    sr,sd=angle(sun,'ty_ra_deg'),angle(sun,'ty_dec_deg')
    jr,jd=angle(sun,'jpl_ra_deg'),angle(sun,'jpl_dec_deg')
    mr,md=angle(moon,'ty_ra_deg'),angle(moon,'ty_dec_deg')
    kr,kd=angle(moon,'jpl_ra_deg'),angle(moon,'jpl_dec_deg')
    sv,sref=vector(sr,sd),vector(jr,jd)
    mv,mref=vector(mr,md),vector(kr,kd)
    east=np.column_stack((-np.sin(sd)*np.cos(sr),-np.sin(sd)*np.sin(sr),np.cos(sd)))
    north=np.column_stack((np.sin(sr),-np.cos(sr),np.zeros(len(sr))))
    dra=np.arctan2(np.sin(sr-jr),np.cos(sr-jr))*np.cos(sd)
    ddec=sd-jd
    dates=np.array([row['date'] for row in sun])
    output=['# Sun-derived rotation by historical interval','',
      f'{dates[0]} to {dates[-1]}; {len(dates):,} matching timestamps.',
      'Sun CSV SHA-256 `'+hashlib.sha256(a.sun.read_bytes()).hexdigest()+'`; Moon CSV SHA-256 `'+hashlib.sha256(a.moon.read_bytes()).hexdigest()+'`.','',
      'Each block fits one small 3-D rotation using the Sun and applies it to the Moon for the same dates. This is an in-sample diagnostic: a fitted rotation may absorb Sun-orbit errors as well as a shared frame mismatch, and cannot prove either cause. It does not change the model or exports.','',
      '| Interval | Sun separation RMS before → after ° | Moon separation RMS before → after ° | Rotation x/y/z arcmin |', '|---|---:|---:|---|']
    for year in range(1600,1800,25):
        start=f'{year}-06-21'; end=f'{year+25}-06-21'
        mask=np.array([(d[:10]>=start and d[:10]<end) for d in dates])
        if not mask.any():continue
        x=np.concatenate((east[mask],north[mask]))
        target=-np.concatenate((dra[mask],ddec[mask]))
        w=np.linalg.lstsq(x,target,rcond=None)[0]
        after_s=rotate(sv[mask],w);after_m=rotate(mv[mask],w)
        v=np.rad2deg(w)*60
        output.append(f'| {year}–{year+25} | {rms(sep(sv[mask],sref[mask])):.5f} → {rms(sep(after_s,sref[mask])):.5f} | {rms(sep(mv[mask],mref[mask])):.5f} → {rms(sep(after_m,mref[mask])):.5f} | {v[0]:+.3f}, {v[1]:+.3f}, {v[2]:+.3f} |')
    a.output.parent.mkdir(parents=True,exist_ok=True)
    a.output.write_text('\n'.join(output)+'\n',encoding='utf-8')
    print('\n'.join(output))

if __name__=='__main__':main()
