"""Convert exact simulator equatorial vectors into the research comparison format."""
import csv, math, sys
from datetime import datetime
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,r'C:\Users\admin\OneDrive\Documentos\00-juan\tychos-research\TSN\scripts')
from compare_ephemerides import read_jpl
year=sys.argv[1] if len(sys.argv)>1 else '2016'
if year not in ('2016','2026'): raise ValueError('Use 2016 or 2026')
folder=ROOT/f'lunar_phase_map/local_{year}'
jpl={datetime.fromisoformat(k.isoformat()):v for k,v in read_jpl(folder/'jpl_1min.txt',strict=True,target_id='301').items()}
for tag in ('baseline','trial'):
    source=folder/('tychos_vectors_1min.csv' if tag=='baseline' else 'tychos_vectors_1min_trial.csv')
    with source.open(encoding='utf-8-sig',newline='') as f: rows=list(csv.DictReader(f))
    times=[datetime.fromisoformat(r['date']+' '+r['time']) for r in rows]
    if len(times)!=len(set(times)) or set(times)!=set(jpl): raise ValueError('Times differ')
    output=folder/f'comparison_precise_{tag}.csv'
    fields=['date','ty_ra_deg','ty_dec_deg','jpl_ra_app_deg','jpl_dec_app_deg','dra_app_deg','dra_app_cosdec_deg','ddec_app_deg','sep_app_deg']
    with output.open('w',encoding='utf-8',newline='') as f:
        w=csv.DictWriter(f,fieldnames=fields);w.writeheader()
        for row,dt in zip(rows,times):
            x,y,z=(float(row['earth_to_moon_equatorial_'+a]) for a in 'xyz')
            ra=math.degrees(math.atan2(y,x))%360;dec=math.degrees(math.atan2(z,math.hypot(x,y)))
            jr,jd=jpl[dt]['ra_app'],jpl[dt]['dec_app'];dra=(ra-jr+180)%360-180;ddec=dec-jd
            a,b=map(math.radians,(ra,dec));c,d=map(math.radians,(jr,jd))
            u=(math.cos(b)*math.cos(a),math.cos(b)*math.sin(a),math.sin(b));v=(math.cos(d)*math.cos(c),math.cos(d)*math.sin(c),math.sin(d))
            cross=(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])
            sep=math.degrees(math.atan2(math.sqrt(sum(t*t for t in cross)),sum(i*j for i,j in zip(u,v))))
            w.writerow(dict(date=dt.isoformat(' '),ty_ra_deg=ra,ty_dec_deg=dec,jpl_ra_app_deg=jr,jpl_dec_app_deg=jd,dra_app_deg=dra,dra_app_cosdec_deg=dra*math.cos(math.radians((dec+jd)/2)),ddec_app_deg=ddec,sep_app_deg=sep))
    print(tag,len(rows),output)
