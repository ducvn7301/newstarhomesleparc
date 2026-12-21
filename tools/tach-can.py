# Tach vien tung can toa C, D tu "Tang dien hinh.png" -> data/can-<toa>.json + data/mb-<toa>.png
import cv2,numpy as np,json,math
from PIL import Image
img=np.array(Image.open("Tầng điển hình.png").convert("RGB")); h,w=img.shape[:2]; s=w/1100
V=json.load(open("data/vien-toa.json")); mpp=V["mpp"]; ctr=V["ctr_px"]
ang=math.radians(V["north_deg_ccw_from_up"]); north=(-math.sin(ang),-math.cos(ang)); east=(-north[1],north[0])
def conv(p):
    dx,dy=(p[0]-ctr[0])*mpp,(p[1]-ctr[1])*mpp
    return [round(dx*east[0]+dy*east[1],2),round(-(dx*north[0]+dy*north[1]),2)]
cols=[(228,210,188),(243,231,210),(226,192,180),(194,208,233),(209,203,214)]
col=np.zeros((h,w),np.uint8)
for c in cols: col|=((np.abs(img.astype(int)-np.array(c)).sum(2)<20)*255).astype(np.uint8)
col=cv2.morphologyEx(col,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
cell=cv2.erode(col,np.ones((9,9),np.uint8))
n,lab,st,_=cv2.connectedComponentsWithStats(cell)
big=np.isin(lab,[i for i in range(1,n) if st[i,4]>6000])
cell=(big*255).astype(np.uint8)
S={"C":{"1":(685,205),"2":(762,160),"3":(835,160),"3a":(890,160),"7":(740,228),"6":(795,228),"5":(840,228)},
   "A":{"1":(305,470),"2":(268,525),"3":(205,572),"3a":(212,508),"5":(242,452),"6":(268,403),"7":(307,348)},
   "B":{"1":(375,350),"2":(480,355),"3":(530,355),"3a":(583,355),"5":(645,355),"6":(677,425),"7":(607,425),"8":(540,425),"9":(465,425),"10":(400,425)},
   "D":{"1":(950,208),"2":(950,265),"3":(950,335),"3a":(950,395),"7":(889,342),"6":(889,398),"5":(915,458)}}
T={"A":{"1":"B","2":"B","3":"D4","3a":"A","5":"A","6":"A","7":"D3"},
   "B":{"1":"A5","2":"A4","3":"A4","3a":"A4","5":"A4(c)","6":"E","7":"C","8":"C","9":"C","10":"C1"},
   "C":{"1":"D2","2":"B1","3":"B1","3a":"B1 góc","5":"A1","6":"A1","7":"A1"},
   "D":{"1":"B2","2":"B2","3":"B2","3a":"B2","5":"D1","6":"A2","7":"A2"}}
MB={}
ov=img.copy(); cellsmap=np.zeros((h,w),np.uint8)
for tw,sd in S.items():
    units=[]
    for u,(x,y) in sd.items():
        # tim thanh phan gan hat giong nhat
        best=None
        ys,xs=np.nonzero(cell[max(0,int(y*s)-120):int(y*s)+120,max(0,int(x*s)-120):int(x*s)+120])
        if len(xs)==0: print("khong thay",tw,u); continue
        ox,oy=max(0,int(x*s)-120),max(0,int(y*s)-120)
        d=(xs+ox-x*s)**2+(ys+oy-y*s)**2; k=d.argmin(); l=lab[ys[k]+oy,xs[k]+ox]
        m=(lab==l).astype(np.uint8)*255
        m=cv2.dilate(m,np.ones((9,9),np.uint8))            # tra lai phan vien bi xoi mon
        m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((41,41),np.uint8))  # lap cho chu / ban cong nho
        cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
        c=cv2.approxPolyDP(max(cs,key=cv2.contourArea),5,True)[:,0,:]
        a=cv2.contourArea(c.astype(np.float32))*mpp*mpp
        units.append({"unit":u,"type":T[tw][u],"pts":[conv(p) for p in c],"area_img_m2":round(a,1)})
        cv2.polylines(ov,[c.reshape(-1,1,2)],True,(255,0,0),6)
        cv2.putText(ov,u,(int(x*s)-40,int(y*s)+20),cv2.FONT_HERSHEY_SIMPLEX,3,(255,0,0),8)
        print(tw,u,T[tw][u],round(a,1))
    OUT="data" if tw in "CD" else "cap-nhat/toa-A-B"
    json.dump(units,open(f"{OUT}/can-{tw}.json","w",encoding="utf8"),ensure_ascii=False)
    # mat bang: cat theo vien toa, nen trong suot ngoai vien
    def inv(q):
        E,Zs=q; N=-Zs
        dx=(E*east[0]+N*north[0])/mpp; dy=(E*east[1]+N*north[1])/mpp
        return [ctr[0]+dx,ctr[1]+dy]
    poly=np.array([inv(q) for q in V["towers"][tw]["pts"]],np.int32)
    x0,y0,bw,bh=cv2.boundingRect(poly); pad=30
    x0-=pad;y0-=pad;bw+=2*pad;bh+=2*pad
    mk=np.zeros((h,w),np.uint8); cv2.fillPoly(mk,[poly],255); mk=cv2.dilate(mk,np.ones((31,31),np.uint8))
    rgba=np.dstack([img,mk])[y0:y0+bh,x0:x0+bw]
    im=Image.fromarray(rgba,"RGBA"); sc=min(1,2000/im.width); im=im.resize((int(im.width*sc),int(im.height*sc)),Image.LANCZOS)
    im.save(f"{OUT}/mb-{tw}.png",optimize=True)
    MB[tw]={"file":f"data/mb-{tw}.png","corners":[conv(c) for c in [(x0,y0),(x0+bw,y0),(x0+bw,y0+bh),(x0,y0+bh)]]}
json.dump({k:v for k,v in MB.items() if k in "CD"},open("data/mb.json","w"))
json.dump({k:v for k,v in MB.items() if k in "AB"},open("cap-nhat/toa-A-B/mb-AB.json","w"))
Image.fromarray(ov).resize((1100,int(1100*h/w))).save("tools/tmp/cells.png")
