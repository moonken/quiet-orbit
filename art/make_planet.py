import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter1d
from PIL import Image
rng=np.random.default_rng(284)
H,W=1152,2048
y,x=np.mgrid[0:H,0:W].astype('f')
x=x/W*2-1;y=1-y/H*2
x=x*W/H
xp=x*.9397+y*.342;yp=y*.9397-x*.342
def n(xx,yy,scale=1):
 return map_coordinates(rng.normal(size=(128,128)).astype('f'),[yy*scale,xx*scale],order=1,mode='grid-wrap')
def a(c):return np.array(c,dtype='f')
r=.601
q=xp/r;p=yp/r
d=np.sqrt(q*q+p*p)
z=np.sqrt(np.maximum(0,1-d*d))
u=np.arctan2(q,z)
v=p
f=v+n(u,v*3,2)*.013+n(u,v*3,4)*.006+n(u,v*2,8)*.005
f+=.018*np.sin(u*6+f*8)*np.cos(f*13)+.003*n(u,f*2,12)
gas=(.48+.16*n(u*.02,f,28)+.12*n(u*.015,f,68)+.11*n(u*.08,f,9)+.04*n(u*.04,f,235)+.05*n(u*.9,f,32)+.025*n(u*.7,f,64)+.06*np.sin(f*32)+.06*np.sin(f*9))
gas=np.clip(gas,0,1)
light=np.maximum(0,-.74*q+.59*p+.245*z)
albedo=(a([125,64,46])[None,None,:]+gas[...,None]*a([157,170,144]))
planet=albedo*np.power(light,.57)[...,None]+a([6,10,14])
planet+=np.exp(-(1-np.clip(d,0,1))*38)[...,None]*a([112,122,114])*(.16+light[...,None])
atmos=np.exp(-np.abs(d-1)*120)*np.maximum(0,-.64*q+.55*p+.22)
aura=np.exp(-np.abs(d-1)*9)*np.maximum(0,-.64*q+.55*p+.22)
bg=a([1,4,10])+a([2,4,6])*n(x,y,2)[...,None]*.28+a([5,9,14])*np.exp(-abs(y-.16*x)*3)[...,None]
for _ in range(4110):
 j,k=rng.integers(H),rng.integers(W)
 bg[j,k,:]+=rng.random()**3*180
bg+=a([46,40,30])*aura[...,None]
rr=np.sqrt((q*.96)**2+(p/.234)**2)
ringShade=(rr>1.31)&(rr<2.74)
strips=np.interp(rr,np.linspace(0,3,1024),gaussian_filter1d(rng.random(1024),.9))
strength=ringShade*np.clip((2.74-rr)*3,0,1)*np.clip((rr-1.31)*4,0,1)*(.54+.46*strips)
strength*=np.where((rr>1.92)&(rr<2.03),.11,1)*np.where((rr>2.24)&(rr<2.26),.3,1)
img=np.where((d<1)[...,None],planet,bg)
img+=a([134,168,184])*atmos[...,None]
strength*=np.where((p>0)&(d<1),0,1)
img=img*(1-strength[...,None])+a([199,175,149])*strength[...,None]*np.clip(.8-q[...,None]*.24,.14,1)
img+=rng.normal(size=(H,W,1))*1.32
# Fade out the sky plate edges for a seamless portrait crop during flight.
edge=np.minimum(np.minimum(1-abs(x)/(W/H),1-abs(y)),.096)/.096
edge=edge**2*(3-2*edge)
img=img*edge[...,None]+a([4,8,13])*(1-edge[...,None])
Image.fromarray(img.clip(0,255).astype('uint8')).save('../saturn.webp',quality=92,method=6)
