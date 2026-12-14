"""Fit analytic primitives to original RGBA evidence; constants are measured."""
from pathlib import Path
import sys,json
import numpy as np
from PIL import Image
from scipy.optimize import least_squares
from scipy.special import erfc
sys.path.insert(0,str(Path(__file__).parent))
from vectorize import svg_document,metrics,fmt

def fit_round_button(im,handle=False):
 a=np.asarray(im.convert('RGBA'),dtype=float)/255;h,w=a.shape[:2];src=a.copy();src[:,:,:3]*=src[:,:,3:4]
 yy,xx=np.mgrid[:h,:w];x=xx+.5;y=yy+.5
 def model(v):
  cx,cy,ro,ri,sigma,amp,dx,dy,rs=v;d=np.hypot(x-cx,y-cy)
  sh=amp*.5*erfc((np.hypot(x-cx-dx,y-cy-dy)-rs)/(sigma*np.sqrt(2)))
  outer=np.clip(ro-d+.5,0,1);inner=np.clip(ri-d+.5,0,1)
  alpha=outer+sh*(1-outer)
  color=outer.copy()
  if not handle:color=(238/255)*inner+color*(1-inner)
  return np.stack([color,color,color,alpha],axis=-1)
 r=20 if handle else 27
 lo=[w/2-2,h/2-2,r-3,r-5,.2,.02,-2,-2,r-4]
 hi=[w/2+2,h/2+2,r+2,r,6,1,2,2,r+3]
 init=[w/2,h/2,r,r-2,2.7,.35,0,.15,r-1]
 fit=least_squares(lambda v:(model(v)-src).ravel(),init,bounds=(lo,hi),max_nfev=140,ftol=1e-9,xtol=1e-9,gtol=1e-9)
 cx,cy,ro,ri,sigma,amp,dx,dy,rs=fit.x
 shadow=f'<defs><filter id="shadow" x="-100%" y="-100%" width="300%" height="300%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="{fmt(sigma)}"/></filter></defs><circle cx="{fmt(cx+dx)}" cy="{fmt(cy+dy)}" r="{fmt(rs)}" fill="#000" fill-opacity="{fmt(amp)}" filter="url(#shadow)"/>'
 body=shadow+f'<circle cx="{fmt(cx)}" cy="{fmt(cy)}" r="{fmt(ro)}" fill="#fff"/>'
 if not handle:body+=f'<circle cx="{fmt(cx)}" cy="{fmt(cy)}" r="{fmt(ri)}" fill="#eee"/>'
 svg=svg_document(w,h,body)
 return svg,{'method':'measured-circle-layers','parameters':dict(zip(['centerX','centerY','outerRadius','innerRadius','shadowSigma','shadowOpacity','shadowOffsetX','shadowOffsetY','shadowRadius'],map(float,fit.x))),'measurement':'least-squares fit to original premultiplied RGBA; antialias coverage and Gaussian shadow; no authoring-vector claim',**metrics(svg,im)}

def fit_capsule(im):
 a=np.asarray(im.convert('RGBA'),dtype=float)/255;h,w=a.shape[:2];alpha=a[:,:,3];yy,xx=np.mgrid[:h,:w];x=xx+.5;y=yy+.5
 def model(v):
  cx,cy,bw,bh,r,opacity=v;r=min(r,bw/2,bh/2)
  qx=np.abs(x-cx)-(bw/2-r);qy=np.abs(y-cy)-(bh/2-r)
  d=np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-r
  return opacity*np.clip(.5-d,0,1)
 maxa=float(alpha.max());ys,xs=np.where(alpha>=maxa*.5);bw0=float(xs.max()-xs.min()+1);bh0=float(ys.max()-ys.min()+1);cx0=float(xs.min()+xs.max()+1)/2;cy0=float(ys.min()+ys.max()+1)/2
 init=[cx0,cy0,bw0,bh0,max(0,min(bw0,bh0)/2-.5),min(maxa,.999999)]
 lower=[cx0-3,cy0-3,max(.1,bw0-8),max(.1,bh0-8),0,maxa*.85]
 upper=[cx0+3,cy0+3,bw0+4,bh0+4,min(bw0,bh0)/2+2,1]
 fit=least_squares(lambda v:(model(v)-alpha).ravel(),init,bounds=(lower,upper),max_nfev=120)
 cx,cy,bw,bh,r,op=fit.x;r=min(r,bw/2,bh/2)
 rgb=np.median(a[:,:,:3][alpha>maxa*.9],axis=0);color='#'+''.join(f'{round(c*255):02x}' for c in rgb)
 body=f'<rect x="{fmt(cx-bw/2)}" y="{fmt(cy-bh/2)}" width="{fmt(bw)}" height="{fmt(bh)}" rx="{fmt(r)}" fill="{color}" fill-opacity="{fmt(op)}"/>'
 svg=svg_document(w,h,body)
 return svg,{'method':'measured-capsule','parameters':dict(zip(['centerX','centerY','width','height','radius','opacity'],map(float,fit.x))),'measurement':'least-squares analytic rounded-rectangle fit to original source alpha; source median RGB retained',**metrics(svg,im)}

if __name__=='__main__':
 im=Image.open(sys.argv[1]);svg,data=fit_round_button(im,'handle' in sys.argv[1]) if sys.argv[3]=='circle' else fit_capsule(im)
 Path(sys.argv[2]).write_text(svg);Path(sys.argv[2]).with_suffix('.json').write_text(json.dumps(data,indent=2));print(json.dumps(data,indent=2))
