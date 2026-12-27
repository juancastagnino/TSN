"""Test a mean-obliquity coordinate rotation without changing the model.

This is a partial reference-frame diagnostic, not a complete transformation to
true-of-date apparent coordinates and not a modification of TYCHOS dynamics.
"""
import argparse
import csv
from datetime import datetime
import hashlib
from pathlib import Path
import numpy as np

def read(path):
    with path.open(newline='',encoding='utf-8-sig') as f:return list(csv.DictReader(f))

def eps2006(t):
    # IAU 2006 mean obliquity, arcseconds. t is Julian centuries from J2000.
    return 84381.406-46.836769*t-0.0001831*t**2+0.0020034*t**3-0.000000576*t**4-0.0000000434*t**5

def directions(ra,dec):
    return np.column_stack((np.cos(dec)*np.cos(ra),np.cos(dec)*np.sin(ra),np.sin(dec)))

def metrics(ra,dec,jra,jdec,mask):
    dra=np.arctan2(np.sin(ra[mask]-jra[mask]),np.cos(ra[mask]-jra[mask]))
    ddec=dec[mask]-jdec[mask]
    h=np.sin(ddec/2)**2+np.cos(dec[mask])*np.cos(jdec[mask])*np.sin(dra/2)**2
    sep=2*np.arcsin(np.sqrt(np.clip(h,0,1)))
    return np.rad2deg([np.mean(dra),np.sqrt(np.mean(dra**2)),np.mean(ddec),np.sqrt(np.mean(ddec**2)),np.sqrt(np.mean(sep**2))])

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--sun',required=True,type=Path)
    p.add_argument('--moon',required=True,type=Path)
    p.add_argument('--output',type=Path,default=Path(__file__).with_name('obliquity_1600_1800.md'))
    a=p.parse_args()
    sun,moon=read(a.sun),read(a.moon)
    if not sun or len(sun)!=len(moon) or any(s['date']!=m['date'] for s,m in zip(sun,moon)):
        raise SystemExit('Sun and Moon timestamps must match')
    dates=np.array([r['date'] for r in sun])
    epoch=datetime(2000,1,1,12)
    t=np.array([(datetime.fromisoformat(s)-epoch).total_seconds()/86400/36525 for s in dates])
    delta=np.deg2rad((eps2006(t)-eps2006(0))/3600)
    angle=lambda rs,k:np.deg2rad(np.array([float(r[k]) for r in rs]))
    lines=['# Mean-obliquity coordinate diagnostic','',
      f'{dates[0]} to {dates[-1]}; {len(dates):,} matching timestamps.',
      f'Sun CSV SHA-256 `{hashlib.sha256(a.sun.read_bytes()).hexdigest()}`; Moon CSV SHA-256 `{hashlib.sha256(a.moon.read_bytes()).hexdigest()}`.','',
      'Diagnostic only: rotate each exported direction about the equatorial RA=0 axis by the IAU 2006 mean-obliquity difference from J2000. Both bodies receive the same rotation. This assumes compatible axes and neglects nutation, precession in longitude, apparent-light corrections, and the model’s moving frame; it is not a full ICRF/true-of-date transform or a physical change. UTC is used as a negligible approximation to TT for this slow polynomial.','',
      '| Body | Interval | RA RMS before → after ° | Dec RMS before → after ° | Separation RMS before → after ° |', '|---|---|---:|---:|---:|']
    for label,rows in [('Sun',sun),('Moon',moon)]:
        ra,dec=angle(rows,'ty_ra_deg'),angle(rows,'ty_dec_deg')
        jra,jdec=angle(rows,'jpl_ra_deg'),angle(rows,'jpl_dec_deg')
        v=directions(ra,dec)
        # Active +delta rotation about equatorial x: positive solar Dec at RA 6h.
        x=v[:,0];y=v[:,1]*np.cos(delta)-v[:,2]*np.sin(delta);z=v[:,1]*np.sin(delta)+v[:,2]*np.cos(delta)
        newra=np.arctan2(y,x);newdec=np.arctan2(z,np.hypot(x,y))
        for interval,start,end in [('1600–1650','1600-06-21','1650-06-21'),('1650–1700','1650-06-21','1700-06-21'),('1700–1750','1700-06-21','1750-06-21'),('1750–1800','1750-06-21','1800-06-21'),('1600–1800','1600-06-21','1800-06-22')]:
            mask=np.array([(d[:10]>=start and d[:10]<end) for d in dates])
            if not mask.any():continue
            old=metrics(ra,dec,jra,jdec,mask);new=metrics(newra,newdec,jra,jdec,mask)
            lines.append(f'| {label} | {interval} | {old[1]:.6f} → {new[1]:.6f} | {old[3]:.6f} → {new[3]:.6f} | {old[4]:.6f} → {new[4]:.6f} |')
    lines+=['',f'Mean obliquity difference at first sample: {np.rad2deg(delta[0])*60:.4f} arcmin; last sample: {np.rad2deg(delta[-1])*60:.4f} arcmin.','',
      'This is an in-sample coordinate sensitivity experiment, not an independent validation and not proof that a correction belongs in the exporter.']
    a.output.parent.mkdir(parents=True,exist_ok=True)
    a.output.write_text('\n'.join(lines)+'\n',encoding='utf-8')
    print('\n'.join(lines))

if __name__=='__main__':main()
