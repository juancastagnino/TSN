"""Invert the final nodal rotation and test fits across historical splits.

Uses rounded exported RA/Dec; the reconstructed prior state is approximate.
The simulator applies the recent nodal rotation last, making the inverse useful
for a diagnostic, but not a substitute for a fresh baseline export.
"""
import argparse
import csv
import hashlib
import json
from datetime import datetime
from pathlib import Path

import numpy as np

ROOT=Path(__file__).resolve().parent
COS=np.deg2rad(np.array([0.039935254,-0.058343620,-0.029098066]))
SIN=np.deg2rad(np.array([0.102432314,0.041180018,0.020892587]))

def rotate(ra,dec,omega):
    v=np.column_stack((np.cos(dec)*np.cos(ra),np.cos(dec)*np.sin(ra),np.sin(dec)))
    theta=np.linalg.norm(omega,axis=1)
    axis=omega/np.where(theta>0,theta,1)[:,None]
    out=v*np.cos(theta)[:,None]+np.cross(axis,v)*np.sin(theta)[:,None]+axis*np.sum(axis*v,axis=1)[:,None]*(1-np.cos(theta))[:,None]
    return np.arctan2(out[:,1],out[:,0]),np.arctan2(out[:,2],np.hypot(out[:,0],out[:,1]))

def metric(ra,dec,jra,jdec,mask):
    dra=np.arctan2(np.sin(ra[mask]-jra[mask]),np.cos(ra[mask]-jra[mask]))
    dd=dec[mask]-jdec[mask]
    h=np.sin(dd/2)**2+np.cos(dec[mask])*np.cos(jdec[mask])*np.sin(dra/2)**2
    sep=2*np.arcsin(np.sqrt(np.clip(h,0,1)))
    return np.rad2deg([np.sqrt(np.mean(dra*dra)),np.sqrt(np.mean(dd*dd)),np.sqrt(np.mean(sep*sep))])

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('moon',type=Path)
    p.add_argument('--output',type=Path,default=ROOT/'lunar_phase_map'/'historical_transfer.md')
    a=p.parse_args()
    with a.moon.open(newline='',encoding='utf-8-sig') as f: rows=list(csv.DictReader(f))
    dates=np.array([r['date'] for r in rows])
    if len(rows)<1000 or dates[0]>'1800-06-22' or dates[-1]<'2026-06-20':
        raise SystemExit('Expected 1800–2026 14th-trial residuals')
    epoch=datetime(2000,6,21,12)
    years=np.array([(datetime.fromisoformat(s)-epoch).total_seconds()/86400/365.2425 for s in dates])
    settings=json.loads((ROOT/'src/settings/celestial-model.json').read_text(encoding='utf-8'))
    moon=next(b for b in settings['bodies'] if b['id']=='moon')['motion']
    node=float(moon['node']['speed'])*years-np.deg2rad(float(moon['node']['startPos']))
    array=lambda k:np.deg2rad(np.array([float(r[k]) for r in rows]))
    obs_ra,obs_dec=array('ty_ra_deg'),array('ty_dec_deg')
    jra,jdec=array('jpl_ra_deg'),array('jpl_dec_deg')
    omega=np.cos(node)[:,None]*COS+np.sin(node)[:,None]*SIN
    ra,dec=rotate(obs_ra,obs_dec,-omega)
    ex=np.column_stack((-np.sin(dec)*np.cos(ra),-np.sin(dec)*np.sin(ra),np.cos(dec)))
    nx=np.column_stack((np.sin(ra),-np.cos(ra),np.zeros(len(dec))))
    design=lambda x:np.concatenate((x*np.cos(node)[:,None],x*np.sin(node)[:,None]),axis=1)
    x,y=design(ex),design(nx)
    dra=np.arctan2(np.sin(ra-jra),np.cos(ra-jra))
    east=dra*np.cos(dec)
    north=dec-jdec
    periods=[('1800–1900',dates<'1900-06-21'),('1900–2000',(dates>='1900-06-21')&(dates<'2000-06-21')),('2000–2026',dates>='2000-06-21'),('1800–2026',np.ones(len(rows),dtype=bool))]
    lines=['# Nodal orientation: historical transfer diagnostic','',
      f'Input SHA-256 `{hashlib.sha256(a.moon.read_bytes()).hexdigest()}`; {dates[0]} to {dates[-1]}, {len(rows):,} samples.',
      'Reconstructed thirteen-trial directions are obtained by inverting the known final nodal rotation on rounded export coordinates. Compare against the saved thirteen-trial report; rounding means this is not an exact reconstruction. No distance is fitted.',
      'The periods have already been used during model refinement and do not constitute independent final validation.','',
      '| Period | Saved prior RA/Dec/separation RMS ° | Reconstructed prior RA/Dec/separation RMS ° | Fourteen-trial RA/Dec/separation RMS ° |', '|---|---:|---:|---:|']
    saved={'1800–1900':(0.063745,0.079614,0.100475),'1900–2000':(0.047078,0.056814,0.072652),'2000–2026':(0.046708,0.084451,0.095621),'1800–2026':(0.055042,0.071087,0.088625)}
    fmt=lambda v:'/'.join(f'{z:.6f}' for z in v)
    for label,mask in periods:
        lines.append(f'| {label} | {fmt(saved[label])} | {fmt(metric(ra,dec,jra,jdec,mask))} | {fmt(metric(obs_ra,obs_dec,jra,jdec,mask))} |')
    lines += ['','Small-rotation least-squares candidates use the same simple node phase and three equatorial axes. Metrics below use finite Rodrigues rotations; candidate amplitudes are fit to the specified interval only.','',
       '| Fit interval | Evaluation period | RA/Dec/separation RMS before ° | RA/Dec/separation RMS after ° |','|---|---|---:|---:|']
    coefficient_lines=[]
    for name,fit in [('1800–1900',periods[0][1]),('1800–2000',dates<'2000-06-21'),('2000–2013',(dates>='2000-06-21')&(dates<'2013-06-21')),('1800–2026',periods[3][1])]:
        coeff=np.linalg.lstsq(np.concatenate((x[fit],y[fit])),-np.concatenate((east[fit],north[fit])),rcond=None)[0]
        trial_omega=np.cos(node)[:,None]*coeff[:3]+np.sin(node)[:,None]*coeff[3:]
        tra,tdec=rotate(ra,dec,trial_omega)
        for label,mask in periods:
            lines.append(f'| {name} | {label} | {fmt(metric(ra,dec,jra,jdec,mask))} | {fmt(metric(tra,tdec,jra,jdec,mask))} |')
        coefficient_lines.append(f"- {name}, degrees: `{np.rad2deg(coeff).round(8).tolist()}`.")
    lines += ['', 'Fitted rotation coefficients:', ''] + coefficient_lines
    a.output.parent.mkdir(parents=True,exist_ok=True)
    a.output.write_text('\n'.join(lines)+'\n',encoding='utf-8')
    print('\n'.join(lines))

if __name__=='__main__':main()
