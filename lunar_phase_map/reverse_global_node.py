"""Approximately recover pre-global-node coordinates from rounded export RA/Dec.

The global-node trial must have been the final rotation. This diagnostic relies
on a known model version, equatorial convention, and fixed stored coefficients.
Use a fresh simulator A/B export to confirm any close result.
"""
import argparse
import csv
from datetime import datetime
import hashlib
from pathlib import Path
import numpy as np

ROOT=Path(__file__).resolve().parents[1]
COS=np.deg2rad(np.array([0.05172545,0.01113669,0.00353134]))
SIN=np.deg2rad(np.array([-0.01015903,0.04819089,0.02160694]))

def rotate(ra,dec,omega):
    v=np.column_stack((np.cos(dec)*np.cos(ra),np.cos(dec)*np.sin(ra),np.sin(dec)))
    theta=np.linalg.norm(omega,axis=1)
    axis=omega/np.where(theta>0,theta,1)[:,None]
    out=v*np.cos(theta)[:,None]+np.cross(axis,v)*np.sin(theta)[:,None]+axis*np.sum(axis*v,axis=1)[:,None]*(1-np.cos(theta))[:,None]
    return np.arctan2(out[:,1],out[:,0]),np.arctan2(out[:,2],np.hypot(out[:,0],out[:,1]))

def metrics(ra,dec,jra,jdec,mask):
    dra=np.arctan2(np.sin(ra[mask]-jra[mask]),np.cos(ra[mask]-jra[mask]))
    dd=dec[mask]-jdec[mask]
    h=np.sin(dd/2)**2+np.cos(dec[mask])*np.cos(jdec[mask])*np.sin(dra/2)**2
    sep=2*np.arcsin(np.sqrt(np.clip(h,0,1)))
    return np.rad2deg([np.sqrt(np.mean(dra*dra)),np.sqrt(np.mean(dd*dd)),np.sqrt(np.mean(sep*sep))])

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('residuals',type=Path)
    parser.add_argument('--output',type=Path,default=ROOT/'lunar_phase_map'/'node_global_1600_reconstruction.md')
    a=parser.parse_args()
    with a.residuals.open(newline='',encoding='utf-8-sig') as f: rows=list(csv.DictReader(f))
    dates=np.array([r['date'] for r in rows])
    if not len(dates) or dates[0]>'1600-06-22' or dates[-1]<'1800-06-20':
        raise SystemExit('Expected the global-node trial export for 1600–1800')
    epoch=datetime(2000,6,21,12)
    years=np.array([(datetime.fromisoformat(s)-epoch).total_seconds()/86400/365.2425 for s in dates])
    node=-0.33780566*years-np.deg2rad(-296)
    radians=lambda key:np.deg2rad(np.array([float(r[key]) for r in rows]))
    ra,dec=radians('ty_ra_deg'),radians('ty_dec_deg')
    jra,jdec=radians('jpl_ra_deg'),radians('jpl_dec_deg')
    w=np.cos(node)[:,None]*COS+np.sin(node)[:,None]*SIN
    old_ra,old_dec=rotate(ra,dec,-w)
    fmt=lambda values:'/'.join(f'{v:.6f}' for v in values)
    lines=['# Approximate pre-global-node reconstruction: 1600–1800','',
        f'Source SHA-256 `{hashlib.sha256(a.residuals.read_bytes()).hexdigest()}`; {dates[0]} to {dates[-1]}; {len(rows):,} samples.','',
        'Applies the inverse of the last known global-node rotation to rounded exported RA/Dec. Assumes the saved configuration and reference convention match the code; this is not a fresh simulator baseline and rounding limits precision. Compare against a direct A/B export when possible.','',
        '| Interval | Reconstructed 13-trial RA/Dec/separation RMS ° | Exported global-node RA/Dec/separation RMS ° |','|---|---:|---:|']
    for label,start,end in [('1600–1650','1600-06-21','1650-06-21'),('1650–1700','1650-06-21','1700-06-21'),('1700–1750','1700-06-21','1750-06-21'),('1750–1800','1750-06-21','1800-06-21'),('1600–1800','1600-06-21','1800-06-22')]:
        mask=np.array([(d[:10]>=start and d[:10]<end) for d in dates])
        lines.append(f'| {label} | {fmt(metrics(old_ra,old_dec,jra,jdec,mask))} | {fmt(metrics(ra,dec,jra,jdec,mask))} |')
    a.output.parent.mkdir(parents=True,exist_ok=True)
    a.output.write_text('\n'.join(lines)+'\n',encoding='utf-8')
    print('\n'.join(lines))

if __name__=='__main__':main()
