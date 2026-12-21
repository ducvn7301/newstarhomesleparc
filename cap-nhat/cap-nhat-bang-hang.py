# Cap nhat bang hang: doc file Excel trong cap-nhat/bang-hang/, ghi data/bang-hang.json,
# chep file Profile (PDF) tu cap-nhat/profile/ -> assets/profile/ va file PTG (xlsx) tu cap-nhat/ptg/ -> assets/ptg/
import json,os,shutil,sys,glob
try:
    import openpyxl
except ImportError:
    sys.exit("Thieu thu vien openpyxl. Chay lenh:  python -m pip install openpyxl")
GOC=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
xl=[f for f in glob.glob(os.path.join(GOC,"cap-nhat","bang-hang","*.xlsx")) if not os.path.basename(f).startswith("~$")]
if not xl: sys.exit("Chua co file Excel trong cap-nhat/bang-hang/. Hay chep file bang hang (.xlsx) vao do.")
f=max(xl,key=os.path.getmtime); print("Doc:",os.path.basename(f))
ws=openpyxl.load_workbook(f,data_only=True).worksheets[0]
rows=[r for r in ws.iter_rows(min_row=3,values_only=True) if r[1]]
hdr=[str(h or "").lower() for h in next(ws.iter_rows(min_row=2,max_row=2,values_only=True))]
itt=next((i for i,h in enumerate(hdr) if "tình trạng" in h or "tinh trang" in h),None)   # cot Tinh trang (neu co)
def so(v): return int(round(float(str(v).replace(",","")))) if v not in (None,"") else None
def ten(p): return p.replace("/","_") if p else None
os.makedirs(os.path.join(GOC,"assets","profile"),exist_ok=True); os.makedirs(os.path.join(GOC,"assets","ptg"),exist_ok=True)
for src,dst in (("profile","profile"),("ptg","ptg")):
    for g in glob.glob(os.path.join(GOC,"cap-nhat",src,"*.*")):
        shutil.copy(g,os.path.join(GOC,"assets",dst,os.path.basename(g)))
out=[];canh=[]
for r in rows:
    code=str(r[1]).strip(); p=code.split("/")
    if len(p)!=5: canh.append(f"Ma can la: {code}"); continue
    if p[2].isdigit() and r[3] is not None and int(p[2])!=int(r[3]): canh.append(f"{code}: ma can ghi tang {p[2]} nhung cot Tang ghi {int(r[3])}")
    pdf=ten(r[12]); px=ten(r[13])
    out.append({"stt":int(r[0]) if r[0] else len(out)+1,"code":code,"toa":r[2],"tang":int(r[3]),"loai":r[4],"pn":r[5],"view":r[6],"huong":r[7],
      "dt":float(r[8]),"gia_niem_yet":so(r[9]),"gia_tttd":so(r[10]),"gia_giang":so(r[11]),
      "profile":("assets/profile/"+pdf) if pdf and os.path.exists(os.path.join(GOC,"assets","profile",pdf)) else None,
      "ptg":("assets/ptg/"+px) if px and os.path.exists(os.path.join(GOC,"assets","ptg",px)) else None,
      "tinh_trang":(r[itt] if itt is not None and r[itt] else None),"ptg_ten":r[13],"dac_biet":r[14]})
json.dump(out,open(os.path.join(GOC,"data","bang-hang.json"),"w",encoding="utf8"),ensure_ascii=False)
print(f"Da ghi {len(out)} can vao data/bang-hang.json")
print("Co Profile:",sum(1 for o in out if o['profile']),"- Co PTG:",sum(1 for o in out if o['ptg']))
for c in canh: print("CANH BAO:",c)
LC=json.load(open(os.path.join(GOC,"data","loai-can.json"),encoding="utf8"))
thieu=sorted({o["loai"] for o in out if o["loai"] not in LC})
if thieu: print("LUU Y: loai can chua co anh layout trong data/loai-can.json:",", ".join(thieu))
