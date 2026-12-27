"""Evaluate the node+apsis proxy selected on pre-2026 data, without refitting."""
import csv, json, sys
from datetime import datetime
from pathlib import Path
import numpy as np
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from lunar_residual_phase_map import metrics, rotate_directions
base = Path(sys.argv[1])
with (ROOT/'lunar_phase_map/after_node_1882_2026/candidate_rotations.csv').open(encoding='utf-8', newline='') as f:
    candidate = next(r for r in csv.DictReader(f) if r['candidate']=='node+apsis')
coef = np.deg2rad(json.loads(candidate['coeff_deg']))
with (base/'moon_apparent_of_date_residuals.csv').open(encoding='utf-8-sig',newline='') as f:
    rows=list(csv.DictReader(f))
dates=np.array([r['date'] for r in rows]); epoch=datetime(2000,6,21,12)
years=np.array([(datetime.fromisoformat(d)-epoch).total_seconds()/86400/365.2425 for d in dates])
settings=json.loads((ROOT/'src/settings/celestial-model.json').read_text(encoding='utf-8'))
lunar=next(b for b in settings['bodies'] if b['id']=='moon')['motion']
node=float(lunar['node']['speed'])*years-np.deg2rad(float(lunar['node']['startPos']))
anomaly=float(lunar['orbit']['speed'])*years-np.deg2rad(float(lunar['orbit']['startPos']))
ra,dec,ref_ra,ref_dec=[np.deg2rad(np.array([float(r[k]) for r in rows])) for k in ('ty_ra_deg','ty_dec_deg','jpl_ra_deg','jpl_dec_deg')]
eps=np.deg2rad(23.4393)
moon_lon=np.arctan2(np.sin(ra)*np.cos(eps)+np.tan(dec)*np.sin(eps),np.cos(ra))-np.pi/2
phase=node+moon_lon-anomaly
if '--refit-pre2026' in sys.argv:
    train=dates<'2026-06-21'
    east=((ra-ref_ra+np.pi)%(2*np.pi)-np.pi)*np.cos(dec)
    north=dec-ref_dec
    ex=np.column_stack((-np.sin(dec)*np.cos(ra),-np.sin(dec)*np.sin(ra),np.cos(dec)))
    nx=np.column_stack((np.sin(ra),-np.cos(ra),np.zeros(len(ra))))
    components=np.column_stack((np.cos(phase),np.sin(phase)))
    x=np.concatenate([ex*components[:,i,None] for i in range(2)],axis=1)
    y=np.concatenate([nx*components[:,i,None] for i in range(2)],axis=1)
    coef=np.linalg.lstsq(np.concatenate((x[train],y[train])), -np.concatenate((east[train],north[train])),rcond=None)[0]
    print('Refit over all pre-2026 dates, degrees:',np.rad2deg(coef).round(9).tolist())
omega=np.cos(phase)[:,None]*coef[:3]+np.sin(phase)[:,None]*coef[3:]
ra2,dec2=rotate_directions(ra,dec,omega)
print('Selected node+apsis proxy before later interval check, coefficients deg:',candidate['coeff_deg'])
for label,mask in [('1882–2000 fit',dates<'2000-06-21'),('2000–2026 previously used',(dates>='2000-06-21')&(dates<'2026-06-21')),('2026–2112 future previously inspected',dates>='2026-06-21'),('1882–2112',np.ones(len(dates),dtype=bool))]:
    a=metrics(ra,dec,ref_ra,ref_dec,mask); b=metrics(ra2,dec2,ref_ra,ref_dec,mask)
    print(label,'n',mask.sum(),'RA/Dec/sep RMS before',*(f'{x:.6f}' for x in a[:3]),'after',*(f'{x:.6f}' for x in b[:3]))
print('Approximated phase; not an implementation, independent validation, or physical mechanism.')
