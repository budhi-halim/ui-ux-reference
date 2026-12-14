import argparse
import json
import math
from pathlib import Path

parser=argparse.ArgumentParser(description='Regenerate original Endfield source contracts with owning-source corrections.')
parser.add_argument('--source-root',type=Path,required=True,help='Root of supplied decoded source evidence')
parser.add_argument('--reference',type=Path,default=Path(__file__).resolve().parents[1]/'dist/reference',help='Folder containing the precision evidenceJSON files')
parser.add_argument('--output',type=Path,required=True,help='Strict source-contracts.json output file')
args=parser.parse_args()
ROOT=args.source_root.resolve()
REFERENCE=args.reference.resolve()
OUT = ROOT / 'codex-reference'
OUT.mkdir(exist_ok=True)
LUA = 'analysis_part1/lua/decoded/Data/LuaScripts/'

def read(p):
    return json.loads((ROOT / p).read_text())

def hierarchy(file):
    rows = read(file)
    objects = {x['path_id']: x for x in rows}
    transforms = {x['data']['m_GameObject']['m_PathID']: x for x in rows if x['type'] in ['RectTransform', 'Transform']}
    memo = {}
    def path(x):
        if x['path_id'] in memo: return memo[x['path_id']]
        d=x['data']
        g=x if x['type']=='GameObject' else objects.get(d.get('m_GameObject',{}).get('m_PathID'))
        if not g: return ''
        t=transforms.get(g['path_id'])
        parent=objects.get(t['data'].get('m_Father',{}).get('m_PathID')) if t else None
        v=(path(parent)+'/' if parent else '')+g['data'].get('m_Name','')
        memo[x['path_id']]=v
        return v
    return rows,path

files=[
 'analysis_part1/prefabs/equiptechpanel.json',
 'analysis_part1/prefabs/equipenhanceresultpanel.json',
 'analysis_part1/prefabs/manualcraftpopupspanel.json',
 'analysis_part1/prefabs/commonitemtoastpanel.json',
 'checkpoint/lua_analysis/prefabs/commontoastpanel.json',
 'checkpoint/lua_analysis/prefabs/commonhudtoastpanel.json',
 'checkpoint/lua_analysis/prefabs/commonhovertippanel.json',
 'number_fidelity/decoded_popups/commonpopuppanel.json',
 'number_fidelity/decoded_popups/shopitempopuppanel.json',
]
clips=read('checkpoint/unity_decode/animations/focus_curves.json')
by_object={c['object_id']:c for c in clips}
by_name={c['name']:c for c in clips}
bindings=[]
configs=[]
geometry=[]
fields={0:'boolValue',1:'intValue',2:'floatValue',3:'stringValue',4:'vector2Value',5:'vector3Value',6:'colorValue',7:'luaValue',8:'gameObjectValue',9:'rectTransformValue',10:'curveValue',11:'layerMaskValue',12:'vector4Value'}
craft='EquipTechPanel/Main/Content/RightProduceNode/AnimationNode/BottomNode/MakeNode/'
geo_paths=[craft+'NumberSelector'+s for s in ['', '/BG','/ReduceButton','/AddButton','/ReduceButton/Icon','/AddButton/Icon','/NumberText','/MinButton','/MaxButton']]
geo_paths += [craft+'BtnMake'+s for s in ['', '/Root/Icon','/Root/ContentLayout/DecoLine','/Root/ContentLayout/Text','/Root/NormalBG','/Root/DecoOutline']]
for file in files:
    rows,path=hierarchy(file)
    for x in rows:
        d=x['data']; p=path(x)
        for k,v in d.items():
            if (k.startswith('_animation') or k=='m_Animation') and isinstance(v,dict) and v.get('m_PathID') in by_object:
                c=by_object[v['m_PathID']]
                bindings.append({'prefab':file,'nodePath':p,'wrapperObjectId':str(x['path_id']),'field':k,'clip':c['name'],'clipObjectId':str(c['object_id']),'targetId':c['target_id']})
        for conf in d.get('itemList',[]):
            if 'name' in conf and 'valueType' in conf:
                if conf['name'] in ['MAX_TOAST_COUNT','SHOW_DURATION','SHOW_TOAST_DURATION','IS_NEW_TOAST_REFRESH_TIMER','IS_MAIN_HUD_TOAST','SHOW_TOAST_TIME','MAX_IN_SCREEN_TOAST_COUNT','BETWEEN_TOAST_DURATION','PANEL_EXIT_WAIT_DURATION','RARITY_LIGHT_COLOR_ALPHA','DEFAULT_OFFSET_X','FADE_DURATION','MAX_BUY_COUNT','USE_SLIDER','NUMBER_USE_X']:
                    configs.append({'prefab':file,'nodePath':p,'objectId':str(x['path_id']),'name':conf['name'],'value':conf.get(fields.get(conf['valueType'],'floatValue'))})
        if p in geo_paths and x['type'] in ['RectTransform','MonoBehaviour','GameObject']:
            keys=['m_AnchoredPosition','m_SizeDelta','m_LocalScale','m_Pivot','m_AnchorMin','m_AnchorMax','m_IsActive','m_Color','m_fontColor','m_fontSize','m_Sprite']
            vals={k:d[k] for k in keys if k in d}
            if vals:geometry.append({'prefab':file,'nodePath':p,'objectId':str(x['path_id']),'type':x['type'],'values':vals})

clip_names={
'common_toggle_to_left','common_toggle_to_right','common_toggle_to_left01','common_toggle_to_right01',
'common_hover_tip_in','common_hover_tip_out','commonpopuo_in','commonpopuo_out','shopitempopup_newin','shopitempopup_newout',
'manualcraftpopups_in','manualcraftpopups_out','equiptech_in_part_1','equiptech_content_left_in','equiptech_content_right_in','equiptech_top_in',
'common_toast_panel_in','common_toast_panel_out','common_item_toast_in','systemtoast_in','equipenhanceresult_in02',
'commontoast_in','commontoast_out','mailtoast_in','mailtoast_out','itembig_selectedbg_in','itembig_selectedbg_loop',
}
# Add directly bound clips from the feedback and popup families, not arbitrary names.
for b in bindings:
    if any(t in b['prefab'] for t in ['commontoastpanel','commonhudtoastpanel','commonhovertippanel','commonitemtoastpanel','commonpopuppanel','shopitempopuppanel']):
        clip_names.add(b['clip'])
contract_clips={}
for name in sorted(clip_names):
    if name not in by_name:continue
    c=by_name[name]
    contract_clips[name]={
      'objectId':str(c['object_id']),'targetId':c['target_id'],'sampleRate':c['sample_rate'],
      'lastAuthoredKeySeconds':c['last_authored_key_seconds'],
      'source': 'checkpoint/unity_decode/animations/'+c['full_parse_file'],
      'assetPaths':c['asset_paths'],
      'bindings':[b for b in bindings if b['clip']==name],
      'explicitLuaReference':LUA+'UI/Widgets/CommonToggle.lua' if name.startswith('common_toggle_') else None,
      'curves':c['curves'],
    }

contracts={
 'schemaVersion':1,
 'title':'Endfield source contracts',
 'verified':'source',
 'units':{'geometry':'Unity reference-canvas units; browser CSS scaling is an adaptation','time':'milliseconds in normalized contracts; seconds in extracted Unity curves','color':'serialized source channel values; do not claim calibrated display nits'},
 'scopeNotes':[
   'Recovered bindings and Lua logic are native evidence. Browser responsive geometry, keyboard/ARIA semantics and HDR output are implementation adaptations.',
   'Last authored clip key is not automatically an entry duration or a controller callback time. Inspect per-track keyframes and the calling wrapper.',
   'Use exact prefab/controller bindings; similarly named assets can belong to another family.',
   'The ERP theme substitutes the main yellow accent with peach/pink; semantic rarity and status colors are separate source contracts.',
   'No HDR/WebGPU values in this file are claimed as game source. HDR output and gamut mapping require a separate browser implementation.'
 ],
 'quantity':{
   'source':LUA+'UI/Widgets/NumberSelector.lua',
   'defaultMin':1,'defaultMax':'math.maxinteger','initialButtonStep':1,
   'changeGearEveryRepeats':3,
   'holdGears':[
    {'repeats':[1,3],'intervalMs':500,'amount':10,'preserveRemainder':False},
    {'repeats':[4,6],'intervalMs':500,'amount':100,'preserveRemainder':True},
    {'repeats':[7,9],'intervalMs':500,'amount':500,'preserveRemainder':True},
    {'repeats':[10,12],'intervalMs':500,'amount':1000,'preserveRemainder':True},
    {'repeats':[13,None],'intervalMs':250,'amount':1000,'preserveRemainder':True}],
   'incrementFormula':'nextStep=(floor(value/amount)+1)*amount; next=preserveRemainder ? value%amount+nextStep : nextStep; clamp to max',
   'decrementFormula':'divisor=preserveRemainder ? floor(value/amount)-1 : ceil(value/amount)-1; next=preserveRemainder ? value%amount+divisor*amount : divisor*amount; clamp to min',
   'cancelHoldOn':['press end','button no longer interactable','input group disabled'],
   'sliderSetWithoutNotify':True,'optionalNumberPrefix':'×','optionalRemaining':'remainingCount-currentNumber',
   'craft':{'root':[400,105],'endButton':[60,60],'endButtonCenterX':[-93.5,93.5],'background':[281.6000061,68],'backgroundLocalScale':0.8823529482,'minusGlyph':[28,4],'plusGlyph':[28,28],'glyphAnchoredPosition':[0,0],'glyphPivot':[0.5,0.5],'useSlider':False,'minMaxButtonsActive':False},
   'buttonAnimator':{'objectId':'6552666432251093382','asset':'f_white_commom_btn.controller','normal':{'backgroundRgb':1,'backgroundAlpha':1,'iconRgb':0.2666666806,'iconAlpha':1,'fixedBlendMs':100},'highlighted':{'durationMs':83.3333358,'backgroundRgbFrom':1,'backgroundRgbTo':0.6000000238,'iconRgbFrom':0.2666666806,'iconRgbTo':1},'pressed':{'backgroundRgb':0.4784313738,'iconRgb':0.2666666806,'fixedBlendMs':100},'disabled':{'backgroundRgb':0.6470588446,'backgroundAlpha':0.3000000119,'iconRgb':1,'iconAlpha':0.200000003,'fixedBlendMs':0},'translation':False,'scaleAnimation':False},
 },
 'capsule':{'referencePrefab':craft+'BtnMake','root':[402,96],'suffixRect':[52,52],'suffixPosition':[-53.5,4],'suffixVisibleMask':[44,44],'labelFontSize':30,'connectorRect':[161.98999,10],'connectorPosition':[131.995,-44],'order':['connector with terminal dots','label','circular suffix'],'suffixes':{'craft':'icon_suffix_confirm','purchaseAndCommonConfirm':'icon_suffix_interactive','cancel':'icon_suffix_cancel'},'sourcePalette':{'icon':'#444444','normalBackground':'#f2f1ef','outline':'#3f3f44','outlineAlpha':0.501960813999176}},
 'toggle':{'source':LUA+'UI/Widgets/CommonToggle.lua','onSide':'left','offSide':'right','defaultFamily':'common_toggle_to_left / common_toggle_to_right','lightFamily':'common_toggle_to_left01 / common_toggle_to_right01','selectedBackgroundDurationMs':200,'darkTextDurationMs':83.333333,'lightIncomingTextDelayMs':100,'lightIncomingTextDurationMs':100,'silentInitSamplesFinalFrame':True,'groupSelectionDuration':'TWEEN_BG_DURATION is prefab-specific; not inferred'},
 'hover':{'source':LUA+'UI/Panels/CommonHoverTip/CommonHoverTipCtrl.lua','itemDelayMs':300,'delayProvidedByCaller':True,'entryMs':333.3333433,'exitMs':333.3333433,'animation':'alpha only','defaultPreference':'RightTop','defaultCursorOffsetXCanvas':40,'skipTouch':True,'hideCancelsPendingDelay':True,'ownerInvalidation':'hide immediately without out animation','rarityLine':'item rarity or explicit rarity; hidden if neither','placement':'follows cursor if visible at show time, otherwise supplied target while owner remains valid'},
 'feedback':{
   'commonToast':{'maxVisible':5,'lifetimeMs':2500,'lifetimeIncludesEntry':True,'pending':'FIFO','duplicateKey':'processed display text','duplicateAction':'remove visible instance, clear timer/tween, recycle and append as newest with fresh lifetime','admitAfter':'out animation callback','entryScaleXMs':250,'exitScaleXMs':166.666667,'labelEntryPulseMs':[[216.666667,0],[233.333333,1],[250,0],[266.666667,1]],'labelExitPulseMs':[[0,1],[16.666667,0],[33.333333,1],[50,0]]},
   'hudToast':{'channels':['mail','special','battleWarning'],'mailLifetimeMs':4000,'specialLifetimeMs':5000,'battleWarningLifetimeMs':10000,'mainHudGate':True,'mailRefreshTimer':False,'specialRefreshTimer':True,'battleWarningRefreshTimer':True,'mailClick':'hide toast then open Mail phase','mailEntryScaleXMs':250},
   'systemToast':{'lifecycleMs':3000,'tracks':{'scaleX':[[0,0],[250,1],[2916.666667,1],[3000,0]],'scaleY':[[0,0.1],[250,0.1],[333.333333,1],[2833.333333,1],[2916.666667,0.1]]},'refreshTimer':True},
   'acquisition':{'maxVisible':5,'lifetimeMs':2500,'betweenRowsMs':100,'emptyBeforeGroupExitMs':500,'rowEntryMs':333.333333,'rowEntryX':[-25,20],'headingEntryMs':666.666687,'groupExitMs':216.666669,'waiting':'MinHeap','priorityExpression':'math.min(Const.MAX_ITEM_RARITY-itemData.rarity,1)','mergeSameItemOnlyWhen':'common item toast display is disabled and matching waiting item exists','expiryAction':'list.ScrollToIndex(scrollIndex)','rarityLightMinimum':6,'optionalCache':'accumulate net item deltas and emit positive total on release'},
   'newItem':{'maxPlaying':1,'pending':'FIFO','types':['Normal item','StoryItem','PRTSInvest','Domain','Music'],'nextAdmission':'current specialized animation completion','interruption':'clear all specialized animations and current card'}
 },
 'motion':{
   'easing':{'alpha':'cubic-bezier(0.3333333333,0,0.6666666667,1)','panePosition':'cubic-bezier(0.3333333333,0,0,1)','popupWidth':'cubic-bezier(1,0,0.6666666667,1)'},
   'equipTechEntry':{'boundClip':'equiptech_in_part_1','readablePaneTravelMs':416.666657,'topOffsetYCanvas':80,'leftOffsetXCanvas':-200,'rightOffsetXCanvas':226,'middleFadeMs':83.333336,'topContentFadeMs':166.666672,'wholeReadablePlaneDiagonal':False,'localLeftOffsetXCanvas':-80,'localRightOffsetXCanvas':35},
   'confirmation':{'boundEntry':'commonpopuo_in','boundExit':'commonpopuo_out','entryMs':416.666657,'backgroundPivot':[1,0.5],'widthDelta':[-1920,428],'backgroundWidthMs':200,'maskAlpha':[0,0.5],'maskEntryMs':166.666667,'contentStartMs':200,'contentEndMs':416.666657,'buttonOffsetXCanvas':[10,0],'textPulseMs':[[233.333333,0],[250,1],[266.666667,0],[283.333333,1]],'exitMs':166.666667,'wholeRootScale':False,'wholeRootVerticalMove':False},
   'purchase':{'boundEntry':'shopitempopup_newin','boundExit':'shopitempopup_newout','entryMs':416.666657,'backgroundPivot':[1,0.5],'backgroundWidth':[164.3866,1696],'backgroundWidthMs':200,'backgroundAlphaEndMs':83.333333,'maskAlpha':[0,0.7],'maskEntryMs':166.666667,'contentStartMs':166.666667,'contentEndMs':416.666657,'contentOffsetXCanvas':[10,0],'backgroundAndContent':'sibling planes','exitMs':133.333333,'exitContentEndMs':33.333333,'exitBackgroundAlphaStartMs':100},
   'manualCraft':{'boundEntry':'manualcraftpopups_in','boundExit':'manualcraftpopups_out','entryMs':500,'backgroundWidthDelta':[-1742,0],'backgroundWidthMs':200,'contentStartMs':166.666667,'contentEndMs':500,'contentOffsetXCanvas':[10,0],'selectPanelStartMs':250,'selectPanelEndMs':500,'exitMs':133.333333},
   'artificingResult':{'boundEntry':'equipenhanceresult_in02','lastAuthoredKeyMs':1750,'reanchorIntervalMs':[1050,1066.666667],'wholeSurfaceDismiss':True,'exitMs':166.666667}
 },
 'filter':{'draftCopiedAtOpen':True,'commitOnConfirm':True,'resetDraftOnly':True,'canGuardZeroResults':True,'selectedButtonShows':['selected names joined by /','selected tag count'],'resultCountHiddenWhen':['no callback','no tags','sort mode'],'sortOrderIndependentOfCriterion':True},
 'selection':{'itemCountDefaultFormat':'%s/%s','supportsNeedCountFirst':True,'countsMayBeInfinite':True,'selectingClosesHover':True,'selectionBgToggledSeparately':True,'emptyCellIsNotMissingQuantity':True,'lockStateIndependent':True,'newMarkerClearedByRead':True},
 'extractedConfigs':configs,
 'extractedGeometry':geometry,
 'clipContracts':contract_clips,
 'unresolved':['Universal checkbox geometry and motion are not established by CommonToggle segmented-switch contracts.','Native P3/HDR output is not established by these UI source files.']
}
contracts['capsule']['sourcePalette']['scope']='Serialized prefab tint; active Animator states can override these values.'
contracts['actionControllers']={}
for family,asset,target,obj in [('craft-button','white_btn01',17186,-5134658537234352715),('confirm','yellow_btn',17073,-1109943407507537305),('cancel','gray_btn_01',16858,-9157709773775377487)]:
    p=OUT/'audit-evidence'/(family+'-resolved.json')
    if p.exists():
        states=json.loads(p.read_text())
        for state in states:
            if 'id' in state:state['id']=str(state['id'])
        contracts['actionControllers'][family]={'asset':asset,'targetId':target,'controllerObjectId':str(obj),'source':str(p.relative_to(ROOT)),'resolvedStates':states,'note':'Only resolved paths which exist in the owning prefab should be applied; Selected clips are not automatically an active controller state.'}
for family,prefab,node,animator in [('craft-button','analysis_part1/prefabs/equiptechpanel.json',craft+'BtnMake',5035978831053275767),('confirm','number_fidelity/decoded_popups/commonpopuppanel.json','CommonPopUpPanel/Main/Content/BtnNode/ConfirmButton',8638229907366371014),('cancel','number_fidelity/decoded_popups/commonpopuppanel.json','CommonPopUpPanel/Main/Content/BtnNode/CancelButton',-4077223319392854330)]:
    if family in contracts['actionControllers']:contracts['actionControllers'][family]['prefabBinding']={'prefab':prefab,'nodePath':node,'animatorObjectId':str(animator)}
contracts['feedback']['commonToast']['nativePlacement']={'prefab':'checkpoint/lua_analysis/prefabs/commontoastpanel_pc.json','objectId':'3757385668396107579','nodePath':'CommonToastPanel_PC/Main/List','anchorMin':[0.5,1],'anchorMax':[0.5,1],'pivot':[0.5,1],'anchoredPosition':[0,-60],'sizeDelta':[1000,0]}
contracts['feedback']['acquisition']['nativePlacement']={'prefab':'analysis_part1/prefabs/commonitemtoastpanel.json','objectId':'6426486317102056636','nodePath':'CommonItemToastPanel/List','anchorMin':[0,0.5],'anchorMax':[0,0.5],'pivot':[0,1],'anchoredPosition':[2.75,-98.5],'sizeDelta':[600,160],'rowSize':[600,45],'note':'Relative to native runtime panel; browser viewport positions require coherent canvas scaling.'}
# Applied by build-source-contracts.py after retaining original raw extraction.
precision = json.loads((REFERENCE / 'precision-controls-evidence.json').read_text())
q = precision['quantity']['gear']
craft_contract = contracts['quantity']['craft']
craft_contract.update({
 'endButtonCenterX':q['endpoints'],
 'background':q['backgroundAuthored'],
 'backgroundLocalScale':q['backgroundLocalScale'],
 'backgroundRendered':q['backgroundRendered'],
 'endButtonBackgroundSizes':q['endpointBackgroundSizes'],
 'numberRect':q['numberRect'],'fontSize':q['fontSize'],'fontStyle':q['fontStyle'],'fontWeight':q['fontWeight'],
 'sourceState':'MobileAndPC','runtimeOverrideControllerObjectId':q['inputModeController'],
 'serializedControllerVariant':{'endButtonCenterX':[-93.5,93.5],'background':[281.6000061035156,68]},
 'evidence':'precision-controls-evidence.json#/quantity/gear',
})
contracts['quantity']['focus']={
 'visibleInputOutline':False,'visibleEndpointOutline':False,
 'nativeSelectedAnimation':'No extra outline graphic is authored for the connected NumberSelector selected state.',
 'keyboard':'DOM focus, accessible name, editable input and keyboard endpoint activation retained as browser adaptation.',
 'userInstruction':'No visible focus frame or individual plus/minus focus rings in this connected control.',
}
contracts['quantity']['shopSlider']={**precision['shopSlider'],'repeatProfile':'quantity.holdGears','runtimeSource':LUA+'UI/Panels/ShopDetail/ShopDetailCtrl.lua','evidence':'precision-controls-evidence.json#/shopSlider'}
contracts['quantity']['compact']={**precision['quantity']['compact'],'evidence':'precision-controls-evidence.json#/quantity/compact'}
contracts['quantity']['crate']={**precision['quantity']['endpoints'],'evidence':'precision-controls-evidence.json#/quantity/endpoints'}
contracts['quantity']['boldRendering']={'sourceFont':'Actual embedded HarmonyOS SansSCMedium, CSS400','nativeTMPStyle':1,'nativeSize':48,'browserTextStroke':precision['quantityBoldRecordingFit']['appliedNativeTextStroke'],'status':'Video-fitted browser estimate, not source shader radius','evidence':'precision-controls-evidence.json#/quantityBoldRecordingFit'}
contracts['quantity']['holdTimingNote']='Button press applies±1 immediately; first coarse repeat after500ms. The separate.3s longPress event adds no delay to NumberSelector._StartAutoChange. Shop uses the same hold profile.'

animation = precision['animation']
entrance,exitclip = animation['clips']
def track(c,path,attr):
 return next(v['curve']['m_Curve']for v in c['curves']if v['path']==path and v['attribute']==attr)
width=track(entrance,'Main/Bg/BgWhite','m_SizeDelta.x');mask=track(entrance,'Main/Bg/MaskBg','m_Color.a');fade=track(entrance,'Main/CenterNode','m_Alpha');pos=track(entrance,'Main/CenterNode','m_AnchoredPosition.x');bga=track(entrance,'Main/Bg/BgWhite','m_Alpha');outfade=track(exitclip,'Main/CenterNode','m_Alpha');outbga=track(exitclip,'Main/Bg/BgWhite','m_Alpha')
contracts['motion']['purchase']={
 'owner':'ShopDetailPanel','wrapperObjectId':animation['ownerWrapper'],'boundEntry':entrance['name'],'boundExit':exitclip['name'],
 'entryMs':animation['inDurationMs'],'backgroundPivot':[1,.5],
 'backgroundWidth':[width[0]['value'],width[-1]['value']],'backgroundWidthMs':width[-1]['time']*1000,
 'backgroundAlphaEndMs':bga[-1]['time']*1000,'maskAlpha':[mask[0]['value'],mask[-1]['value']],'maskEntryMs':mask[-1]['time']*1000,
 'contentStartMs':fade[0]['time']*1000,'contentEndMs':pos[-1]['time']*1000,'contentAlphaEndMs':fade[-1]['time']*1000,
 'contentOffsetXCanvas':[pos[0]['value'],pos[-1]['value']],'backgroundAndContent':'Sibling source planes; content does not scale with background width.',
 'wholeRootScale':False,'wholeRootVerticalMove':False,
 'exitMs':animation['outDurationMs'],'exitContentEndMs':outfade[-1]['time']*1000,'exitBackgroundAlphaStartMs':outbga[0]['time']*1000,
 'curveRule':'Use all per-track weighted tangents/weights below; zero endpoint slopes alone do not establish smoothstep.',
 'evidence':'precision-controls-evidence.json#/animation',
}
shop_file='precision_controls/shopdetailpanel.json'
for c,field in [(entrance,'_animationIn'),(exitclip,'_animationOut')]:
 binding={'prefab':shop_file,'nodePath':'ShopDetailPanel','wrapperObjectId':animation['ownerWrapper'],'field':field,'clip':c['name'],'clipObjectId':c['objectId'],'targetId':None}
 contracts['clipContracts'][c['name']]={
  'objectId':c['objectId'],'targetId':None,'sampleRate':c['sampleRate'],
  'lastAuthoredKeySeconds':max(k['time']for t in c['curves']for k in t['curve']['m_Curve']),
  'source':'precision-controls-evidence.json#/animation/clips','sourceSha256':c['sourceSha256'],
  'assetPaths':[],'bindings':[binding],'explicitLuaReference':LUA+'UI/Panels/ShopDetail/ShopDetailCtrl.lua',
  'curves':[{'kind':'m_FloatCurves','path':t['path'],'attribute':t['attribute'],'script':t['script'],'class_id':t['classID'],'keyframes':t['curve']['m_Curve']}for t in c['curves']],
 }
for old in ['shopitempopup_newin','shopitempopup_newout']:
 if old in contracts['clipContracts']:contracts['clipContracts'][old]['scope']='Authentic ShopItemPopUpPanel clip retained as a separate family. It is not the owning clip for ShopDetail purchase shown at11:23.'
for row in contracts['extractedGeometry']:
 if row['nodePath'].startswith(craft+'NumberSelector'):
  row['stateScope']='Raw serialized Controller/default data. MobileAndPC overrides are recorded in quantity.craft and precision-controls-evidence.json.'
rows,path=hierarchy(shop_file)
for o in rows:
 d=o['data'];p=path(o)
 for conf in d.get('itemList',[]):
  if conf.get('name')in ['USE_SLIDER','NUMBER_USE_X','MAX_BUY_COUNT']:
   contracts['extractedConfigs'].append({'prefab':shop_file,'nodePath':p,'objectId':str(o['path_id']),'name':conf['name'],'value':conf.get(fields.get(conf['valueType'],'floatValue'))})
for o in precision['sourceObjects']:
 if o['prefab']=='shop'and('/NumberSelector'in o['path']or'/BuyNode'in o['path']or o['path'].endswith('/BgWhite')):
  contracts['extractedGeometry'].append({'prefab':shop_file,'nodePath':o['path'],'objectId':o['objectId'],'type':o['type'],'values':o['values'],'evidence':'precision-controls-evidence.json#/sourceObjects'})
contracts['evidenceDifferences']=[{
 'id':'shop-held-repeat','video':'Supplied video11:23; part4local50.097233seconds',
 'videoObservation':'Discrete single increments in this recording are not evidence of an uninterrupted hold or a separate repeat cadence.',
 'sourceObservation':'ShopDetailCtrl initializes the shared NumberSelector. The same500/250ms coarse hold gears apply to Gear and Shop.',
 'status':'Resolved owning-family and hold-profile error. Previous180ms browser unit-repeat was removed.',
 'browserSpecimen':{'repeatProfile':'quantity.holdGears','verified':'owning source Lua; keyboard/DOM event translation is a browser adaptation'},
 'evidence':'precision-controls-evidence.json#/interaction',
}]
contracts['precisionEvidence']={
 'sourceHierarchy':'Owning prefab plus actual platform/runtime states first; supplied recording only for absent source detail. Mark every browser estimate.',
 'nativeCanvas':precision['nativeCanvas'],
 'controls':'precision-controls-evidence.json','transfer':'precision-transfer-evidence.json',
 'foundations':'precision-foundations-evidence.json','filter':'precision-filter-evidence.json',
 'information':'precision-information-evidence.json','navigation':'precision-navigation-evidence.json',
 'surfaces':'precision-surfaces-evidence.json','world':'precision-world-evidence.json',
 'scope':'Detailed precision records supersede earlier simplified normalized values when the owning family matches. Raw serialized records remain raw and preserve their original state scope.',
}
contracts['scopeNotes'].extend([
 'Native reference canvas is2400×1500; supplied recording2304×1440 gives.96 pixels per nativeunit. Inspector scale is external to source geometry.',
 'Platform/runtime UIState overrides must be applied before interpreting serialized RectTransforms. Gear±93.5 is the Controller variant, not MobileAndPC.',
 'Nonfinite Unity tangent values are serialized as strings Infinity/-Infinity/NaN to preserve meaning while keeping strict JSON.',
])


def strict_json(value):
    if isinstance(value,float)and not math.isfinite(value):return 'Infinity'if value>0 else'-Infinity'if value<0 else'NaN'
    if isinstance(value,list):return[strict_json(x)for x in value]
    if isinstance(value,dict):return{k:strict_json(v)for k,v in value.items()}
    return value
args.output.parent.mkdir(parents=True,exist_ok=True)
args.output.write_text(json.dumps(strict_json(contracts),ensure_ascii=False,indent=2,allow_nan=False))
print('Saved strict contracts:',len(contracts['clipContracts']),'clips;',len(contracts['extractedConfigs']),'config rows;',len(contracts['extractedGeometry']),'geometry rows')
