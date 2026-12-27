"""Map current lunar Dec residuals and test small orientation hypotheses.

Uses exported apparent RA/Dec as approximate phase proxies; no simulator state
is altered and no trial is claimed to be an independent validation.
"""
import argparse
import csv
import hashlib
import json
from datetime import datetime
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent


def read_csv(path):
    with path.open(newline='', encoding='utf-8-sig') as stream:
        return list(csv.DictReader(stream))


def radians(rows, key):
    return np.deg2rad(np.array([float(row[key]) for row in rows]))


def wrap(angle):
    return np.arctan2(np.sin(angle), np.cos(angle))


def rms(values):
    return np.sqrt(np.mean(values * values))


def write_csv(path, rows):
    with path.open('w', newline='', encoding='utf-8') as stream:
        writer = csv.DictWriter(stream, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)


def rotate_directions(ra, dec, omega):
    """Finite Rodrigues rotation, with angular rotation vectors in radians."""
    direction = np.column_stack((np.cos(dec)*np.cos(ra), np.cos(dec)*np.sin(ra), np.sin(dec)))
    magnitude = np.linalg.norm(omega, axis=1)
    axis = omega / np.where(magnitude > 0, magnitude, 1)[:,None]
    c, s = np.cos(magnitude)[:,None], np.sin(magnitude)[:,None]
    rotated = direction*c + np.cross(axis,direction)*s + axis*np.sum(axis*direction,axis=1)[:,None]*(1-c)
    return np.arctan2(rotated[:,1],rotated[:,0]), np.arctan2(rotated[:,2],np.hypot(rotated[:,0],rotated[:,1]))


def metrics(ra, dec, ref_ra, ref_dec, mask):
    delta_ra=wrap(ra[mask]-ref_ra[mask])
    delta_dec=dec[mask]-ref_dec[mask]
    # Haversine expression remains accurate for sub-arcminute separations.
    h=np.sin(delta_dec/2)**2+np.cos(dec[mask])*np.cos(ref_dec[mask])*np.sin(delta_ra/2)**2
    sep=2*np.arcsin(np.sqrt(np.clip(h,0,1)))
    return tuple(np.rad2deg(x) for x in (rms(delta_ra), rms(delta_dec), rms(sep), np.mean(sep)))


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--moon',required=True,type=Path)
    parser.add_argument('--sun',required=True,type=Path)
    parser.add_argument('--out-dir',type=Path,default=ROOT/'lunar_phase_map')
    parser.add_argument('--split',default='2013-06-21 00:00:00')
    args=parser.parse_args()
    moon,sun=read_csv(args.moon),read_csv(args.sun)
    if not moon or len(moon)!=len(sun) or any(m['date']!=s['date'] for m,s in zip(moon,sun)):
        raise SystemExit('Moon and Sun rows must be nonempty with matching timestamps')
    dates=np.array([r['date'] for r in moon])
    stamps=np.array([datetime.fromisoformat(x) for x in dates])
    delta=np.diff(np.array([(x-stamps[0]).total_seconds() for x in stamps]))
    if np.any(delta<=0) or not np.allclose(delta,delta[0]):
        raise SystemExit('Expected strictly increasing, regularly spaced timestamps')
    epoch=datetime(2000,6,21,12)
    years=np.array([(t-epoch).total_seconds()/86400/365.2425 for t in stamps])
    config=json.loads((ROOT/'src/settings/celestial-model.json').read_text(encoding='utf-8'))
    lunar=next(b for b in config['bodies'] if b['id']=='moon')['motion']
    node=float(lunar['node']['speed'])*years-np.deg2rad(float(lunar['node']['startPos']))
    anomaly=float(lunar['orbit']['speed'])*years-np.deg2rad(float(lunar['orbit']['startPos']))
    ra,dec=radians(moon,'ty_ra_deg'),radians(moon,'ty_dec_deg')
    ref_ra,ref_dec=radians(moon,'jpl_ra_deg'),radians(moon,'jpl_dec_deg')
    sra,sdec=radians(sun,'ty_ra_deg'),radians(sun,'ty_dec_deg')
    eps=np.deg2rad(23.4393)
    def longitude(a,d):
        return np.arctan2(np.sin(a)*np.cos(eps)+np.tan(d)*np.sin(eps),np.cos(a))
    # Fixed-obliquity apparent-of-date approximations, not model world-XZ vectors.
    moon_lon=longitude(ra,dec)-np.pi/2
    solar=longitude(sra,sdec)-np.pi/2
    apsis=moon_lon-anomaly
    elongation=moon_lon-solar
    argument=moon_lon-node
    dra=wrap(ra-ref_ra)
    ddec=dec-ref_dec
    east=dra*np.cos(dec)
    # Derivatives of local east/north against Cartesian equatorial rotation vector.
    ex=np.column_stack((-np.sin(dec)*np.cos(ra),-np.sin(dec)*np.sin(ra),np.cos(dec)))
    nx=np.column_stack((np.sin(ra),-np.cos(ra),np.zeros(len(ra))))

    windows=[]
    for year in range(stamps[0].year, stamps[-1].year, 2):
        start=datetime(year,6,21)
        end=datetime(year+2,6,21)
        mask=(stamps>=start)&(stamps<end)
        if mask.sum()<365: continue
        basis=np.column_stack((np.sin(argument[mask]),np.cos(argument[mask]),np.ones(mask.sum())))
        coeff=np.linalg.lstsq(basis,np.rad2deg(ddec[mask]),rcond=None)[0]
        middle=np.flatnonzero(mask)[mask.sum()//2]
        windows.append({'start':start.isoformat(' '),'end_exclusive':end.isoformat(' '),
            'samples':int(mask.sum()),'amplitude_deg':float(np.hypot(coeff[0],coeff[1])),
            'phase_deg':float(np.rad2deg(np.arctan2(coeff[1],coeff[0]))),
            'node_mid_deg':float(np.rad2deg(wrap(node[middle]))),
            'apsis_proxy_mid_deg':float(np.rad2deg(wrap(apsis[middle]))),
            'solar_proxy_mid_deg':float(np.rad2deg(wrap(solar[middle]))),
            'dec_rms_deg':float(np.rad2deg(rms(ddec[mask])))})
    if not windows: raise SystemExit('No sufficiently populated two-year windows')

    train=dates<args.split
    hold=~train
    if min(train.sum(),hold.sum())<1000: raise SystemExit('Split must leave at least 1000 samples on each side')
    candidates=[('fixed',np.zeros(len(dates)),True),('node',node,False),
        ('node+apsis',node+apsis,False),('node-apsis',node-apsis,False),
        ('node+2apsis',node+2*apsis,False),('node-2apsis',node-2*apsis,False),
        ('node+solar',node+solar,False),('node-solar',node-solar,False),
        ('node+2solar',node+2*solar,False),('node-2solar',node-2*solar,False),
        ('2node',2*node,False),('2D-M-node',2*elongation-anomaly-node,False)]
    results=[]
    for name,phase,fixed in candidates:
        components=np.column_stack((np.cos(phase),np.sin(phase))) if not fixed else np.ones((len(dates),1))
        x=np.concatenate([ex*components[:,i,None] for i in range(components.shape[1])],axis=1)
        y=np.concatenate([nx*components[:,i,None] for i in range(components.shape[1])],axis=1)
        matrix=np.concatenate((x[train],y[train]))
        target=-np.concatenate((east[train],ddec[train]))
        coef,_,rank,_=np.linalg.lstsq(matrix,target,rcond=None)
        omega=sum(components[:,i,None]*coef[3*i:3*i+3] for i in range(components.shape[1]))
        rotated_ra,rotated_dec=rotate_directions(ra,dec,omega)
        row={'candidate':name,'parameters':len(coef),'rank':int(rank),
             'coeff_deg':json.dumps(np.rad2deg(coef).round(9).tolist()),
             'max_rotation_deg':float(np.rad2deg(np.max(np.linalg.norm(omega,axis=1))))}
        for label,mask in [('train',train),('evaluation',hold)]:
            old=metrics(ra,dec,ref_ra,ref_dec,mask)
            new=metrics(rotated_ra,rotated_dec,ref_ra,ref_dec,mask)
            for k,value in zip(('ra_rms','dec_rms','sep_rms','sep_mean'),old): row[f'{label}_baseline_{k}_deg']=float(value)
            for k,value in zip(('ra_rms','dec_rms','sep_rms','sep_mean'),new): row[f'{label}_trial_{k}_deg']=float(value)
        results.append(row)
    results.sort(key=lambda row: row['train_trial_sep_rms_deg'])
    args.out_dir.mkdir(parents=True,exist_ok=True)
    write_csv(args.out_dir/'two_year_phase_windows.csv',windows)
    write_csv(args.out_dir/'candidate_rotations.csv',results)
    sha=lambda path:hashlib.sha256(path.read_bytes()).hexdigest()
    lines=['# Lunar residual phase map','',f'Input: {dates[0]} to {dates[-1]}, {len(dates):,} samples, cadence {delta[0]/3600:g} hours.',
       f'Moon residual CSV SHA-256 `{sha(args.moon)}`; Sun residual CSV SHA-256 `{sha(args.sun)}`.',
       f'Training before `{args.split}`, evaluation on or after it. Earlier iterations used both periods: the evaluation is not an independent holdout.',
       '','Node, solar and apsidal angles are approximate diagnostic proxies: apparent-of-date RA/Dec are converted with fixed J2000-like obliquity, not the model XZ vectors. An export is necessary before model conclusions.',
       '','The two-year window fit describes dDec with one sinusoid at approximate lunar argument of latitude plus a mean. Amplitude and phase can include other nearby frequencies, so they do not uniquely establish a nodal cause.',
       '','| Window | Dec RMS ° | Amplitude ° | Phase ° | Node mid ° | Apsis proxy mid ° | Sun proxy mid ° |', '|---|---:|---:|---:|---:|---:|---:|']
    for r in windows:
        lines.append(f"| {r['start'][:4]}–{r['end_exclusive'][:4]} | {r['dec_rms_deg']:.5f} | {r['amplitude_deg']:.5f} | {r['phase_deg']:.1f} | {r['node_mid_deg']:.1f} | {r['apsis_proxy_mid_deg']:.1f} | {r['solar_proxy_mid_deg']:.1f} |")
    lines += ['','Candidate rotations are fit jointly to RA and Dec on the training interval. They preserve the norm of each geocentric vector mathematically; distance was not taken from the CSV and topocentric distances are not guaranteed unchanged.','',
      '| Candidate | Train Dec RMS before → after ° | Train sep RMS before → after ° | Evaluation Dec RMS before → after ° | Evaluation sep RMS before → after ° |', '|---|---:|---:|---:|---:|']
    for r in results:
        lines.append(f"| {r['candidate']} | {r['train_baseline_dec_rms_deg']:.5f} → {r['train_trial_dec_rms_deg']:.5f} | {r['train_baseline_sep_rms_deg']:.5f} → {r['train_trial_sep_rms_deg']:.5f} | {r['evaluation_baseline_dec_rms_deg']:.5f} → {r['evaluation_trial_dec_rms_deg']:.5f} | {r['evaluation_baseline_sep_rms_deg']:.5f} → {r['evaluation_trial_sep_rms_deg']:.5f} |")
    lines += ['','Candidate coefficients and RA metrics are in `candidate_rotations.csv`; the full time map is in `two_year_phase_windows.csv`. Results are exploratory fits to JPL residuals, not evidence of a physical mechanism.']
    (args.out_dir/'analysis.md').write_text('\n'.join(lines)+'\n',encoding='utf-8')
    print('\n'.join(lines))

if __name__=='__main__': main()
