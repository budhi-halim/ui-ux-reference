/** Mathematical reconstruction of capsule geometry from owning source measures.
 * Sprite raster antialias edges are not authoring vertices. Circle centers are
 * shared with endpoint nodes, so raster rounding cannot introduce a radial wedge.
 * This is an explicit reconstruction regularization, not a new source constant. */
export function capsulePath(leftCenter,rightCenter,centerY,radius){
 if(![leftCenter,rightCenter,centerY,radius].every(Number.isFinite)||radius<=0||leftCenter>rightCenter)throw new TypeError('Invalid capsule geometry');
 return `M${leftCenter} ${centerY-radius}H${rightCenter}A${radius} ${radius} 0 0 1 ${rightCenter} ${centerY+radius}H${leftCenter}A${radius} ${radius} 0 0 1 ${leftCenter} ${centerY-radius}Z`;
}
const SOURCE=Object.freeze({
 gear:{width:420*.8823529481887817,height:68*.8823529481887817,endpoints:[-155,155],radius:67.1931270807105*.8823529481887817/2,fill:'#f5f5f5',alpha:.8},
 compact:{width:284,height:64,endpoints:[-109,107],radius:59.990491598727026/2,fill:'#fff',alpha:1},
 endpoints:{width:312,height:64,endpoints:[-121.19999694824219,121.19987487792969],radius:67.1931270807105*64/68/2,fill:'#f5f5f5',alpha:.8},
 exchange:{width:312,height:68,endpoints:[-121.19999694824219,121.19987487792969],radius:67.1931270807105/2,fill:'#f5f5f5',alpha:.8}
});
export function quantityCapsuleGeometry(variant='gear'){
 const source=SOURCE[variant]||SOURCE.gear;
 return {...source,centers:source.endpoints.map(x=>source.width/2+x),centerY:source.height/2};
}
export function quantityCapsuleMarkup(variant='gear'){
 const g=quantityCapsuleGeometry(variant),path=capsulePath(...g.centers,g.centerY,g.radius);
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${g.width}" height="${g.height}" viewBox="0 0 ${g.width} ${g.height}" aria-hidden="true"><path d="${path}" fill="${g.fill}" fill-opacity="${g.alpha}"/></svg>`;
}
