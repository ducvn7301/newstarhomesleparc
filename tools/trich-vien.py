# Tach vien 4 toa tu anh "Tang dien hinh.png" -> data/data.json (don vi: met, x=Dong, z=Nam)
import cv2,numpy as np,json,math
from PIL import Image
img=np.array(Image.open("Tầng điển hình.png").convert("RGB")); h,w=img.shape[:2]; s=w/1100
cols=[(228,210,188),(243,231,210),(226,192,180),(194,208,233),(209,203,214)]
m=np.zeros((h,w),np.uint8)
for c in cols: m|=((np.abs(img.astype(int)-np.array(c)).sum(2)<14)*255).astype(np.uint8)
m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
yy,xx=np.mgrid[0:h,0:w]; X=xx/s; Y=yy/s
reg={"D":(X>=920)|((X>=860)&(Y>=270)),
     "C":(X<920)&(Y<270)&(X>=640),
     "B":(X>=345)&(X<=715)&(Y>=315)&(Y<=480),
     "A":(X<345)&(Y>=315)}
# ti le: 1 can B1 = 135.47 m2 thong thuy = so pixel o o B1 (x~762,y~158 tren anh 1100px)
n,lab,st,cen=cv2.connectedComponentsWithStats(m)
l=min((i for i in range(1,n) if st[i,4]>20000),key=lambda i:(cen[i][0]/s-762)**2+(cen[i][1]/s-158)**2); b1=st[l,4]; mpp=math.sqrt(135.47/b1)
print("B1 px",b1,"m/px",round(mpp,5))
ang=math.radians(34); north=(-math.sin(ang),-math.cos(ang)); east=(-north[1],north[0])  # y xuong
# diem neo = tam hop cac toa
out={"mpp":mpp,"ctr_px":None,"north_deg_ccw_from_up":34,"towers":{}}
allp=[]; polys={}
for t,r in reg.items():
    mt=(m>0)&r; mt=(mt*255).astype(np.uint8)
    mt=cv2.morphologyEx(mt,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(101,101)))
    cs,_=cv2.findContours(mt,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
    c=max(cs,key=cv2.contourArea); c=cv2.approxPolyDP(c,7,True)[:,0,:]
    polys[t]=c; allp+=c.tolist()
    print(t,len(c),"pts, area m2",round(cv2.contourArea(c.astype(np.float32))*mpp*mpp))
ctr=np.mean(allp,axis=0)
def conv(p):
    dx,dy=(p[0]-ctr[0])*mpp,(p[1]-ctr[1])*mpp
    return [round(dx*east[0]+dy*east[1],2), round(-(dx*north[0]+dy*north[1])*-1*-1,2)]
# x = Dong, z = Nam = -Bac
def conv(p):
    dx,dy=(p[0]-ctr[0])*mpp,(p[1]-ctr[1])*mpp
    E=dx*east[0]+dy*east[1]; N=dx*north[0]+dy*north[1]
    return [round(E,2),round(-N,2)]
for t,c in polys.items():
    pts=[conv(p) for p in c]
    cx=float(np.mean([p[0] for p in pts])); cz=float(np.mean([p[1] for p in pts]))
    out["towers"][t]={"pts":pts,"center":[round(cx,2),round(cz,2)]}
out["ctr_px"]=[float(ctr[0]),float(ctr[1])]
# khoi de (tang 1-5): hop 4 toa + noi lien + lap day san trong (TAM, can doi chieu slide tang 5)
allm=np.zeros((h,w),np.uint8)
for r in reg.values(): allm|=(((m>0)&r)*255).astype(np.uint8)
allm=cv2.morphologyEx(allm,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(481,481)))
cs,_=cv2.findContours(allm,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
c=cv2.approxPolyDP(max(cs,key=cv2.contourArea),12,True)[:,0,:]  # de lien 4 toa (TAM)
out["de"]={"pts":[conv(p) for p in c]}
print("de area m2",round(cv2.contourArea(c.astype(np.float32))*mpp*mpp))
polys["Đ"]=c
json.dump(out,open("data/vien-toa.json","w"),ensure_ascii=False)
# anh kiem tra
ov=img.copy()
for t,c in polys.items():
    cv2.polylines(ov,[c.reshape(-1,1,2)],True,(255,0,0),8); cv2.putText(ov,t,tuple(int(v) for v in c.mean(0)),cv2.FONT_HERSHEY_SIMPLEX,6,(255,0,0),12)
Image.fromarray(ov).resize((1100,int(1100*h/w))).save("tools/tmp/overlay.png")
