# Mo toa A/B sau khi co thong tin chinh thuc.
# Cach dung:  python cap-nhat/mo-toa-A-B.py A 6 31      (mo toa A, co mat bang tu tang 6 den 31)
#             python cap-nhat/mo-toa-A-B.py B 6 33 15   (them cac tang bo qua, vd 15)
import json,os,shutil,sys
GOC=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D=os.path.join(GOC,"cap-nhat","toa-A-B")
if len(sys.argv)<4 or sys.argv[1] not in ("A","B"): sys.exit("Cach dung: python cap-nhat/mo-toa-A-B.py <A|B> <tang_dau> <tang_cuoi> [tang_bo_qua ...]")
t=sys.argv[1]; a,b=int(sys.argv[2]),int(sys.argv[3]); bo=[int(x) for x in sys.argv[4:]]
for f in (f"can-{t}.json",f"mb-{t}.png"): shutil.copy(os.path.join(D,f),os.path.join(GOC,"data",f))
ab=os.path.join(GOC,"data","mb-AB.json"); cur=json.load(open(ab)) if os.path.exists(ab) else {}
cur[t]=json.load(open(os.path.join(D,"mb-AB.json")))[t]; json.dump(cur,open(ab,"w"))
p=os.path.join(GOC,"data","cau-hinh.json"); c=json.load(open(p,encoding="utf8"))
c["toa_khoa"]=[x for x in c.get("toa_khoa",[]) if x!=t]; c.setdefault("mat_bang_tang",{})[t]={"tang":[a,b],"bo_qua":bo}
json.dump(c,open(p,"w",encoding="utf8"),ensure_ascii=False,indent=2)
# loai can moi (neu co dien trong loai-can-A-B.json)
lp=os.path.join(D,"loai-can-A-B.json")
if os.path.exists(lp):
    L=json.load(open(os.path.join(GOC,"data","loai-can.json"),encoding="utf8")); new=json.load(open(lp,encoding="utf8"))
    for k,v in new.items():
        if k.startswith("_"): continue
        if v.get("pn") or v.get("dt") or v.get("layout"): L[k]=v
    json.dump(L,open(os.path.join(GOC,"data","loai-can.json"),"w",encoding="utf8"),ensure_ascii=False,indent=1)
print(f"Da mo toa {t}: mat bang tang {a}-{b}, bo qua {bo}. Tai lai trang de xem.")
