import test from 'node:test';
import assert from 'node:assert/strict';
import {placeSortMenu,compactSortLayout,nativeSelectorWidth,SORT_MENU_SOURCE} from '../dist/reference/sort-menu-geometry.js';

const bounds={left:10,top:10,right:1190,bottom:890,width:1180,height:880};
const anchor={left:240,right:800,top:420,bottom:483};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} ≠ ${b}`);
function contained(p,box=bounds){
 assert.ok(p.left>=box.left);assert.ok(p.top>=box.top);
 assert.ok(p.left+p.width<=box.right+1e-8);assert.ok(p.top+p.height<=box.bottom+1e-8);
}

test('up and down menus keep the live capsule at its original screen coordinates',()=>{
 const up=placeSortMenu(bounds,anchor,560,1,214,'up');
 const down=placeSortMenu(bounds,anchor,560,1,214,'down');
 assert.equal(up.direction,'above');assert.equal(down.direction,'below');
 for(const p of [up,down]){
  assert.equal(p.sheet,false);contained(p);
  close(p.top+p.controlTop*p.scale,anchor.top);
  close(p.left,anchor.left);close(p.width,anchor.right-anchor.left);
  close(p.viewportHeight,214);
 }
 // Source up and down are different owners, not a mirrored, detached panel.
 assert.ok(up.viewportTop<up.controlTop);
 assert.ok(down.viewportTop>63);
 close(up.top+up.height,anchor.bottom);close(down.top,anchor.top);
});

test('uniform mobile fitting retains capsule overlap without widening its trigger',()=>{
 const scale=44/63;
 const smallAnchor={left:30,right:310,top:330,bottom:374};
 const p=placeSortMenu(bounds,smallAnchor,280/scale,scale,214,'up');
 assert.equal(p.sheet,false);contained(p);
 close(p.top+p.controlTop*scale,smallAnchor.top);
 close(p.top+p.height,smallAnchor.bottom);
 close(p.width,280);
 close(p.viewportHeight*scale,214*scale);
});

test('automatic menus choose the side that fits while retaining source overlap',()=>{
 const high={...anchor,top:40,bottom:103};
 const low={...anchor,top:790,bottom:853};
 for(const [rect,direction] of [[high,'below'],[low,'above']]){
  const p=placeSortMenu(bounds,rect,560,1,214);
  assert.equal(p.direction,direction);assert.equal(p.sheet,false);contained(p);
  close(p.top+p.controlTop,rect.top);
 }
});

test('constrained menu reduces only its scroll viewport and remains connected',()=>{
 const box={left:10,top:10,right:790,bottom:410,width:780,height:400};
 const rect={left:100,right:660,top:230,bottom:293};
 const p=placeSortMenu(box,rect,560,1,600,'up');
 assert.equal(p.sheet,false);contained(p,box);
 close(p.top+p.controlTop,rect.top);
 assert.ok(p.viewportHeight>66);assert.ok(p.viewportHeight<600);
 close(p.top+p.height,rect.bottom);
});

test('a short owner uses its whole contained sheet, including the live capsule',()=>{
 const box={left:20,top:50,right:330,bottom:250,width:310,height:200};
 const rect={left:30,right:310,top:120,bottom:164};
 for(const requested of ['up','down']){
  const p=placeSortMenu(box,rect,280/(44/63),44/63,400,requested);
  assert.equal(p.sheet,true);assert.equal(p.requestedDirection,requested);contained(p,box);
  close(p.height,200);assert.ok(p.viewportHeight>0);
  assert.ok(p.controlTop>=0);assert.ok((p.controlTop+63)*p.scale<=p.height+1e-8);
 }
});

test('search and footer adaptations can require enough room for their first row',()=>{
 const box={left:10,top:10,right:790,bottom:510,width:780,height:500};
 const rect={left:100,right:660,top:240,bottom:303};
 const plain=placeSortMenu(box,rect,560,1,214,'down');
 const searchable=placeSortMenu(box,rect,560,1,400,'down',180);
 assert.equal(plain.sheet,false);assert.equal(searchable.sheet,true);
 contained(searchable,box);assert.ok(searchable.viewportHeight>=180);
});


test('compact ERP sort keeps44px height at320/393 layouts by shortening the center',()=>{
 const geometry={width:840+2/3,caption:268,arrow:22};
 // Available card content after the existing shell/card padding at these viewports.
 for(const available of [200,273]){
  const p=compactSortLayout(available,geometry);
  close(p.physicalWidth,available);close(p.physicalHeight,44);
  assert.ok(p.width<geometry.width);assert.ok(p.captionWidth>=0);
  close(p.criterionWidth+SORT_MENU_SOURCE.directionWidth,p.width);
  assert.ok(p.captionWidth+SORT_MENU_SOURCE.captionLeft+SORT_MENU_SOURCE.arrowRight+geometry.arrow<=p.criterionWidth+1e-8);
  const box={left:10,top:10,right:available+30,bottom:750,width:available+20,height:740};
  const rect={left:20,right:20+available,top:300,bottom:344};
  const menu=placeSortMenu(box,rect,p.width,p.scale,250,'down');
  contained(menu,box);close(menu.width,available);close(menu.top+menu.controlTop*p.scale,rect.top);
 }
});

test('wide compact controls keep source proportions and the native desktop width',()=>{
 const geometry={width:840+2/3,caption:268,arrow:22};
 const wide=compactSortLayout(1000,geometry);
 close(wide.scale,1);close(wide.width,geometry.width);close(wide.captionWidth,geometry.caption);close(wide.physicalHeight,63);
 const originalFit=compactSortLayout(700,geometry);
 close(originalFit.width,geometry.width);assert.ok(originalFit.physicalHeight>44);
});

test('extremely narrow compact owners remain contained without overlapping fixed source parts',()=>{
 const geometry={width:840+2/3,caption:268,arrow:22};
 const p=compactSortLayout(140,geometry);
 close(p.physicalWidth,140);assert.ok(p.physicalHeight<44);
 close(p.captionWidth,0);
 close(p.criterionWidth,SORT_MENU_SOURCE.captionLeft+SORT_MENU_SOURCE.arrowRight+geometry.arrow);
});

test('short native selector captions still leave room for option text and the selected check',()=>{
 const unit=44/63,rail=12,caption=23,option=27;
 const width=nativeSelectorWidth({unit,captionWidth:caption,captionInsets:98.5*unit,optionWidth:option,railWidth:rail});
 const reserves=(2*SORT_MENU_SOURCE.listInset+2*SORT_MENU_SOURCE.optionInset+SORT_MENU_SOURCE.optionLabelLeft+SORT_MENU_SOURCE.optionCheckRight+SORT_MENU_SOURCE.optionCheckSize+SORT_MENU_SOURCE.optionLabelCheckGap)*unit+rail;
 assert.ok(width-reserves>=option);
 assert.ok(width>caption+98.5*unit,'The caption-only width previously squeezed10/20 into two lines.');
 const rect={left:900-width,right:900,top:300,bottom:344};
 const popup=placeSortMenu(bounds,rect,width/unit,unit,214,'down');
 close(popup.left,rect.left);close(popup.width,width);contained(popup);
});

test('code-enabled search and multiple-selection footer contribute to the same native intrinsic width',()=>{
 const plain={unit:44/63,captionWidth:23,captionInsets:70,optionWidth:27,railWidth:12};
 const closed=nativeSelectorWidth(plain);
 const searchable=nativeSelectorWidth({...plain,searchWidth:220});
 const multiple=nativeSelectorWidth({...plain,searchWidth:220,footerWidth:280});
 assert.ok(searchable>=220+2*SORT_MENU_SOURCE.listInset*plain.unit);
 assert.ok(multiple>=280+2*SORT_MENU_SOURCE.listInset*plain.unit);
 assert.ok(closed<searchable);assert.ok(searchable<multiple);
 // Removing search leaves the real row requirement intact, rather than
 // restoring the insufficient collapsed-caption-only width.
 assert.equal(nativeSelectorWidth({...plain,searchWidth:0}),closed);
});

test('native selector width respects the larger caption or option owner at different source scales',()=>{
 for(const unit of [.5,44/63,1,2]){
  const captionWidth=300*unit,captionInsets=98.5*unit,optionWidth=140*unit;
  const width=nativeSelectorWidth({unit,captionWidth,captionInsets,optionWidth,railWidth:12});
  assert.ok(width>=captionWidth+captionInsets);
  assert.ok(width<captionWidth+captionInsets+1);
 }
});

test('native selector reserves the measured platform gutter without scaling it as a game dimension',()=>{
 const unit=44/63,option=25;
 const rowUnits=2*SORT_MENU_SOURCE.listInset+2*SORT_MENU_SOURCE.optionInset+SORT_MENU_SOURCE.optionLabelLeft+SORT_MENU_SOURCE.optionCheckRight+SORT_MENU_SOURCE.optionCheckSize+SORT_MENU_SOURCE.optionLabelCheckGap;
 const widths=[0,12,15,17].map(rail=>{
  const width=nativeSelectorWidth({unit,captionWidth:23,captionInsets:98.5*unit,optionWidth:option,railWidth:rail});
  assert.ok(width-rowUnits*unit-rail>=option,'Every label fits even when the platform gutter differs from the CSS token.');
  return width;
 });
 assert.equal(widths[2]-widths[1],3);
 assert.equal(widths[3]-widths[2],2);
});
