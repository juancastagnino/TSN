"""Read-only checks for the Sun–Moon frame CSV and apparent JPL reports."""
import argparse
import csv
from datetime import datetime
from pathlib import Path
import numpy as np


def direction(ra, dec):
    ra, dec = np.deg2rad([ra, dec])
    return np.array([np.cos(dec) * np.cos(ra), np.cos(dec) * np.sin(ra), np.sin(dec)])


def angle(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    return np.degrees(np.arctan2(np.linalg.norm(np.cross(a, b)), np.dot(a, b)))


def vector(row, prefix):
    return np.array([float(row[f"{prefix}_{axis}"]) for axis in "xyz"])


def read_residuals(path):
    with path.open(encoding="utf-8-sig", newline="") as f:
        return {datetime.fromisoformat(row["date"]): row for row in csv.DictReader(f)}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("vectors", type=Path)
    parser.add_argument("reports", type=Path)
    args = parser.parse_args()
    sun = read_residuals(args.reports / "sun_apparent_of_date_residuals.csv")
    moon = read_residuals(args.reports / "moon_apparent_of_date_residuals.csv")
    relative, sun_match, moon_match, axes = [], [], [], []
    with args.vectors.open(encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            date = datetime.fromisoformat(row["date"] + " " + row["time"])
            if date not in sun or date not in moon:
                continue
            sv, mv = vector(row, "earth_to_sun_equatorial"), vector(row, "earth_to_moon_equatorial")
            sr, mr = sun[date], moon[date]
            sj = direction(float(sr["jpl_ra_deg"]), float(sr["jpl_dec_deg"]))
            mj = direction(float(mr["jpl_ra_deg"]), float(mr["jpl_dec_deg"]))
            st = direction(float(sr["ty_ra_deg"]), float(sr["ty_dec_deg"]))
            mt = direction(float(mr["ty_ra_deg"]), float(mr["ty_dec_deg"]))
            relative.append(angle(sv, mv) - angle(sj, mj))
            sun_match.append(angle(sv, st))
            moon_match.append(angle(mv, mt))
            axes.append((date, vector(row, "equatorial_ra0_axis_world"), vector(row, "equatorial_north_axis_world")))
    if not relative:
        raise ValueError("No matching timestamps")
    rms = lambda data: float(np.sqrt(np.mean(np.square(data))))
    print(f"Matched vector and JPL samples: {len(relative)}; {axes[0][0]} to {axes[-1][0]}")
    print(f"Sun–Moon separation difference RMS: {rms(relative):.6f} deg")
    print(f"CSV versus rounded ephemeris direction RMS: Sun {rms(sun_match)*3600:.3f} arcsec, Moon {rms(moon_match)*3600:.3f} arcsec")
    print(f"Model world-axis change: RA 0 h {angle(axes[0][1], axes[-1][1]):.6f} deg, north {angle(axes[0][2], axes[-1][2]):.6f} deg")
    print("Model world axes are not verified as an ICRF stellar frame.")


if __name__ == "__main__":
    main()
