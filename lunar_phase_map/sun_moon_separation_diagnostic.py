"""Compare geocentric Sun–Moon angles; invariant under common rigid rotation."""
import argparse
import csv
import hashlib
from pathlib import Path
import numpy as np

def read(path):
    with path.open(newline='',encoding='utf-8-sig') as f:return list(csv.DictReader(f))

def vectors(rows,prefix):
    ra=np.deg2rad(np.array([float(r[prefix+'ra_deg']) for r in rows]))
    dec=np.deg2rad(np.array([float(r[prefix+'dec_deg']) for r in rows]))
    return np.column_stack((np.cos(dec)*np.cos(ra),np.cos(dec)*np.sin(ra),np.sin(dec)))

def separation(a,b):
    return np.rad2deg(np.arctan2(np.linalg.norm(np.cross(a,b),axis=1),np.sum(a*b,axis=1)))

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--sun',required=True,type=Path)
    p.add_argument('--moon',required=True,type=Path)
    p.add_argument('--output',type=Path,default=Path(__file__).with_name('sun_moon_separation_1600_1800.md'))
    a=p.parse_args()
    sun,moon=read(a.sun),read(a.moon)
    if not sun or len(sun)!=len(moon) or any(s['date']!=m['date'] for s,m in zip(sun,moon)):
        raise SystemExit('Sun and Moon timestamps must match')
    dates=np.array([r['date'] for r in sun])
    model=separation(vectors(sun,'ty_'),vectors(moon,'ty_'))
    reference=separation(vectors(sun,'jpl_'),vectors(moon,'jpl_'))
    delta=model-reference
    lines=['# Geocentric Sun–Moon angular-separation diagnostic','',
       f'{dates[0]} to {dates[-1]}; {len(dates):,} matching samples.',
       f'Sun CSV SHA-256 `{hashlib.sha256(a.sun.read_bytes()).hexdigest()}`; Moon CSV SHA-256 `{hashlib.sha256(a.moon.read_bytes()).hexdigest()}`.','',
       'This scalar angle is unchanged by applying the same rigid 3-D rotation to both directions. Differences do not identify which body, ephemeris convention, apparent correction, or model element is responsible. A small scalar difference does not imply that each direction agrees.','',
       '| Interval | Mean model − JPL ° | RMS difference ° | 95th percentile absolute difference ° |','|---|---:|---:|---:|']
    for interval,start,end in [('1600–1650','1600-06-21','1650-06-21'),('1650–1700','1650-06-21','1700-06-21'),('1700–1750','1700-06-21','1750-06-21'),('1750–1800','1750-06-21','1800-06-21'),('1600–1800','1600-06-21','1800-06-22')]:
        mask=np.array([(d[:10]>=start and d[:10]<end) for d in dates])
        if not mask.any():continue
        v=delta[mask]
        lines.append(f'| {interval} | {np.mean(v):+.6f} | {np.sqrt(np.mean(v*v)):.6f} | {np.percentile(np.abs(v),95):.6f} |')
    a.output.parent.mkdir(parents=True,exist_ok=True)
    a.output.write_text('\n'.join(lines)+'\n',encoding='utf-8')
    print('\n'.join(lines))

if __name__=='__main__':main()
