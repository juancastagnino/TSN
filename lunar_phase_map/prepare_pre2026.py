import pathlib, tempfile, sys
root=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else pathlib.Path(r"C:\Users\admin\OneDrive\Documentos\00-juan\tychos-research\TSN\new-baseline-1882-2112")
tmp=pathlib.Path(tempfile.gettempdir())
for body in ("moon","sun"):
    src=root/(body+"_apparent_of_date_residuals.csv")
    dst=tmp/("tychos_pre2026_"+body+".csv")
    with src.open(encoding="utf-8-sig") as inp, dst.open("w",encoding="utf-8",newline="") as out:
        out.write(next(inp))
        for line in inp:
            if line[:10] < "2026-06-21": out.write(line)
    print(body, dst)

