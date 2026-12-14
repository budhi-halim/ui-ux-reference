"""Measured SVG reconstruction from supplied sprites, never bitmap embedding.

Potrace is used only to derive editable cubic paths. Original authoring vectors
are not present in the supplied material; this pipeline does not claim they are.
"""
from pathlib import Path
import ctypes as C,ctypes.util,json,io,hashlib
import numpy as np
from PIL import Image

class Point(C.Structure):_fields_=[('x',C.c_double),('y',C.c_double)]
class Curve(C.Structure):_fields_=[('n',C.c_int),('tag',C.POINTER(C.c_int)),('c',C.POINTER(Point*3))]
class PathRec(C.Structure):pass
PathRec._fields_=[('area',C.c_int),('sign',C.c_int),('curve',Curve),('next',C.POINTER(PathRec)),('childlist',C.POINTER(PathRec)),('sibling',C.POINTER(PathRec)),('priv',C.c_void_p)]
class Bitmap(C.Structure):_fields_=[('w',C.c_int),('h',C.c_int),('dy',C.c_int),('map',C.POINTER(C.c_ulong))]
class State(C.Structure):_fields_=[('status',C.c_int),('plist',C.POINTER(PathRec)),('priv',C.c_void_p)]
class Params(C.Structure):_fields_=[('turdsize',C.c_int),('turnpolicy',C.c_int),('alphamax',C.c_double),('opticurve',C.c_int),('opttolerance',C.c_double)]
P=C.CDLL(ctypes.util.find_library('potrace'))
P.potrace_param_default.restype=C.c_void_p
P.potrace_trace.argtypes=[C.c_void_p,C.POINTER(Bitmap)];P.potrace_trace.restype=C.POINTER(State)
P.potrace_state_free.argtypes=[C.POINTER(State)];P.potrace_param_free.argtypes=[C.c_void_p]
R=C.CDLL(ctypes.util.find_library('rsvg-2'));CA=C.CDLL(ctypes.util.find_library('cairo'));G=C.CDLL(ctypes.util.find_library('gobject-2.0'))
R.rsvg_handle_new_from_data.argtypes=[C.c_void_p,C.c_size_t,C.c_void_p];R.rsvg_handle_new_from_data.restype=C.c_void_p
R.rsvg_handle_render_cairo.argtypes=[C.c_void_p,C.c_void_p];R.rsvg_handle_render_cairo.restype=C.c_int
CA.cairo_image_surface_create.argtypes=[C.c_int,C.c_int,C.c_int];CA.cairo_image_surface_create.restype=C.c_void_p
CA.cairo_create.argtypes=[C.c_void_p];CA.cairo_create.restype=C.c_void_p
CA.cairo_image_surface_get_data.argtypes=[C.c_void_p];CA.cairo_image_surface_get_data.restype=C.POINTER(C.c_ubyte)
CA.cairo_surface_flush.argtypes=[C.c_void_p];CA.cairo_surface_destroy.argtypes=[C.c_void_p];CA.cairo_destroy.argtypes=[C.c_void_p];G.g_object_unref.argtypes=[C.c_void_p]

def fmt(v):return f'{v:.3f}'.rstrip('0').rstrip('.') or '0'
def trace(mask,tolerance=.15,alphamax=1):
 mask=np.asarray(mask,dtype=np.uint8);h,w=mask.shape
 bits=C.sizeof(C.c_ulong)*8;dy=(w+bits-1)//bits
 padded=np.pad(mask,((0,0),(0,dy*bits-w)))
 data=np.packbits(padded,axis=1,bitorder='big').copy().view('>u8').astype(np.uint64).reshape(-1)
 words=(C.c_ulong*len(data))(*data);bm=Bitmap(w,h,dy,words)
 param=P.potrace_param_default();settings=C.cast(param,C.POINTER(Params)).contents
 settings.turdsize=0;settings.alphamax=alphamax;settings.opticurve=1;settings.opttolerance=tolerance
 state=P.potrace_trace(param,C.byref(bm))
 if not state or state.contents.status!=0:raise RuntimeError('Potrace could not trace source mask')
 commands=[];ptr=state.contents.plist;segments=0
 while ptr:
  path=ptr.contents;curve=path.curve;n=curve.n
  if n:
   end=curve.c[n-1][2];commands.append(f'M{fmt(end.x)} {fmt(end.y)}')
   for i in range(n):
    a,b,c=curve.c[i]
    if curve.tag[i]==2:commands.append(f'L{fmt(b.x)} {fmt(b.y)} {fmt(c.x)} {fmt(c.y)}')
    else:commands.append(f'C{fmt(a.x)} {fmt(a.y)} {fmt(b.x)} {fmt(b.y)} {fmt(c.x)} {fmt(c.y)}')
   commands.append('Z');segments+=n
  ptr=path.next
 P.potrace_state_free(state);P.potrace_param_free(param)
 return ''.join(commands),segments

def render(svg,w,h):
 raw=svg.encode();buf=C.create_string_buffer(raw);handle=R.rsvg_handle_new_from_data(buf,len(raw),None)
 if not handle:raise RuntimeError('librsvg rejected reconstructed SVG')
 surface=CA.cairo_image_surface_create(0,w,h);ctx=CA.cairo_create(surface)
 if not R.rsvg_handle_render_cairo(handle,ctx):raise RuntimeError('librsvg failed to render SVG')
 CA.cairo_surface_flush(surface);ptr=CA.cairo_image_surface_get_data(surface)
 a=np.ctypeslib.as_array(ptr,shape=(h*w*4,)).reshape(h,w,4).copy().astype(np.float64)/255
 a=a[:,:,[2,1,0,3]]
 CA.cairo_destroy(ctx);CA.cairo_surface_destroy(surface);G.g_object_unref(handle)
 return a

def metrics(svg,im):
 w,h=im.size;source=np.array(im.convert('RGBA'),dtype=float)/255;source[:,:,:3]*=source[:,:,3:4]
 vec=render(svg,w,h);delta=vec-source;sa=source[:,:,3];va=vec[:,:,3]
 union=np.count_nonzero((sa>=.5)|(va>=.5));intersection=np.count_nonzero((sa>=.5)&(va>=.5))
 return {'premultipliedRgbaRmse':round(float(np.sqrt(np.mean(delta**2))),6),'alphaRmse':round(float(np.sqrt(np.mean((sa-va)**2))),6),'silhouetteIoU':round(intersection/union if union else 1,6),'maxAbsoluteError':round(float(np.max(np.abs(delta))),6),'comparison':'librsvg rasterization at original sprite dimensions; premultiplied sRGB RGBA; alpha silhouette threshold 0.5'}

def svg_document(w,h,body):
 return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" preserveAspectRatio="none"><g id="icon">{body}</g></svg>'

def vectorize(im,colors=24):
 im=im.convert('RGBA');w,h=im.size;arr=np.array(im);visible=arr[:,:,3]>0
 if not visible.any():return svg_document(w,h,''),{'method':'empty-source','paths':0,'segments':0}
 # Palette tracing retains native RGBA; it never supplies project accent colors.
 # Antialias edges are reconstructed as smooth paths rather than pixel squares.
 opaque=arr[:,:,3]>=max(1,int(arr[:,:,3].max())//2)
 rgb=arr[:,:,:3][opaque]
 span=np.quantile(rgb,.98,axis=0)-np.quantile(rgb,.02,axis=0) if len(rgb) else [0,0,0]
 if max(span)<10:
  fill=np.median(rgb,axis=0).round().astype(int);alpha=int(np.median(arr[:,:,3][opaque]));path,segments=trace(arr[:,:,3]>=max(1,alpha*.5))
  body=f'<path fill="#{fill[0]:02x}{fill[1]:02x}{fill[2]:02x}" fill-opacity="{fmt(alpha/255)}" fill-rule="evenodd" d="{path}"/>'
  return svg_document(w,h,body),{'method':'single-color-alpha-contour','paths':1,'segments':segments,'paletteSize':1}
 # Quantize source RGBA into true layered vector paths. This deliberately keeps
 # artwork classification and measured error visible in the catalog.
 quant=im.quantize(colors=colors,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE)
 labels=np.array(quant);palette=quant.convert('RGBA');pal={int(i):tuple(np.array(palette)[labels==i][0]) for i in np.unique(labels)}
 layers=[];segments=0
 # Draw disjoint masks; each includes its own original alpha. Higher-resolution
 # native AA is supplied by SVG rendering, not raster embedded in the SVG.
 for i,rgba in sorted(pal.items(),key=lambda x:(x[1][3],sum(x[1][:3]))):
  r,g,b,a=rgba
  if a<8:continue
  path,n=trace(labels==i);segments+=n
  if path:layers.append(f'<path fill="#{r:02x}{g:02x}{b:02x}" fill-opacity="{fmt(a/255)}" fill-rule="evenodd" d="{path}"/>')
 return svg_document(w,h,''.join(layers)),{'method':'rgba-palette-contour-trace','paths':len(layers),'segments':segments,'paletteSize':len(pal)}

if __name__=='__main__':
 import sys
 im=Image.open(sys.argv[1]);svg,rec=vectorize(im);Path(sys.argv[2]).write_text(svg);print(json.dumps({**rec,**metrics(svg,im)},indent=2))
