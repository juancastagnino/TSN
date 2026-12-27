"""Estimate the nodal merge on saved directions; does not run the simulator."""
import csv, sys
from datetime import datetime
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
from lunar_residual_phase_map import metrics, rotate_directions

C1=np.array([0.05172545,0.01113669,0.00353134]);S1=np.array([-0.01015903,0.04819089,0.02160694])
C2=np.array([-0.001018409,-0.033707825,-0.016690422]);S2=np.array([0.032371817,0.000300624,0.002133262])
C3=np.array([0.09435066,1.31429537,0.47646831]);S3=np.array([-1.42484445,0.09831148,0.09853085])
def evaluate(path):
 with Path(path).open(encoding='utf-8-sig',newline='') as f: rows=list(csv.DictReader(f))
 dates=[datetime.fromisoformat(r['date']) for r in rows]; epoch=datetime(2000,6,21,12)
 t=np.array([(d-epoch).total_seconds()/86400/365.2425 for d in dates])
 node=-0.33780566*t-np.deg2rad(-296);pvp=-0.0002479160869310127*t
 def rad(key):return np.deg2rad(np.array([float(r[key]) for r in rows]))
 ra,dec=rad('ty_ra_deg'),rad('ty_dec_deg')
 ref_ra=rad('jpl_ra_deg' if 'jpl_ra_deg' in rows[0] else 'jpl_ra_app_deg')
 ref_dec=rad('jpl_dec_deg' if 'jpl_dec_deg' in rows[0] else 'jpl_dec_app_deg')
 c,s=np.cos(node)[:,None],np.sin(node)[:,None]
 w1=np.deg2rad(c*C1+s*S1);w2=np.deg2rad(c*C2+s*S2);w3=np.deg2rad(np.sin(pvp)[:,None]*(c*C3+s*S3))
 x,y=rotate_directions(ra,dec,-w3);x,y=rotate_directions(x,y,-w2);x,y=rotate_directions(x,y,-w1)
 mr,md=rotate_directions(x,y,w1+w2+w3)
 angular=metrics(mr,md,ra,dec,np.ones(len(rows),dtype=bool))
 old=metrics(ra,dec,ref_ra,ref_dec,np.ones(len(rows),dtype=bool))
 new=metrics(mr,md,ref_ra,ref_dec,np.ones(len(rows),dtype=bool))
 delta_ra=(mr-ra+np.pi)%(2*np.pi)-np.pi
 sep=2*np.arcsin(np.sqrt(np.clip(np.sin((md-dec)/2)**2+np.cos(md)*np.cos(dec)*np.sin(delta_ra/2)**2,0,1)))*180/np.pi*3600
 print(path,'n',len(rows),'difference rms/max arcsec',round(angular[2]*3600,7),round(float(sep.max()),7),'JPL sep RMS before/after degrees',round(old[2],9),round(new[2],9))
for path in sys.argv[1:]:evaluate(path)
