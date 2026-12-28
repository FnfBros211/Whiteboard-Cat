const MINOR_UNIT=24,SCREEN_HANDLE_PX=8,SVG_NS='http://www.w3.org/2000/svg';
    const EXTRA_PENCILS=[['White','#f8fafc'],['Sapphire','#bae6fd'],['Baby Blue','#bfdbfe'],['Wisteria','#e9d5ff'],['Baby Pink','#fbcfe8'],['Fawn','#fed7aa'],['Skin 1','#ffedd5'],['Sand','#fde68a'],['Sorbet','#fef9c3'],['Pistachio','#dcfce7'],['Eggshell','#d1fae5'],['Cloud','#e5e7eb'],['Sky','#7dd3fc'],['Periwinkle','#93c5fd'],['Lavender','#c4b5fd'],['Candy','#f9a8d4'],['Salmon','#fda4af'],['Skin 2','#fed7aa'],['Peach','#fdba74'],['Butter','#fef08a'],['Spring','#bef264'],['Teal','#5eead4'],['Silver','#cbd5e1'],['Azure','#38bdf8'],['Peacock','#60a5fa'],['Violet','#a78bfa'],['Flamingo','#f472b6'],['Rose','#fb7185'],['Skin 3','#f5cba7'],['Apricot','#fb923c'],['Lemon','#fde047'],['Lime','#a3e635'],['Emerald','#2dd4bf'],['Ash','#9ca3af'],['Turquoise','#06b6d4'],['Prussian','#1d4ed8'],['Grape','#8b5cf6'],['Hot Pink','#ec4899'],['Crimson','#ef4444'],['Skin 4','#e0ac69'],['Orange','#f97316'],['Banana','#facc15'],['Meadow','#84cc16'],['Leaf','#10b981'],['Charcoal','#4b5563'],['Steel','#0284c7'],['Ocean','#1e40af'],['Plum','#6d28d9'],['Cherry','#db2777'],['Mahogany','#b91c1c'],['Skin 5','#c68642'],['Bronze','#d97706'],['Mustard','#eab308'],['Pine','#65a30d'],['Jade','#059669'],['Black','#111827'],['Slate','#0369a1'],['Midnight','#1e3a8a'],['Aubergine','#4c1d95'],['Sangria','#9d174d'],['Merlot','#7f1d1d'],['Skin 6','#8d5524'],['Walnut','#92400e'],['Brass','#ca8a04'],['Pickle','#4d7c0f'],['Jungle','#047857']];
    const SIZE_TIERS=[{key:'finest',label:'Finest',gridRatio:.031,radius:1.5,pos:0},{key:'fine',label:'Fine',gridRatio:.062,radius:2.5,pos:25},{key:'medium',label:'Medium',gridRatio:.175,radius:4.5,pos:50},{key:'large',label:'Large',gridRatio:.41,radius:7.2,pos:75},{key:'largest',label:'Largest',gridRatio:.87,radius:10.5,pos:100}];
    const OPACITY_LEVELS=[1,.72,.48,.28];

    const appEl=document.getElementById('app'),undoBtn=document.getElementById('undo-btn'),redoSubmenu=document.getElementById('redo-submenu'),redoBtn=document.getElementById('redo-btn'),drawBtn=document.getElementById('draw-btn'),eraseBtn=document.getElementById('erase-btn'),moveBtn=document.getElementById('move-btn'),selectBtn=document.getElementById('select-btn'),optionsBtn=document.getElementById('options-btn'),optionsSubmenu=document.getElementById('options-submenu'),optDarkBtn=document.getElementById('opt-dark-btn'),optFullscreenBtn=document.getElementById('opt-fullscreen-btn'),picFileInput=document.getElementById('pic-file-input'),selectSubmenu=document.getElementById('select-submenu'),selectAddBtn=document.getElementById('select-add-btn'),selectTransformBtn=document.getElementById('select-transform-btn'),drawPencilBody=document.getElementById('draw-pencil-body'),drawPencilTip=document.getElementById('draw-pencil-tip'),drawSubmenu=document.getElementById('draw-submenu'),modeRow=document.getElementById('row-modes'),modeButtons=modeRow.querySelectorAll('.sub-btn[data-target-row]'),basicRow=document.getElementById('row-colors'),extraRow=document.getElementById('row-extra'),customRow=document.getElementById('row-custom'),customSelectColorBtn=document.getElementById('custom-select-color-btn'),customEditColorsBtn=document.getElementById('custom-edit-colors-btn'),customColorPicker=document.getElementById('custom-color-picker'),sizeRow=document.getElementById('row-size'),shapeRow=document.getElementById('row-shape'),snapToggleBtn=document.getElementById('snap-toggle-btn'),snapIconSvg=document.getElementById('snap-icon-svg'),slidersView=document.getElementById('size-sliders-view'),presetsModeBtn=document.getElementById('presets-mode-btn'),hSliderTrack=document.getElementById('h-slider-track'),hSliderFill=document.getElementById('h-slider-fill'),hSliderThumb=document.getElementById('h-slider-thumb'),tickItems=document.querySelectorAll('#size-ticks-labels .size-tick-item'),vSliderTrack=document.getElementById('v-slider-track'),vSliderFill=document.getElementById('v-slider-fill'),vSliderThumb=document.getElementById('v-slider-thumb'),strokePreviewPath=document.getElementById('stroke-preview-path'),detailRows=drawSubmenu.querySelectorAll('.submenu-row:not(#row-modes)'),board=document.getElementById('board'),minorPattern=document.getElementById('minor-grid'),majorPattern=document.getElementById('major-grid'),viewportGroup=document.getElementById('viewport-group'),itemsLayer=document.getElementById('items-layer'),textLayer=document.getElementById('text-layer'),selectionViewportGroup=document.getElementById('selection-viewport-group');
    const textModalBackdrop=document.getElementById('text-modal-backdrop'),textFontSelect=document.getElementById('text-font-select'),textAlignSelect=document.getElementById('text-align-select'),textInputArea=document.getElementById('text-input-area'),textCancelBtn=document.getElementById('text-cancel-btn'),textConfirmBtn=document.getElementById('text-confirm-btn');

    let currentColor='#28609c',currentSizePos=50,currentGridStrokeWidth=SIZE_TIERS[2].gridRatio*MINOR_UNIT,currentOpacity=1,currentShape='freehand',snapToGrid=true,darkModeEnabled=false,activeTool='draw';
    const selectedElements=new Set();
    let addSelectionMode=false,transformMode=false,activeLasso=null,activeSelectionDrag=null,activeHandleScale=null,activeRotate=null,currentSelectionBox=null,scale=1,tx=0,ty=0,rafId=null,activeDrawing=null,activeErasingPointerId=null,activeEraser=null,activePan=null;
    const strokeHistory=[],redoHistory=[];

    board.addEventListener('selectstart',(e)=>{if(!e.target?.closest?.('#text-modal'))e.preventDefault();});
    board.addEventListener('dragstart',(e)=>{e.preventDefault();});
    window.addEventListener('dragstart',(e)=>{if(e.target?.closest?.('#board'))e.preventDefault();},true);

    const lassoPathEl=document.createElementNS(SVG_NS,'path');
    lassoPathEl.setAttribute('fill','none');lassoPathEl.setAttribute('stroke','#111827');lassoPathEl.setAttribute('stroke-width','1.5');lassoPathEl.setAttribute('stroke-dasharray','5 4');lassoPathEl.setAttribute('stroke-linejoin','round');lassoPathEl.setAttribute('stroke-linecap','round');
    lassoPathEl.style.display='none';lassoPathEl.style.pointerEvents='none';viewportGroup.appendChild(lassoPathEl);

    const selectionHandlesGroup=document.createElementNS(SVG_NS,'g');
    selectionHandlesGroup.style.display='none';selectionHandlesGroup.style.pointerEvents='none';selectionViewportGroup.appendChild(selectionHandlesGroup);
    const handleRects=Array.from({length:8},()=>{const r=document.createElementNS(SVG_NS,'rect');r.setAttribute('fill','#c7d2fe');r.setAttribute('fill-opacity','0.85');r.setAttribute('stroke','#3b82f6');r.setAttribute('stroke-width','1');selectionHandlesGroup.appendChild(r);return r;});
    const rotateGroup=document.createElementNS(SVG_NS,'g');rotateGroup.style.display='none';
    const rotateStem=document.createElementNS(SVG_NS,'line');rotateStem.setAttribute('stroke','#15803d');rotateStem.setAttribute('stroke-width','1.4');rotateStem.setAttribute('stroke-dasharray','2 2');
    const rotateHitCircle=document.createElementNS(SVG_NS,'circle');rotateHitCircle.setAttribute('fill','#dcfce7');rotateHitCircle.setAttribute('fill-opacity','0.92');rotateHitCircle.setAttribute('stroke','#15803d');rotateHitCircle.setAttribute('stroke-width','1.5');
    const rotateArrowPath=document.createElementNS(SVG_NS,'path');rotateArrowPath.setAttribute('fill','none');rotateArrowPath.setAttribute('stroke','#15803d');rotateArrowPath.setAttribute('stroke-width','1.6');rotateArrowPath.setAttribute('stroke-linecap','round');
    const rotateArrowHead=document.createElementNS(SVG_NS,'polyline');rotateArrowHead.setAttribute('fill','none');rotateArrowHead.setAttribute('stroke','#15803d');rotateArrowHead.setAttribute('stroke-width','1.6');rotateArrowHead.setAttribute('stroke-linecap','round');rotateArrowHead.setAttribute('stroke-linejoin','round');
    rotateGroup.append(rotateStem,rotateHitCircle,rotateArrowPath,rotateArrowHead);selectionHandlesGroup.appendChild(rotateGroup);

    let currentRotateHandleCenter=null;
    function getSelectionHandleCenters(box){return [[box.x,box.y],[box.x+box.width/2,box.y],[box.x+box.width,box.y],[box.x,box.y+box.height/2],[box.x+box.width,box.y+box.height/2],[box.x,box.y+box.height],[box.x+box.width/2,box.y+box.height],[box.x+box.width,box.y+box.height]];}
    function hitTestSelectionHandle(wp){
      if(!currentSelectionBox||selectionHandlesGroup.style.display==='none')return -1;
      const ss=Math.max(.02,scale),half=(SCREEN_HANDLE_PX/ss)*.75,centers=getSelectionHandleCenters(currentSelectionBox);
      for(let i=0;i<centers.length;i++)if(Math.abs(wp.x-centers[i][0])<=half&&Math.abs(wp.y-centers[i][1])<=half)return i;
      return -1;
    }
    function hitTestRotateHandle(wp){
      if(!transformMode||!currentRotateHandleCenter||selectionHandlesGroup.style.display==='none')return false;
      return Math.hypot(wp.x-currentRotateHandleCenter.x,wp.y-currentRotateHandleCenter.y)<=14/Math.max(.02,scale);
    }

    function setOptionsSubmenuOpen(open){optionsSubmenu.classList.toggle('is-open',open);optionsBtn.classList.toggle('is-selected',open);optionsBtn.setAttribute('aria-pressed',String(open));optionsBtn.setAttribute('aria-expanded',String(open));}
    function syncAddSelectionButton(){selectAddBtn.classList.toggle('is-selected',addSelectionMode);selectAddBtn.setAttribute('aria-pressed',String(addSelectionMode));}
    function setAddSelectionMode(enabled){addSelectionMode=Boolean(enabled);syncAddSelectionButton();}

    function renderSnapIcon(locked){
      snapIconSvg.innerHTML=locked
        ?'<path d="M 20 5.5 A 3.8 3.8 0 0 0 16.2 4.5 H 10.3 A 3.8 3.8 0 0 0 6.5 8.3 V 14.2 A 3.8 3.8 0 0 0 10.3 18 H 15.8" fill="none" stroke="#4b5563" stroke-width="2" stroke-linecap="round"/><line x1="11" y1="4.5" x2="11" y2="18" stroke="#9ca3af" stroke-width="1.2"/><line x1="15.5" y1="4.5" x2="15.5" y2="18" stroke="#9ca3af" stroke-width="1.2"/><line x1="6.5" y1="9" x2="20" y2="9" stroke="#9ca3af" stroke-width="1.2"/><line x1="6.5" y1="13.5" x2="20" y2="13.5" stroke="#9ca3af" stroke-width="1.2"/><rect x="17" y="13.5" width="8.5" height="6.8" rx="1.2" fill="#d4d9e0" stroke="#4b5563" stroke-width="1.7"/><path d="M19 13.5 V11.5 A2.25 2.25 0 0 1 23.5 11.5 V13.5" fill="none" stroke="#4b5563" stroke-width="1.6"/>'
        :'<rect x="8.5" y="4.5" width="15" height="15" rx="3.8" fill="none" stroke="#4b5563" stroke-width="2"/><line x1="13.5" y1="4.5" x2="13.5" y2="19.5" stroke="#9ca3af" stroke-width="1.3"/><line x1="18.5" y1="4.5" x2="18.5" y2="19.5" stroke="#9ca3af" stroke-width="1.3"/><line x1="8.5" y1="9.5" x2="23.5" y2="9.5" stroke="#9ca3af" stroke-width="1.3"/><line x1="8.5" y1="14.5" x2="23.5" y2="14.5" stroke="#9ca3af" stroke-width="1.3"/>';
    }
    function setSnapEnabled(enabled){snapToGrid=Boolean(enabled);snapToggleBtn.classList.toggle('is-selected',snapToGrid);snapToggleBtn.setAttribute('aria-pressed',String(snapToGrid));renderSnapIcon(snapToGrid);}

    function interpolateGridRatio(pos){
      const c=Math.max(0,Math.min(100,Number(pos)));
      for(let i=0;i<SIZE_TIERS.length-1;i++){const a=SIZE_TIERS[i],b=SIZE_TIERS[i+1];if(c>=a.pos&&c<=b.pos)return a.gridRatio+(b.gridRatio-a.gridRatio)*((c-a.pos)/(b.pos-a.pos||1));}
      return SIZE_TIERS[SIZE_TIERS.length-1].gridRatio;
    }
    function posToGridStrokeWidth(pos){return interpolateGridRatio(pos)*MINOR_UNIT;}
    function updateSizePresetDotsColor(){sizeRow.querySelectorAll('.sub-btn[data-grid-stroke] circle').forEach((c)=>c.setAttribute('fill',currentColor));}
    function updateStrokePreview(){strokePreviewPath.setAttribute('stroke',currentColor);strokePreviewPath.setAttribute('stroke-width',String(currentGridStrokeWidth));strokePreviewPath.setAttribute('stroke-opacity',String(currentOpacity));updateSizePresetDotsColor();}

    function syncHorizontalSlider(pos){
      const c=Math.max(0,Math.min(100,Number(pos)));
      currentSizePos=c;currentGridStrokeWidth=posToGridStrokeWidth(c);
      hSliderTrack.setAttribute('aria-valuenow',String(Math.round(c)));
      hSliderFill.style.width=`${c}%`;hSliderThumb.style.left=`${c}%`;
      let closest=SIZE_TIERS[0],minDiff=Math.abs(c-closest.pos);
      SIZE_TIERS.forEach((t)=>{const d=Math.abs(c-t.pos);if(d<minDiff){minDiff=d;closest=t;}});
      tickItems.forEach((item)=>item.classList.toggle('is-active',minDiff<=12.5&&Number(item.dataset.pos)===closest.pos));
      updateStrokePreview();
    }
    function syncVerticalOpacitySlider(op){
      const c=Math.max(.05,Math.min(1,Number(op)));
      currentOpacity=c;const pct=Math.round(c*100);
      vSliderTrack.setAttribute('aria-valuenow',String(pct));
      vSliderFill.style.bottom='0%';vSliderFill.style.height=`${pct}%`;vSliderThumb.style.top=`${100-pct}%`;
      updateStrokePreview();
    }
    function setHorizontalFromClientX(cx){const r=hSliderTrack.getBoundingClientRect();if(r.width>0)syncHorizontalSlider(Math.max(0,Math.min(1,(cx-r.left)/r.width))*100);}
    function setVerticalOpacityFromClientY(cy){const r=vSliderTrack.getBoundingClientRect();if(r.height>0)syncVerticalOpacitySlider(.05+Math.max(0,Math.min(1,(r.bottom-cy)/r.height))*.95);}

    hSliderTrack.addEventListener('pointerdown',(e)=>{e.preventDefault();hSliderTrack.setPointerCapture(e.pointerId);setHorizontalFromClientX(e.clientX);});
    hSliderTrack.addEventListener('pointermove',(e)=>{if(hSliderTrack.hasPointerCapture(e.pointerId))setHorizontalFromClientX(e.clientX);});
    hSliderTrack.addEventListener('keydown',(e)=>{if(e.key==='ArrowRight'||e.key==='ArrowUp'){e.preventDefault();syncHorizontalSlider(currentSizePos+2);}else if(e.key==='ArrowLeft'||e.key==='ArrowDown'){e.preventDefault();syncHorizontalSlider(currentSizePos-2);}});
    vSliderTrack.addEventListener('pointerdown',(e)=>{e.preventDefault();vSliderTrack.setPointerCapture(e.pointerId);setVerticalOpacityFromClientY(e.clientY);});
    vSliderTrack.addEventListener('pointermove',(e)=>{if(vSliderTrack.hasPointerCapture(e.pointerId))setVerticalOpacityFromClientY(e.clientY);});
    vSliderTrack.addEventListener('keydown',(e)=>{if(e.key==='ArrowUp'||e.key==='ArrowRight'){e.preventDefault();syncVerticalOpacitySlider(currentOpacity+.05);}else if(e.key==='ArrowDown'||e.key==='ArrowLeft'){e.preventDefault();syncVerticalOpacitySlider(currentOpacity-.05);}});

    function showSizePresetsGrid(){slidersView.classList.remove('is-open');sizeRow.classList.add('is-open');}
    function showSizeSlidersView(){sizeRow.classList.remove('is-open');slidersView.classList.add('is-open');syncHorizontalSlider(currentSizePos);syncVerticalOpacitySlider(currentOpacity);}

    function createPencilSvg(hex){
      const svg=document.createElementNS(SVG_NS,'svg');svg.setAttribute('viewBox','0 0 32 24');svg.setAttribute('aria-hidden','true');
      const g=document.createElementNS(SVG_NS,'g');g.setAttribute('transform','translate(16, 12) rotate(135)');
      const body=document.createElementNS(SVG_NS,'path');body.setAttribute('d','M-11 -3.6 L5 -3.6 L11 0 L5 3.6 L-11 3.6 A2.2 2.2 0 0 1 -13.2 1.4 L-13.2 -1.4 A2.2 2.2 0 0 1 -11 -3.6 Z');body.setAttribute('fill',hex);body.setAttribute('stroke',hex);body.setAttribute('stroke-width','0.5');
      const collar=document.createElementNS(SVG_NS,'polygon');collar.setAttribute('points','5,-2.2 8.8,0 5,2.2');collar.setAttribute('fill','#d8dce2');
      const tip=document.createElementNS(SVG_NS,'polygon');tip.setAttribute('points','7.8,-0.8 11,0 7.8,0.8');tip.setAttribute('fill',hex);tip.setAttribute('stroke',hex);tip.setAttribute('stroke-width','0.4');
      g.append(body,collar,tip);svg.appendChild(g);return svg;
    }
    function createDotSvg(radius,opacity){
      const svg=document.createElementNS(SVG_NS,'svg');svg.setAttribute('viewBox','0 0 32 24');svg.setAttribute('aria-hidden','true');
      const c=document.createElementNS(SVG_NS,'circle');c.setAttribute('cx','16');c.setAttribute('cy','12');c.setAttribute('r',String(radius));c.setAttribute('fill',currentColor);c.setAttribute('fill-opacity',String(opacity));
      svg.appendChild(c);return svg;
    }
    function createSlidersSvg(){
      const svg=document.createElementNS(SVG_NS,'svg');svg.setAttribute('viewBox','0 0 32 24');svg.setAttribute('aria-hidden','true');
      svg.innerHTML='<line x1="7" y1="8.5" x2="25" y2="8.5" stroke="#111827" stroke-width="1.8" stroke-linecap="round"/><circle cx="19.5" cy="8.5" r="2.5" fill="#e7e9ed" stroke="#111827" stroke-width="1.8"/><line x1="7" y1="16.5" x2="25" y2="16.5" stroke="#111827" stroke-width="1.8" stroke-linecap="round"/><circle cx="12.5" cy="16.5" r="2.5" fill="#e7e9ed" stroke="#111827" stroke-width="1.8"/>';
      return svg;
    }

    EXTRA_PENCILS.forEach(([label,hex])=>{
      const btn=document.createElement('button');btn.type='button';btn.className='sub-btn';btn.dataset.value=label.toLowerCase().replace(/\s+/g,'-');btn.dataset.color=hex;btn.setAttribute('aria-pressed','false');
      const sp=document.createElement('span');sp.textContent=label;btn.append(createPencilSvg(hex),sp);extraRow.appendChild(btn);
    });

    const CUSTOM_SLOT_COUNT=36,customSlots=Array.from({length:CUSTOM_SLOT_COUNT},()=>null),customSlotButtons=[];
    let editCustomColorsMode=false;
    function renderCustomSlot(idx){
      const btn=customSlotButtons[idx];if(!btn)return;
      const hex=customSlots[idx];btn.innerHTML='';btn.classList.toggle('is-empty',!hex);btn.classList.toggle('is-editing-delete',editCustomColorsMode&&Boolean(hex));
      const sp=document.createElement('span');
      if(hex){btn.dataset.value=hex.toLowerCase();btn.dataset.color=hex;sp.textContent=hex.toUpperCase();btn.append(createPencilSvg(hex),sp);}
      else{delete btn.dataset.value;delete btn.dataset.color;btn.classList.remove('is-selected');btn.setAttribute('aria-pressed','false');sp.textContent='Empty';btn.append(createPencilSvg('#d1d5db'),sp);}
    }
    for(let i=0;i<CUSTOM_SLOT_COUNT;i++){const btn=document.createElement('button');btn.type='button';btn.className='sub-btn custom-slot-btn is-empty';btn.dataset.slotIndex=String(i);btn.setAttribute('aria-pressed','false');customRow.appendChild(btn);customSlotButtons.push(btn);renderCustomSlot(i);}
    function setEditCustomColorsMode(enabled){editCustomColorsMode=Boolean(enabled);customEditColorsBtn.classList.toggle('is-selected',editCustomColorsMode);customEditColorsBtn.setAttribute('aria-pressed',String(editCustomColorsMode));for(let i=0;i<CUSTOM_SLOT_COUNT;i++)renderCustomSlot(i);}
    function addCustomColorToNextSlot(rawHex){
      if(!rawHex)return;const hex=rawHex.toUpperCase(),emptyIdx=customSlots.findIndex((c)=>!c),targetIdx=emptyIdx>=0?emptyIdx:CUSTOM_SLOT_COUNT-1;
      customSlots[targetIdx]=hex;renderCustomSlot(targetIdx);clearRowSelection(basicRow);clearRowSelection(extraRow);clearRowSelection(customRow);
      customSlotButtons[targetIdx].classList.add('is-selected');customSlotButtons[targetIdx].setAttribute('aria-pressed','true');setDrawPencilColor(hex);
    }
    customSelectColorBtn.addEventListener('click',()=>{if(editCustomColorsMode)setEditCustomColorsMode(false);customColorPicker.value=currentColor.startsWith('#')&&currentColor.length===7?currentColor:'#28609c';customColorPicker.click();});
    customColorPicker.addEventListener('change',(e)=>{if(e.target.value){addCustomColorToNextSlot(e.target.value);setDrawSubmenuOpen(false);}});
    customEditColorsBtn.addEventListener('click',()=>setEditCustomColorsMode(!editCustomColorsMode));
    customRow.addEventListener('click',(e)=>{
      const btn=e.target.closest('.custom-slot-btn');if(!btn)return;
      const idx=Number(btn.dataset.slotIndex);if(!Number.isInteger(idx)||idx<0||idx>=CUSTOM_SLOT_COUNT)return;
      const hex=customSlots[idx];if(!hex)return;
      if(editCustomColorsMode){customSlots[idx]=null;renderCustomSlot(idx);return;}
      clearRowSelection(basicRow);clearRowSelection(extraRow);clearRowSelection(customRow);btn.classList.add('is-selected');btn.setAttribute('aria-pressed','true');setDrawPencilColor(hex);setDrawSubmenuOpen(false);
    });
    OPACITY_LEVELS.forEach((opacity,rowIdx)=>{
      const level=rowIdx+1;
      SIZE_TIERS.forEach((tier)=>{
        const isDef=level===1&&tier.key==='medium',gs=Number((tier.gridRatio*MINOR_UNIT).toFixed(2));
        const btn=document.createElement('button');btn.type='button';btn.className=isDef?'sub-btn is-selected':'sub-btn';btn.dataset.value=`${tier.key}-${level}`;btn.dataset.gridStroke=String(gs);btn.dataset.pos=String(tier.pos);btn.dataset.opacity=String(opacity);btn.setAttribute('aria-pressed',String(isDef));
        const sp=document.createElement('span');sp.textContent=`${tier.label} ${level}`;btn.append(createDotSvg(tier.radius,opacity),sp);sizeRow.appendChild(btn);
      });
      if(level===1){const sb=document.createElement('button');sb.type='button';sb.className='sub-btn';sb.dataset.value='sliders';sb.setAttribute('aria-pressed','false');const sp=document.createElement('span');sp.textContent='Sliders';sb.append(createSlidersSvg(),sp);sizeRow.appendChild(sb);}
      else{const spc=document.createElement('div');spc.className='sub-spacer';spc.setAttribute('aria-hidden','true');sizeRow.appendChild(spc);}
    });

    function clearRowSelection(row){row.querySelectorAll('.sub-btn').forEach((b)=>{b.classList.remove('is-selected');b.setAttribute('aria-pressed','false');});}
    function setDrawPencilColor(hex){if(!hex)return;currentColor=hex;drawPencilBody.setAttribute('fill',hex);drawPencilBody.setAttribute('stroke',hex);drawPencilTip.setAttribute('fill',hex);drawPencilTip.setAttribute('stroke',hex);updateStrokePreview();}

    function isDrawableShapeElement(el){return Boolean(el&&el.parentNode===viewportGroup&&el!==lassoPathEl&&el!==selectionHandlesGroup&&['path','line','circle','ellipse','rect','polygon'].includes(el.tagName));}
    function isImageItemElement(el){return Boolean(el&&el.parentNode===itemsLayer&&el.classList.contains('board-image-item'));}
    function isTextItemElement(el){return Boolean(el&&el.parentNode===textLayer&&el.classList.contains('board-text-item'));}
    function isBoardItemElement(el){return isImageItemElement(el)||isTextItemElement(el);}
    function isSelectableElement(el){return isDrawableShapeElement(el)||isBoardItemElement(el);}
    function getAllDrawableElements(){return Array.from(viewportGroup.children).filter(isDrawableShapeElement);}
    function getAllSelectableElements(){return [...Array.from(itemsLayer.children).filter(isImageItemElement),...getAllDrawableElements(),...Array.from(textLayer.children).filter(isTextItemElement)];}

    function getHtmlItemWorldRect(el){
      const x=parseFloat(el.dataset.worldX||el.style.left||'0')||0,y=parseFloat(el.dataset.worldY||el.style.top||'0')||0;
      const w=isTextItemElement(el)?(el.scrollWidth||el.offsetWidth||0):(el.offsetWidth||0);
      const h=isTextItemElement(el)?(el.scrollHeight||el.offsetHeight||0):(el.offsetHeight||0);
      return{x,y,width:w,height:h,right:x+w,bottom:y+h};
    }
    function setHtmlItemWorldPosition(el,x,y){el.dataset.worldX=String(x);el.dataset.worldY=String(y);el.style.left=`${x}px`;el.style.top=`${y}px`;}
    function buildBoardTextTransform(el,rotDeg,flippedX){
      const parts=[];
      if(rotDeg)parts.push(`rotate(${rotDeg}deg)`);
      if(flippedX)parts.push('scaleX(-1)');
      return parts.join(' ');
    }

    function isPointOnSegment(px,py,ax,ay,bx,by,eps=1e-4){
      if(Math.abs((bx-ax)*(py-ay)-(by-ay)*(px-ax))>eps*Math.max(1,Math.hypot(bx-ax,by-ay)))return false;
      const dot=(px-ax)*(bx-ax)+(py-ay)*(by-ay);if(dot<-eps)return false;
      return dot<=(bx-ax)*(bx-ax)+(by-ay)*(by-ay)+eps;
    }
    function isPointInPolygon(px,py,poly){
      if(!Array.isArray(poly)||poly.length<3)return false;
      let inside=false;
      for(let i=0,j=poly.length-1;i<poly.length;j=i++){
        const xi=poly[i].x,yi=poly[i].y,xj=poly[j].x,yj=poly[j].y;
        if(isPointOnSegment(px,py,xi,yi,xj,yj))return true;
        if(((yi>py)!==(yj>py))&&(px<((xj-xi)*(py-yi))/((yj-yi)||1e-9)+xi))inside=!inside;
      }
      return inside;
    }
    function sampleSegmentPoints(a,b,steps=8){const pts=[];for(let i=0;i<=steps;i++){const t=i/steps;pts.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});}return pts;}
    function sampleShapePoints(el){
      const pts=[],tag=el.tagName;
      if(tag==='line')pts.push(...sampleSegmentPoints({x:Number(el.getAttribute('x1'))||0,y:Number(el.getAttribute('y1'))||0},{x:Number(el.getAttribute('x2'))||0,y:Number(el.getAttribute('y2'))||0},16));
      else if(tag==='circle'){const cx=Number(el.getAttribute('cx'))||0,cy=Number(el.getAttribute('cy'))||0,r=Math.max(0,Number(el.getAttribute('r'))||0);for(let i=0;i<36;i++){const th=(i*2*Math.PI)/36;pts.push({x:cx+Math.cos(th)*r,y:cy+Math.sin(th)*r});}}
      else if(tag==='ellipse'){const cx=Number(el.getAttribute('cx'))||0,cy=Number(el.getAttribute('cy'))||0,rx=Math.max(0,Number(el.getAttribute('rx'))||0),ry=Math.max(0,Number(el.getAttribute('ry'))||0);for(let i=0;i<36;i++){const th=(i*2*Math.PI)/36;pts.push({x:cx+Math.cos(th)*rx,y:cy+Math.sin(th)*ry});}}
      else if(tag==='rect'){const x=Number(el.getAttribute('x'))||0,y=Number(el.getAttribute('y'))||0,w=Math.max(0,Number(el.getAttribute('width'))||0),h=Math.max(0,Number(el.getAttribute('height'))||0),c=[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];for(let i=0;i<4;i++)pts.push(...sampleSegmentPoints(c[i],c[(i+1)%4],8));}
      else if(tag==='polygon'){const verts=(el.getAttribute('points')||'').trim().split(/\s+/).map((p)=>{const[sx,sy]=p.split(',').map(Number);return Number.isFinite(sx)&&Number.isFinite(sy)?{x:sx,y:sy}:null;}).filter(Boolean);for(let i=0;i<verts.length;i++)pts.push(...sampleSegmentPoints(verts[i],verts[(i+1)%verts.length],8));}
      else if(tag==='path'&&typeof el.getTotalLength==='function'&&typeof el.getPointAtLength==='function'){const tot=el.getTotalLength();if(Number.isFinite(tot)&&tot>0){const s=Math.min(120,Math.max(12,Math.ceil(tot/8)));for(let i=0;i<=s;i++){const p=el.getPointAtLength((i/s)*tot);pts.push({x:p.x,y:p.y});}}}
      if(typeof el.getCTM==='function'&&typeof viewportGroup.getScreenCTM==='function'){
        const ec=el.getCTM(),vc=viewportGroup.getScreenCTM();
        if(ec&&vc&&typeof vc.inverse==='function'){const rel=vc.inverse().multiply(ec);return pts.map((pt)=>({x:rel.a*pt.x+rel.c*pt.y+rel.e,y:rel.b*pt.x+rel.d*pt.y+rel.f}));}
      }
      return pts;
    }

    function getWorldBoundsForElement(el){
      if(isBoardItemElement(el))return getHtmlItemWorldRect(el);
      const pts=sampleShapePoints(el);let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
      pts.forEach((p)=>{minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y);});
      if(!Number.isFinite(minX)){try{const b=el.getBBox();if(Number.isFinite(b.x)){minX=b.x;minY=b.y;maxX=b.x+b.width;maxY=b.y+b.height;}}catch(_e){return null;}}
      if(!Number.isFinite(minX))return null;
      return{x:minX,y:minY,width:Math.max(0,maxX-minX),height:Math.max(0,maxY-minY),right:maxX,bottom:maxY};
    }
    function getWorldBoundingBoxForElements(elements){
      let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
      elements.forEach((el)=>{const r=getWorldBoundsForElement(el);if(r){minX=Math.min(minX,r.x);minY=Math.min(minY,r.y);maxX=Math.max(maxX,r.right);maxY=Math.max(maxY,r.bottom);}});
      if(!Number.isFinite(minX))return null;
      return{x:minX-4,y:minY-4,width:Math.max(0,maxX-minX+8),height:Math.max(0,maxY-minY+8)};
    }

    function syncTransformModeButton(){selectTransformBtn.classList.toggle('is-selected',transformMode);selectTransformBtn.setAttribute('aria-pressed',String(transformMode));}
    function setTransformMode(enabled){transformMode=Boolean(enabled);syncTransformModeButton();updateSelectionVisuals();}

    function renderSelectionHandles(box){
      if(!box){selectionHandlesGroup.style.display='none';currentRotateHandleCenter=null;return;}
      const ss=Math.max(.02,scale),sz=SCREEN_HANDLE_PX/ss,half=sz/2,sw=1/ss,fillCol=transformMode?'#bbf7d0':'#c7d2fe',strokeCol=transformMode?'#15803d':'#3b82f6';
      getSelectionHandleCenters(box).forEach(([cx,cy],i)=>{handleRects[i].setAttribute('x',String(cx-half));handleRects[i].setAttribute('y',String(cy-half));handleRects[i].setAttribute('width',String(sz));handleRects[i].setAttribute('height',String(sz));handleRects[i].setAttribute('fill',fillCol);handleRects[i].setAttribute('stroke',strokeCol);handleRects[i].setAttribute('stroke-width',String(sw));});
      if(transformMode){
        const stemLen=26/ss,rCircle=11/ss,rcx=box.x+box.width/2,rcy=box.y+box.height+stemLen;
        currentRotateHandleCenter={x:rcx,y:rcy};
        rotateStem.setAttribute('x1',String(rcx));rotateStem.setAttribute('y1',String(box.y+box.height));rotateStem.setAttribute('x2',String(rcx));rotateStem.setAttribute('y2',String(rcy-rCircle));rotateStem.setAttribute('stroke-width',String(1.4/ss));
        rotateHitCircle.setAttribute('cx',String(rcx));rotateHitCircle.setAttribute('cy',String(rcy));rotateHitCircle.setAttribute('r',String(rCircle));rotateHitCircle.setAttribute('stroke-width',String(1.5/ss));
        const ar=5.5/ss,p0x=rcx+ar*Math.cos(-2.3),p0y=rcy+ar*Math.sin(-2.3),p1x=rcx+ar*Math.cos(2.3),p1y=rcy+ar*Math.sin(2.3),hLen=2.6/ss;
        rotateArrowPath.setAttribute('d',`M ${p0x.toFixed(2)} ${p0y.toFixed(2)} A ${ar.toFixed(2)} ${ar.toFixed(2)} 0 1 1 ${p1x.toFixed(2)} ${p1y.toFixed(2)}`);rotateArrowPath.setAttribute('stroke-width',String(1.6/ss));
        rotateArrowHead.setAttribute('points',`${(p1x-hLen*1.2).toFixed(2)},${(p1y-hLen*0.4).toFixed(2)} ${p1x.toFixed(2)},${p1y.toFixed(2)} ${(p1x+hLen*0.3).toFixed(2)},${(p1y-hLen*1.3).toFixed(2)}`);rotateArrowHead.setAttribute('stroke-width',String(1.6/ss));
        rotateGroup.style.display='';
      }else{currentRotateHandleCenter=null;rotateGroup.style.display='none';}
      selectionHandlesGroup.style.display='';
    }

    function updateSelectionVisuals(){
      Array.from(selectedElements).forEach((el)=>{if(!el.isConnected||!isSelectableElement(el))selectedElements.delete(el);});
      const showSub=activeTool==='select'&&selectedElements.size>0;
      selectSubmenu.classList.toggle('is-open',showSub);selectBtn.setAttribute('aria-expanded',String(showSub));
      if(selectedElements.size===0||activeLasso!==null){currentSelectionBox=null;selectionHandlesGroup.style.display='none';return;}
      const box=getWorldBoundingBoxForElements(Array.from(selectedElements));
      if(box){currentSelectionBox=box;renderSelectionHandles(box);}else{currentSelectionBox=null;selectionHandlesGroup.style.display='none';}
    }

    function clearSelection(){selectedElements.clear();currentSelectionBox=null;currentRotateHandleCenter=null;activeSelectionDrag=null;activeHandleScale=null;activeRotate=null;board.classList.remove('is-dragging-selection');setAddSelectionMode(false);setTransformMode(false);updateSelectionVisuals();}

    function prependWorldTranslation(el,dx,dy){
      if(!el||(dx===0&&dy===0))return;
      if(isBoardItemElement(el)){const r=getHtmlItemWorldRect(el);setHtmlItemWorldPosition(el,r.x+dx,r.y+dy);return;}
      const ex=(el.getAttribute('transform')||'').trim(),sh=`translate(${dx}, ${dy})`;
      el.setAttribute('transform',ex?`${sh} ${ex}`:sh);
    }
    function moveSelectionByWorldDelta(dx,dy){if(selectedElements.size===0||(dx===0&&dy===0))return;selectedElements.forEach((el)=>prependWorldTranslation(el,dx,dy));updateSelectionVisuals();}
    function applyHtmlUniformScaleAroundAnchor(el,s,ax,ay){
      const r=getHtmlItemWorldRect(el);
      const nextScale=Math.max(0.05,(Number(el.dataset.scaleFactor||'1')||1)*s);
      el.dataset.scaleFactor=String(nextScale);
      if(isTextItemElement(el)){
        const computedPx=parseFloat(window.getComputedStyle(el).fontSize)||20;
        const curFactor=nextScale/s;
        const baseFontPx=Number(el.dataset.baseFontSize||(computedPx/Math.max(0.05,curFactor))||20);
        if(!el.dataset.baseFontSize)el.dataset.baseFontSize=String(baseFontPx);
        const basePadH=Number(el.dataset.basePadH||10);
        const basePadV=Number(el.dataset.basePadV||6);
        if(!el.dataset.basePadH)el.dataset.basePadH=String(basePadH);
        if(!el.dataset.basePadV)el.dataset.basePadV=String(basePadV);
        el.style.fontSize=`${baseFontPx*nextScale}px`;
        el.style.padding=`${basePadV*nextScale}px ${basePadH*nextScale}px`;
        el.style.width='auto';
        el.style.height='auto';
        setHtmlItemWorldPosition(el,ax+(r.x-ax)*s,ay+(r.y-ay)*s);
        return;
      }
      setHtmlItemWorldPosition(el,ax+(r.x-ax)*s,ay+(r.y-ay)*s);
      const baseW=Number(el.dataset.baseWidth||r.width||el.offsetWidth||1),baseH=Number(el.dataset.baseHeight||r.height||el.offsetHeight||1);
      if(!el.dataset.baseWidth)el.dataset.baseWidth=String(baseW);if(!el.dataset.baseHeight)el.dataset.baseHeight=String(baseH);
      el.style.width=`${baseW*nextScale}px`;el.style.height=`${baseH*nextScale}px`;
      if(isImageItemElement(el)){el.style.maxWidth='none';el.style.maxHeight='none';}
    }
    function scaleSelectionUniformlyAroundAnchor(s,ax,ay){
      if(selectedElements.size===0||!Number.isFinite(s)||s<=0)return;
      const tf=`translate(${ax}, ${ay}) scale(${s}, ${s}) translate(${-ax}, ${-ay})`;
      selectedElements.forEach((el)=>{if(isBoardItemElement(el))applyHtmlUniformScaleAroundAnchor(el,s,ax,ay);else{const ex=(el.getAttribute('transform')||'').trim();el.setAttribute('transform',ex?`${tf} ${ex}`:tf);}});
      updateSelectionVisuals();
    }
    function rotateSelectionAroundCenter(degDelta,cx,cy){
      if(selectedElements.size===0||!Number.isFinite(degDelta)||degDelta===0)return;
      const rad=(degDelta*Math.PI)/180,cos=Math.cos(rad),sin=Math.sin(rad),tf=`rotate(${degDelta}, ${cx}, ${cy})`;
      selectedElements.forEach((el)=>{
        if(isBoardItemElement(el)){
          const r=getHtmlItemWorldRect(el),itemCx=r.x+r.width/2,itemCy=r.y+r.height/2,dx=itemCx-cx,dy=itemCy-cy;
          const nextCx=cx+dx*cos-dy*sin,nextCy=cy+dx*sin+dy*cos;
          setHtmlItemWorldPosition(el,nextCx-r.width/2,nextCy-r.height/2);
          const nextRot=(Number(el.dataset.rotDeg||'0')||0)+degDelta;
          el.dataset.rotDeg=String(nextRot);
          el.style.transform=buildBoardTextTransform(el,nextRot,el.dataset.flippedX==='1');
        }else{const ex=(el.getAttribute('transform')||'').trim();el.setAttribute('transform',ex?`${tf} ${ex}`:tf);}
      });
      updateSelectionVisuals();
    }
    function isPointInsideSelectionBox(wp){
      if(!currentSelectionBox||selectionHandlesGroup.style.display==='none')return false;
      const pad=SCREEN_HANDLE_PX/Math.max(.02,scale);
      return wp.x>=currentSelectionBox.x-pad&&wp.x<=currentSelectionBox.x+currentSelectionBox.width+pad&&wp.y>=currentSelectionBox.y-pad&&wp.y<=currentSelectionBox.y+currentSelectionBox.height+pad;
    }

    function setActiveTool(toolName){
      activeTool=toolName;
      drawBtn.classList.toggle('is-selected',toolName==='draw');drawBtn.setAttribute('aria-pressed',String(toolName==='draw'));
      eraseBtn.classList.toggle('is-selected',toolName==='erase');eraseBtn.setAttribute('aria-pressed',String(toolName==='erase'));
      moveBtn.classList.toggle('is-selected',toolName==='move');moveBtn.setAttribute('aria-pressed',String(toolName==='move'));
      selectBtn.classList.toggle('is-selected',toolName==='select');selectBtn.setAttribute('aria-pressed',String(toolName==='select'));
      board.classList.toggle('is-moving',toolName==='move');board.classList.toggle('is-selecting',toolName==='select');
      if(toolName!=='draw')setDrawSubmenuOpen(false);
      if(toolName!=='select')clearSelection();else updateSelectionVisuals();
    }
    setActiveTool('draw');

    function setDrawSubmenuOpen(open){drawSubmenu.classList.toggle('is-open',open);drawBtn.setAttribute('aria-expanded',String(open));if(!open)slidersView.classList.remove('is-open');}
    function showDetailRow(rowId){if(rowId!=='row-custom'&&editCustomColorsMode)setEditCustomColorsMode(false);detailRows.forEach((r)=>r.classList.toggle('is-open',r.id===rowId));if(rowId!=='row-size')slidersView.classList.remove('is-open');else showSizePresetsGrid();}

    function applyCamera(){
      rafId=null;const ptf=`translate(${tx}, ${ty}) scale(${scale})`;
      minorPattern.setAttribute('patternTransform',ptf);majorPattern.setAttribute('patternTransform',ptf);
      const tf=`matrix(${scale}, 0, 0, ${scale}, ${tx}, ${ty})`;
      viewportGroup.setAttribute('transform',tf);itemsLayer.style.transform=tf;textLayer.style.transform=tf;selectionViewportGroup.setAttribute('transform',tf);
      if(currentSelectionBox&&selectionHandlesGroup.style.display!=='none')renderSelectionHandles(currentSelectionBox);
    }
    function scheduleRender(){if(rafId===null)rafId=requestAnimationFrame(applyCamera);}
    function zoomAroundScreenPoint(px,py,zf){const ns=scale*zf;tx=px-((px-tx)/scale)*ns;ty=py-((py-ty)/scale)*ns;scale=ns;scheduleRender();}
    function screenToWorld(cx,cy){const r=board.getBoundingClientRect();return{x:(cx-r.left-tx)/scale,y:(cy-r.top-ty)/scale};}
    function maybeSnapPoint(pt,isFreehand){if(!snapToGrid||isFreehand)return pt;return{x:Math.round(pt.x/MINOR_UNIT)*MINOR_UNIT,y:Math.round(pt.y/MINOR_UNIT)*MINOR_UNIT};}

    function isElementCompletelyInsideLasso(el,poly){const pts=sampleShapePoints(el);return poly&&poly.length>=3&&pts.length>0&&pts.every((p)=>isPointInPolygon(p.x,p.y,poly));}
    function isHtmlItemInsideLasso(el,poly){
      if(!poly||poly.length<3)return false;const b=getHtmlItemWorldRect(el);
      return (b.width>0||b.height>0)&&[{x:b.x,y:b.y},{x:b.right,y:b.y},{x:b.right,y:b.bottom},{x:b.x,y:b.bottom}].every((p)=>isPointInPolygon(p.x,p.y,poly));
    }

    function buildShapeElement(shapeType,s,e){
      const x0=s.x,y0=s.y,x1=e.x,y1=e.y,minX=Math.min(x0,x1),minY=Math.min(y0,y1),w=Math.abs(x1-x0),h=Math.abs(y1-y0);
      let el=null;
      if(shapeType==='line'){el=document.createElementNS(SVG_NS,'line');el.setAttribute('x1',x0);el.setAttribute('y1',y0);el.setAttribute('x2',x1);el.setAttribute('y2',y1);el.setAttribute('stroke-linecap','round');}
      else if(shapeType==='circle'){const side=Math.max(w,h);el=document.createElementNS(SVG_NS,'circle');el.setAttribute('cx',minX+side/2);el.setAttribute('cy',minY+side/2);el.setAttribute('r',side/2);}
      else if(shapeType==='ellipse'){el=document.createElementNS(SVG_NS,'ellipse');el.setAttribute('cx',minX+w/2);el.setAttribute('cy',minY+h/2);el.setAttribute('rx',w/2);el.setAttribute('ry',h/2);}
      else if(shapeType==='square'){const side=Math.max(w,h);el=document.createElementNS(SVG_NS,'rect');el.setAttribute('x',minX);el.setAttribute('y',minY);el.setAttribute('width',side);el.setAttribute('height',side);}
      else if(shapeType==='rectangle'){el=document.createElementNS(SVG_NS,'rect');el.setAttribute('x',minX);el.setAttribute('y',minY);el.setAttribute('width',w);el.setAttribute('height',h);}
      else if(shapeType==='triangle'){el=document.createElementNS(SVG_NS,'polygon');el.setAttribute('points',`${minX+w/2},${minY} ${minX+w},${minY+h} ${minX},${minY+h}`);}
      else if(shapeType==='diamond'){const cx=minX+w/2,cy=minY+h/2;el=document.createElementNS(SVG_NS,'polygon');el.setAttribute('points',`${cx},${minY} ${minX+w},${cy} ${cx},${minY+h} ${minX},${cy}`);}
      else if(shapeType==='arrow'){const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,px=-uy,py=ux,hl=Math.min(len*.35,Math.max(12,currentGridStrokeWidth*3.5)),hh=hl*.65,bx=x1-ux*hl,by=y1-uy*hl;el=document.createElementNS(SVG_NS,'path');el.setAttribute('d',`M ${x0} ${y0} L ${bx} ${by} M ${x1} ${y1} L ${bx+px*hh} ${by+py*hh} L ${bx-px*hh} ${by-py*hh} Z`);el.setAttribute('stroke-linecap','round');el.setAttribute('stroke-linejoin','round');}
      else if(shapeType==='star'){const side=Math.max(w,h),cx=minX+side/2,cy=minY+side/2,ro=side/2,ri=ro*.382,pts=[];for(let i=0;i<10;i++){const a=-Math.PI/2+(i*Math.PI)/5,r=i%2===0?ro:ri;pts.push(`${cx+Math.cos(a)*r},${cy+Math.sin(a)*r}`);}el=document.createElementNS(SVG_NS,'polygon');el.setAttribute('points',pts.join(' '));}
      else if(shapeType==='heart'){const side=Math.max(w,h),l=minX,r=minX+side,t=minY,b=minY+side,cx=minX+side/2;el=document.createElementNS(SVG_NS,'path');el.setAttribute('d',`M ${cx} ${t+side*.22} C ${cx-side*.16} ${t-side*.08}, ${l} ${t-side*.08}, ${l} ${t+side*.28} C ${l} ${t+side*.56}, ${cx-side*.14} ${t+side*.78}, ${cx} ${b} C ${cx+side*.14} ${t+side*.78}, ${r} ${t+side*.56}, ${r} ${t+side*.28} C ${r} ${t-side*.08}, ${cx+side*.16} ${t-side*.08}, ${cx} ${t+side*.22} Z`);el.setAttribute('stroke-linejoin','round');}
      else if(shapeType==='speech'){const bh=h*.78,rad=Math.min(w,bh)*.16,l=minX,r=minX+w,t=minY,b=minY+bh;el=document.createElementNS(SVG_NS,'path');el.setAttribute('d',`M ${l+rad} ${t} L ${r-rad} ${t} Q ${r} ${t} ${r} ${t+rad} L ${r} ${b-rad} Q ${r} ${b} ${r-rad} ${b} L ${minX+w*.36} ${b} L ${minX+w*.24} ${minY+h} L ${minX+w*.18} ${b} L ${l+rad} ${b} Q ${l} ${b} ${l} ${b-rad} L ${l} ${t+rad} Q ${l} ${t} ${l+rad} ${t} Z`);el.setAttribute('stroke-linejoin','round');}
      else if(shapeType==='lightning'){el=document.createElementNS(SVG_NS,'polygon');el.setAttribute('points',`${minX+w*.58},${minY} ${minX+w*.14},${minY+h*.54} ${minX+w*.47},${minY+h*.54} ${minX+w*.42},${minY+h} ${minX+w*.86},${minY+h*.46} ${minX+w*.53},${minY+h*.46}`);}
      if(el){el.setAttribute('fill','none');el.setAttribute('stroke',currentColor);el.setAttribute('stroke-width',String(currentGridStrokeWidth));el.setAttribute('stroke-opacity',String(currentOpacity));}
      return el;
    }

    function restoreBoardElement(element){
      if(!element)return;
      if(element.classList?.contains('board-image-item'))itemsLayer.appendChild(element);
      else if(element.classList?.contains('board-text-item'))textLayer.appendChild(element);
      else viewportGroup.insertBefore(element,lassoPathEl);
    }
    function recordAdd(element){strokeHistory.push({type:'add',element});redoHistory.length=0;syncRedoSubmenuState();}
    function recordRemove(element){if(!element||!element.parentNode)return;if(typeof ensureElementSyncId==='function')ensureElementSyncId(element);element.parentNode.removeChild(element);selectedElements.delete(element);strokeHistory.push({type:'remove',element});redoHistory.length=0;syncRedoSubmenuState();}
    function syncRedoSubmenuState(){const hasRedo=redoHistory.length>0;redoSubmenu.classList.toggle('is-open',hasRedo);undoBtn.setAttribute('aria-expanded',String(hasRedo));}

    function findSelectableAtClientPoint(cx,cy){for(const el of document.elementsFromPoint(cx,cy))if(isSelectableElement(el))return el;return null;}
    function distToSegmentSq(px,py,ax,ay,bx,by){const vx=bx-ax,vy=by-ay,wx=px-ax,wy=py-ay,lenSq=vx*vx+vy*vy;if(lenSq<=1e-9)return wx*wx+wy*wy;const t=Math.max(0,Math.min(1,(wx*vx+wy*vy)/lenSq));const dx=px-(ax+t*vx),dy=py-(ay+t*vy);return dx*dx+dy*dy;}
    function segmentsIntersect(a,b,c,d){const ccw=(p1,p2,p3)=>(p3.y-p1.y)*(p2.x-p1.x)>(p2.y-p1.y)*(p3.x-p1.x);return (ccw(a,c,d)!==ccw(b,c,d))&&(ccw(a,b,c)!==ccw(a,b,d));}
    function segmentIntersectsRect(a,b,r){
      if(Math.max(a.x,b.x)<r.x||Math.min(a.x,b.x)>r.right||Math.max(a.y,b.y)<r.y||Math.min(a.y,b.y)>r.bottom)return false;
      const inside=(p)=>p.x>=r.x&&p.x<=r.right&&p.y>=r.y&&p.y<=r.bottom;
      if(inside(a)||inside(b))return true;
      const tl={x:r.x,y:r.y},tr={x:r.right,y:r.y},br={x:r.right,y:r.bottom},bl={x:r.x,y:r.bottom};
      return segmentsIntersect(a,b,tl,tr)||segmentsIntersect(a,b,tr,br)||segmentsIntersect(a,b,br,bl)||segmentsIntersect(a,b,bl,tl);
    }
    function doesSegmentTouchElement(a,b,el){
      const hitRadius=Math.max(4,currentGridStrokeWidth/2),rSq=hitRadius*hitRadius;
      if(isBoardItemElement(el)){const rect=getHtmlItemWorldRect(el);if(rect.width<=0&&rect.height<=0)return distToSegmentSq(rect.x,rect.y,a.x,a.y,b.x,b.y)<=rSq;return segmentIntersectsRect(a,b,{x:rect.x-hitRadius,y:rect.y-hitRadius,right:rect.right+hitRadius,bottom:rect.bottom+hitRadius});}
      const pts=sampleShapePoints(el);
      for(let i=0;i<pts.length;i++){if(distToSegmentSq(pts[i].x,pts[i].y,a.x,a.y,b.x,b.y)<=rSq||(i>0&&segmentsIntersect(a,b,pts[i-1],pts[i])))return true;}
      if(pts.length===0){const bounds=getWorldBoundsForElement(el);if(bounds)return segmentIntersectsRect(a,b,{x:bounds.x-hitRadius,y:bounds.y-hitRadius,right:bounds.right+hitRadius,bottom:bounds.bottom+hitRadius});}
      return false;
    }
    function eraseAlongSegment(a,b,cx,cy){
      let removedAny=false;
      for(const el of getAllSelectableElements())if(el&&el.parentNode&&doesSegmentTouchElement(a,b,el)){recordRemove(el);removedAny=true;}
      if(!removedAny&&Number.isFinite(cx)&&Number.isFinite(cy)){const hit=findSelectableAtClientPoint(cx,cy);if(hit&&hit.parentNode){recordRemove(hit);removedAny=true;}}
      if(removedAny)updateSelectionVisuals();
    }
    function updateLassoPathPreview(pts,closeLoop=false){lassoPathEl.setAttribute('d',!pts||pts.length===0?'':[...pts.map((p,i)=>`${i===0?'M':'L'} ${p.x} ${p.y}`),...(closeLoop&&pts.length>=3?['Z']:[])].join(' '));}
    function evaluateLassoSelection(lassoObj){
      const poly=lassoObj.points,baseSet=lassoObj.additive?new Set(selectedElements):new Set();
      if(lassoObj.moved&&poly.length>=3)getAllSelectableElements().forEach((el)=>{if(isBoardItemElement(el)?isHtmlItemInsideLasso(el,poly):isElementCompletelyInsideLasso(el,poly))baseSet.add(el);});
      else if(lassoObj.hitEl)baseSet.add(lassoObj.hitEl);
      selectedElements.clear();baseSet.forEach((el)=>selectedElements.add(el));
      if(lassoObj.additive)setAddSelectionMode(false);
    }

    function createDotElement(pt,strokeWidth,color,opacity){
      const dot=document.createElementNS(SVG_NS,'circle');
      dot.setAttribute('cx',String(pt.x));dot.setAttribute('cy',String(pt.y));dot.setAttribute('r',String(Math.max(1.5,strokeWidth/2)));dot.setAttribute('fill',color);dot.setAttribute('fill-opacity',String(opacity));dot.setAttribute('stroke','none');
      return dot;
    }

    board.addEventListener('pointerdown',(e)=>{
      if(e.button!==0&&e.pointerType==='mouse')return;
      if(optionsSubmenu.classList.contains('is-open'))setOptionsSubmenuOpen(false);
      if(activeTool==='move'){board.setPointerCapture(e.pointerId);board.classList.add('is-dragging');activePan={pointerId:e.pointerId,lastX:e.clientX,lastY:e.clientY};return;}
      if(activeTool==='select'){
        const startPt=screenToWorld(e.clientX,e.clientY);
        if(transformMode&&selectedElements.size>0&&currentSelectionBox){
          if(hitTestRotateHandle(startPt)){const boxCx=currentSelectionBox.x+currentSelectionBox.width/2,boxCy=currentSelectionBox.y+currentSelectionBox.height/2;board.setPointerCapture(e.pointerId);board.classList.add('is-dragging-selection');activeRotate={pointerId:e.pointerId,cx:boxCx,cy:boxCy,lastAngle:Math.atan2(startPt.y-boxCy,startPt.x-boxCx)};return;}
          const hIdx=hitTestSelectionHandle(startPt);
          if(hIdx>=0){const opp=getSelectionHandleCenters(currentSelectionBox)[7-hIdx],anchor={x:opp[0],y:opp[1]};board.setPointerCapture(e.pointerId);board.classList.add('is-dragging-selection');activeHandleScale={pointerId:e.pointerId,anchor,initDist:Math.max(4,Math.hypot(startPt.x-anchor.x,startPt.y-anchor.y)),lastScale:1};return;}
        }
        const hitEl=findSelectableAtClientPoint(e.clientX,e.clientY);
        if(hitEl&&isBoardItemElement(hitEl)&&!selectedElements.has(hitEl)){if(!addSelectionMode)selectedElements.clear();selectedElements.add(hitEl);if(addSelectionMode)setAddSelectionMode(false);updateSelectionVisuals();board.setPointerCapture(e.pointerId);board.classList.add('is-dragging-selection');activeSelectionDrag={pointerId:e.pointerId,lastWorldPt:startPt};return;}
        if(selectedElements.size>0&&isPointInsideSelectionBox(startPt)){board.setPointerCapture(e.pointerId);board.classList.add('is-dragging-selection');activeSelectionDrag={pointerId:e.pointerId,lastWorldPt:startPt};return;}
        board.setPointerCapture(e.pointerId);activeLasso={pointerId:e.pointerId,points:[startPt],moved:false,hitEl,additive:addSelectionMode};selectionHandlesGroup.style.display='none';updateLassoPathPreview(activeLasso.points,false);lassoPathEl.style.display='';return;
      }
      if(activeTool==='erase'){board.setPointerCapture(e.pointerId);activeErasingPointerId=e.pointerId;const pt=screenToWorld(e.clientX,e.clientY);activeEraser={pointerId:e.pointerId,lastPt:pt};eraseAlongSegment(pt,pt,e.clientX,e.clientY);return;}
      if(activeTool!=='draw')return;
      board.setPointerCapture(e.pointerId);
      const isFreehand=currentShape==='freehand',startPt=maybeSnapPoint(screenToWorld(e.clientX,e.clientY),isFreehand);
      if(isFreehand){
        const path=document.createElementNS(SVG_NS,'path');
        path.setAttribute('d',`M ${startPt.x} ${startPt.y}`);path.setAttribute('fill','none');path.setAttribute('stroke',currentColor);path.setAttribute('stroke-width',String(currentGridStrokeWidth));path.setAttribute('stroke-opacity',String(currentOpacity));path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');
        viewportGroup.appendChild(path);activeDrawing={pointerId:e.pointerId,isFreehand:true,points:[startPt],element:path};
      }else{
        const shapeEl=buildShapeElement(currentShape,startPt,startPt);
        if(shapeEl)viewportGroup.appendChild(shapeEl);
        activeDrawing={pointerId:e.pointerId,isFreehand:false,shapeType:currentShape,startPt,element:shapeEl};
      }
    });

    board.addEventListener('pointermove',(e)=>{
      if(activePan&&e.pointerId===activePan.pointerId){tx+=e.clientX-activePan.lastX;ty+=e.clientY-activePan.lastY;activePan.lastX=e.clientX;activePan.lastY=e.clientY;scheduleRender();return;}
      if(activeHandleScale&&e.pointerId===activeHandleScale.pointerId){const wp=screenToWorld(e.clientX,e.clientY),targetScale=Math.max(0.05,Math.max(4,Math.hypot(wp.x-activeHandleScale.anchor.x,wp.y-activeHandleScale.anchor.y))/activeHandleScale.initDist),prevScale=activeHandleScale.lastScale||1;activeHandleScale.lastScale=targetScale;scaleSelectionUniformlyAroundAnchor(targetScale/prevScale,activeHandleScale.anchor.x,activeHandleScale.anchor.y);return;}
      if(activeRotate&&e.pointerId===activeRotate.pointerId){const wp=screenToWorld(e.clientX,e.clientY),curAngle=Math.atan2(wp.y-activeRotate.cy,wp.x-activeRotate.cx);let dRad=curAngle-activeRotate.lastAngle;while(dRad>Math.PI)dRad-=Math.PI*2;while(dRad<-Math.PI)dRad+=Math.PI*2;activeRotate.lastAngle=curAngle;rotateSelectionAroundCenter((dRad*180)/Math.PI,activeRotate.cx,activeRotate.cy);return;}
      if(activeSelectionDrag&&e.pointerId===activeSelectionDrag.pointerId){const wp=screenToWorld(e.clientX,e.clientY);moveSelectionByWorldDelta(wp.x-activeSelectionDrag.lastWorldPt.x,wp.y-activeSelectionDrag.lastWorldPt.y);activeSelectionDrag.lastWorldPt=wp;return;}
      if(activeLasso&&e.pointerId===activeLasso.pointerId){const cp=screenToWorld(e.clientX,e.clientY),lp=activeLasso.points[activeLasso.points.length-1];if(Math.hypot(cp.x-lp.x,cp.y-lp.y)>2){activeLasso.moved=true;activeLasso.points.push(cp);updateLassoPathPreview(activeLasso.points,false);}return;}
      if(activeErasingPointerId!==null&&e.pointerId===activeErasingPointerId){const pt=screenToWorld(e.clientX,e.clientY),prevPt=(activeEraser&&activeEraser.pointerId===e.pointerId&&activeEraser.lastPt)?activeEraser.lastPt:pt;eraseAlongSegment(prevPt,pt,e.clientX,e.clientY);activeEraser={pointerId:e.pointerId,lastPt:pt};return;}
      if(!activeDrawing||e.pointerId!==activeDrawing.pointerId)return;
      const pt=maybeSnapPoint(screenToWorld(e.clientX,e.clientY),activeDrawing.isFreehand);
      if(activeDrawing.isFreehand){const lp=activeDrawing.points[activeDrawing.points.length-1];if(Math.hypot(pt.x-lp.x,pt.y-lp.y)>0){activeDrawing.moved=true;activeDrawing.points.push(pt);activeDrawing.element.setAttribute('d',activeDrawing.points.map((p,i)=>`${i===0?'M':'L'} ${p.x} ${p.y}`).join(' '));}}
      else{if(Math.hypot(pt.x-activeDrawing.startPt.x,pt.y-activeDrawing.startPt.y)>0)activeDrawing.moved=true;const nextEl=buildShapeElement(activeDrawing.shapeType,activeDrawing.startPt,pt);if(nextEl&&activeDrawing.element){viewportGroup.replaceChild(nextEl,activeDrawing.element);activeDrawing.element=nextEl;}}
    });

    function finishPointerAction(e){
      if(activePan&&e.pointerId===activePan.pointerId){if(board.hasPointerCapture(e.pointerId))board.releasePointerCapture(e.pointerId);board.classList.remove('is-dragging');activePan=null;return;}
      if(activeHandleScale&&e.pointerId===activeHandleScale.pointerId){if(board.hasPointerCapture(e.pointerId))board.releasePointerCapture(e.pointerId);board.classList.remove('is-dragging-selection');activeHandleScale=null;updateSelectionVisuals();return;}
      if(activeRotate&&e.pointerId===activeRotate.pointerId){if(board.hasPointerCapture(e.pointerId))board.releasePointerCapture(e.pointerId);board.classList.remove('is-dragging-selection');activeRotate=null;updateSelectionVisuals();return;}
      if(activeSelectionDrag&&e.pointerId===activeSelectionDrag.pointerId){if(board.hasPointerCapture(e.pointerId))board.releasePointerCapture(e.pointerId);board.classList.remove('is-dragging-selection');activeSelectionDrag=null;updateSelectionVisuals();return;}
      if(activeLasso&&e.pointerId===activeLasso.pointerId){if(board.hasPointerCapture(e.pointerId))board.releasePointerCapture(e.pointerId);const fl=activeLasso;activeLasso=null;lassoPathEl.style.display='none';evaluateLassoSelection(fl);updateSelectionVisuals();return;}
      if(activeErasingPointerId!==null&&e.pointerId===activeErasingPointerId){if(board.hasPointerCapture(e.pointerId))board.releasePointerCapture(e.pointerId);activeErasingPointerId=null;activeEraser=null;return;}
      if(!activeDrawing||e.pointerId!==activeDrawing.pointerId)return;
      if(board.hasPointerCapture(e.pointerId))board.releasePointerCapture(e.pointerId);
      if(!activeDrawing.moved&&activeDrawing.element){
        const pt=activeDrawing.isFreehand?activeDrawing.points[0]:activeDrawing.startPt,dotEl=createDotElement(pt,currentGridStrokeWidth,currentColor,currentOpacity);
        if(activeDrawing.element.parentNode)viewportGroup.replaceChild(dotEl,activeDrawing.element);
        activeDrawing.element=dotEl;
      }
      if(activeDrawing.element)recordAdd(activeDrawing.element);
      activeDrawing=null;
    }
    board.addEventListener('pointerup',finishPointerAction);board.addEventListener('pointercancel',finishPointerAction);

    selectSubmenu.addEventListener('click',(e)=>{
      const btn=e.target.closest('.sub-btn[data-action]');if(!btn||selectedElements.size===0)return;
      const action=btn.dataset.action,targets=Array.from(selectedElements);
      if(action==='repaint'){targets.forEach((el)=>{if(isBoardItemElement(el)){if(el.classList.contains('board-text-item')){el.style.color=currentColor;el.style.opacity=String(currentOpacity);}}else{el.setAttribute('stroke',currentColor);el.setAttribute('stroke-opacity',String(currentOpacity));}});updateSelectionVisuals();}
      else if(action==='layer'){targets.forEach((el)=>el.parentNode&&el.parentNode.appendChild(el));updateSelectionVisuals();}
      else if(action==='copy'){
        const nextSelection=[];
        targets.forEach((src)=>{const clone=src.cloneNode(true);if(clone.dataset)delete clone.dataset.syncId;clone.removeAttribute('data-sync-id');if(typeof ensureElementSyncId==='function')ensureElementSyncId(clone);if(isImageItemElement(src)){const r=getHtmlItemWorldRect(src);setHtmlItemWorldPosition(clone,r.x+MINOR_UNIT,r.y+MINOR_UNIT);itemsLayer.appendChild(clone);}else if(isTextItemElement(src)){const r=getHtmlItemWorldRect(src);setHtmlItemWorldPosition(clone,r.x+MINOR_UNIT,r.y+MINOR_UNIT);textLayer.appendChild(clone);}else{prependWorldTranslation(clone,MINOR_UNIT,MINOR_UNIT);viewportGroup.insertBefore(clone,lassoPathEl);}recordAdd(clone);nextSelection.push(clone);});
        selectedElements.clear();nextSelection.forEach((el)=>selectedElements.add(el));updateSelectionVisuals();
      }else if(action==='flip'){
        let selMinX=Infinity,selMinY=Infinity,selMaxX=-Infinity;
        targets.forEach((el)=>{const b=getWorldBoundsForElement(el);if(b){selMinX=Math.min(selMinX,b.x);selMinY=Math.min(selMinY,b.y);selMaxX=Math.max(selMaxX,b.right);}});
        if(!Number.isFinite(selMinX)||!Number.isFinite(selMinY)||!Number.isFinite(selMaxX))return;
        const gap=MINOR_UNIT,nextSelection=[];
        targets.forEach((el)=>{const b=getWorldBoundsForElement(el);if(!b)return;const clone=el.cloneNode(true);if(clone.dataset)delete clone.dataset.syncId;clone.removeAttribute('data-sync-id');if(typeof ensureElementSyncId==='function')ensureElementSyncId(clone);if(isBoardItemElement(el)){const newX=selMaxX+gap+(selMaxX-b.right);setHtmlItemWorldPosition(clone,newX,b.y);const nextFlip=el.dataset.flippedX!=='1';clone.dataset.flippedX=nextFlip?'1':'0';clone.style.transform=nextFlip?'scaleX(-1)':'';if(isImageItemElement(el))itemsLayer.appendChild(clone);else textLayer.appendChild(clone);}else{const newLeftX=selMaxX+gap+(selMaxX-b.right),mirrorAxisX=newLeftX+b.width/2,ex=(clone.getAttribute('transform')||'').trim(),tf=`translate(${mirrorAxisX}, 0) scale(-1, 1) translate(${-mirrorAxisX}, 0) translate(${newLeftX-b.x}, 0)`;clone.setAttribute('transform',ex?`${tf} ${ex}`:tf);viewportGroup.insertBefore(clone,lassoPathEl);}recordAdd(clone);nextSelection.push(clone);});
        selectedElements.clear();nextSelection.forEach((el)=>selectedElements.add(el));updateSelectionVisuals();
      }else if(action==='delete'){if(!window.confirm('Are you sure you want to delete this?'))return;targets.forEach((el)=>recordRemove(el));updateSelectionVisuals();}
      else if(action==='add')setAddSelectionMode(!addSelectionMode);
      else if(action==='transform')setTransformMode(!transformMode);
    });

    function closeTextModal(){textModalBackdrop.classList.remove('is-open');textInputArea.value='';}
    textCancelBtn.addEventListener('click',closeTextModal);
    textConfirmBtn.addEventListener('click',()=>{
      const val=textInputArea.value;
      if(val.trim().length>0){
        const r=board.getBoundingClientRect(),wp=screenToWorld(r.left+r.width/2,r.top+r.height/2),textEl=document.createElement('div');
        const alignVal=textAlignSelect?.value||'left';
        textEl.className='board-text-item';textEl.contentEditable='false';textEl.textContent=val;
        textEl.style.fontFamily=textFontSelect.value;textEl.style.textAlign=alignVal;textEl.dataset.textAlign=alignVal;
        textEl.style.fontSize='20px';textEl.dataset.baseFontSize='20';textEl.dataset.scaleFactor='1';textEl.dataset.rotDeg='0';
        textEl.style.color=currentColor;textEl.style.opacity=String(currentOpacity);
        setHtmlItemWorldPosition(textEl,wp.x,wp.y);textLayer.appendChild(textEl);recordAdd(textEl);
      }
      closeTextModal();
    });

    optionsBtn.addEventListener('click',()=>{const no=!optionsSubmenu.classList.contains('is-open');if(no)setDrawSubmenuOpen(false);setOptionsSubmenuOpen(no);});
    optionsSubmenu.addEventListener('click',(e)=>{
      const btn=e.target.closest('.opt-btn[data-opt]');if(!btn)return;
      const opt=btn.dataset.opt,r=board.getBoundingClientRect(),cx=r.width/2,cy=r.height/2;
      if(opt==='zoom-in')zoomAroundScreenPoint(cx,cy,1.25);
      else if(opt==='zoom-out')zoomAroundScreenPoint(cx,cy,.8);
      else if(opt==='add-text'){setOptionsSubmenuOpen(false);textModalBackdrop.classList.add('is-open');textInputArea.focus();}
      else if(opt==='add-pic')picFileInput.click();
      else if(opt==='copy-all'){
        const nextSelection=[];
        getAllSelectableElements().forEach((src)=>{const clone=src.cloneNode(true);if(clone.dataset)delete clone.dataset.syncId;clone.removeAttribute('data-sync-id');if(typeof ensureElementSyncId==='function')ensureElementSyncId(clone);if(isImageItemElement(src)){const b=getHtmlItemWorldRect(src);setHtmlItemWorldPosition(clone,b.x+MINOR_UNIT,b.y+MINOR_UNIT);itemsLayer.appendChild(clone);}else if(isTextItemElement(src)){const b=getHtmlItemWorldRect(src);setHtmlItemWorldPosition(clone,b.x+MINOR_UNIT,b.y+MINOR_UNIT);textLayer.appendChild(clone);}else{prependWorldTranslation(clone,MINOR_UNIT,MINOR_UNIT);viewportGroup.insertBefore(clone,lassoPathEl);}recordAdd(clone);nextSelection.push(clone);});
        setActiveTool('select');selectedElements.clear();nextSelection.forEach((el)=>selectedElements.add(el));updateSelectionVisuals();setOptionsSubmenuOpen(false);
      }else if(opt==='dark'){darkModeEnabled=!darkModeEnabled;appEl.classList.toggle('is-dark',darkModeEnabled);optDarkBtn.classList.toggle('is-selected',darkModeEnabled);optDarkBtn.setAttribute('aria-pressed',String(darkModeEnabled));}
      else if(opt==='fullscreen'){if(!document.fullscreenElement){document.documentElement.requestFullscreen?.().catch(()=>{});optFullscreenBtn.classList.add('is-selected');optFullscreenBtn.setAttribute('aria-pressed','true');}else{document.exitFullscreen?.().catch(()=>{});optFullscreenBtn.classList.remove('is-selected');optFullscreenBtn.setAttribute('aria-pressed','false');}}
      else if(opt==='pdf')window.print();
      else setOptionsSubmenuOpen(false);
    });

    document.addEventListener('fullscreenchange',()=>{const fs=Boolean(document.fullscreenElement);optFullscreenBtn.classList.toggle('is-selected',fs);optFullscreenBtn.setAttribute('aria-pressed',String(fs));});

    picFileInput.addEventListener('change',(e)=>{
      const file=e.target.files&&e.target.files[0];if(!file)return;
      const reader=new FileReader();
      reader.onload=()=>{const r=board.getBoundingClientRect(),wp=screenToWorld(r.left+r.width/2,r.top+r.height/2),img=document.createElement('img');img.className='board-image-item';img.draggable=false;img.src=String(reader.result);img.alt=file.name;setHtmlItemWorldPosition(img,wp.x,wp.y);itemsLayer.appendChild(img);recordAdd(img);};
      reader.readAsDataURL(file);picFileInput.value='';setOptionsSubmenuOpen(false);
    });

    undoBtn.addEventListener('click',()=>{const entry=strokeHistory.pop();if(!entry)return;if(entry.type==='add'){selectedElements.delete(entry.element);entry.element?.parentNode?.removeChild(entry.element);}else if(entry.type==='remove')restoreBoardElement(entry.element);redoHistory.push(entry);syncRedoSubmenuState();updateSelectionVisuals();});
    redoBtn.addEventListener('click',()=>{const entry=redoHistory.pop();if(!entry)return;if(entry.type==='add')restoreBoardElement(entry.element);else if(entry.type==='remove'){selectedElements.delete(entry.element);entry.element?.parentNode?.removeChild(entry.element);}strokeHistory.push(entry);syncRedoSubmenuState();updateSelectionVisuals();});

    function getArrowStepUnits(e){const s=Boolean(e.shiftKey),c=Boolean(e.ctrlKey||e.metaKey);return s&&c?200:c?20:s?5:1;}
    document.addEventListener('keydown',(e)=>{
      const ae=document.activeElement,tag=ae?ae.tagName:'',isEditing=tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT'||Boolean(ae?.isContentEditable);
      if(!isEditing&&selectedElements.size>0){let dx=0,dy=0;const step=getArrowStepUnits(e)*MINOR_UNIT;if(e.key==='ArrowLeft')dx=-step;else if(e.key==='ArrowRight')dx=step;else if(e.key==='ArrowUp')dy=-step;else if(e.key==='ArrowDown')dy=step;if(dx!==0||dy!==0){e.preventDefault();moveSelectionByWorldDelta(dx,dy);return;}}
      if(!(e.ctrlKey||e.metaKey)||e.altKey)return;
      const k=e.key.toLowerCase();
      if(k==='z'&&!e.shiftKey){e.preventDefault();undoBtn.click();}else if(k==='y'||(k==='z'&&e.shiftKey)){e.preventDefault();redoBtn.click();}
    });

    drawBtn.addEventListener('click',()=>{setOptionsSubmenuOpen(false);const wd=activeTool==='draw';setActiveTool('draw');setDrawSubmenuOpen(wd?!drawSubmenu.classList.contains('is-open'):true);});
    eraseBtn.addEventListener('click',()=>{setOptionsSubmenuOpen(false);setActiveTool('erase');});
    moveBtn.addEventListener('click',()=>{setOptionsSubmenuOpen(false);setActiveTool('move');});
    selectBtn.addEventListener('click',()=>{setOptionsSubmenuOpen(false);setActiveTool('select');});

    modeButtons.forEach((btn)=>btn.addEventListener('click',()=>{modeButtons.forEach((s)=>{const t=s===btn;s.classList.toggle('is-selected',t);s.setAttribute('aria-pressed',String(t));});showDetailRow(btn.dataset.targetRow);}));
    [basicRow,extraRow].forEach((row)=>row.addEventListener('click',(e)=>{const btn=e.target.closest('.sub-btn');if(!btn)return;clearRowSelection(basicRow);clearRowSelection(extraRow);clearRowSelection(customRow);btn.classList.add('is-selected');btn.setAttribute('aria-pressed','true');setDrawPencilColor(btn.dataset.color);setDrawSubmenuOpen(false);}));
    sizeRow.addEventListener('click',(e)=>{const btn=e.target.closest('.sub-btn');if(!btn)return;if(btn.dataset.value==='sliders'){showSizeSlidersView();return;}clearRowSelection(sizeRow);btn.classList.add('is-selected');btn.setAttribute('aria-pressed','true');if(btn.dataset.gridStroke)currentGridStrokeWidth=Number(btn.dataset.gridStroke);if(btn.dataset.pos)currentSizePos=Number(btn.dataset.pos);if(btn.dataset.opacity)currentOpacity=Number(btn.dataset.opacity);updateStrokePreview();setDrawSubmenuOpen(false);});
    presetsModeBtn.addEventListener('click',showSizePresetsGrid);
    tickItems.forEach((item)=>item.addEventListener('click',()=>syncHorizontalSlider(Number(item.dataset.pos))));
    drawSubmenu.querySelectorAll('#row-style .sub-btn').forEach((btn)=>btn.addEventListener('click',()=>{const row=btn.closest('.submenu-row');row.querySelectorAll('.sub-btn').forEach((s)=>{const t=s===btn;s.classList.toggle('is-selected',t);s.setAttribute('aria-pressed',String(t));});setDrawSubmenuOpen(false);}));
    shapeRow.addEventListener('click',(e)=>{const btn=e.target.closest('.sub-btn');if(!btn)return;if(btn.dataset.value==='snap'){setSnapEnabled(!snapToGrid);return;}const shape=btn.dataset.shape;if(!shape)return;shapeRow.querySelectorAll('.sub-btn[data-shape]').forEach((s)=>{const t=s===btn;s.classList.toggle('is-selected',t);s.setAttribute('aria-pressed',String(t));});currentShape=shape;setDrawSubmenuOpen(false);});

    setSnapEnabled(true);syncHorizontalSlider(currentSizePos);syncVerticalOpacitySlider(currentOpacity);syncRedoSubmenuState();syncAddSelectionButton();updateSelectionVisuals();
    board.addEventListener('wheel',(e)=>{e.preventDefault();const r=board.getBoundingClientRect(),px=e.clientX-r.left,py=e.clientY-r.top,delta=e.deltaMode===1?e.deltaY*16:e.deltaMode===2?e.deltaY*window.innerHeight:e.deltaY;zoomAroundScreenPoint(px,py,Math.exp(-delta*.002));},{passive:false});

    const mainMenuEl=document.getElementById('main-menu'),mmHomeLink=document.getElementById('mm-home-link'),mmStartBtn=document.getElementById('mm-start-btn'),mmCodeInput=document.getElementById('mm-code-input'),mmGoBtn=document.getElementById('mm-go-btn'),mmStatusEl=document.getElementById('mm-status');
    let activeRoomCode='';

    function generateRoomCode(){return `${Math.floor(10000000+Math.random()*90000000)}-${Math.floor(1000+Math.random()*9000)}-${Math.floor(1000+Math.random()*9000)}`;}
    function normalizeRoomCode(raw){return String(raw||'').trim().replace(/[^a-zA-Z0-9-]/g,'');}
    function setRoomInUrl(code){try{const url=new URL(window.location.href);if(code)url.searchParams.set('room',code);else url.searchParams.delete('room');window.history.replaceState({},'',url.toString());}catch(_e){}}

    function enterBoard(code){
      const clean=normalizeRoomCode(code)||generateRoomCode();
      activeRoomCode=clean;mmStatusEl.textContent='';setRoomInUrl(clean);mainMenuEl.classList.add('is-hidden');scheduleRender();
    }
    function showMainMenu(){setOptionsSubmenuOpen(false);setDrawSubmenuOpen(false);if(activeRoomCode)mmCodeInput.value=activeRoomCode;mmStatusEl.textContent='';mainMenuEl.classList.remove('is-hidden');}

    mmHomeLink.addEventListener('click',(e)=>{e.preventDefault();showMainMenu();});
    mmStartBtn.addEventListener('click',()=>enterBoard(generateRoomCode()));
    function submitRoomCode(){
      const clean=normalizeRoomCode(mmCodeInput.value);
      if(!clean){mmStatusEl.textContent='Enter a Whiteboard ID first (e.g. 77634563-7061-8007).';mmCodeInput.focus();return;}
      enterBoard(clean);
    }
    mmGoBtn.addEventListener('click',submitRoomCode);
    mmCodeInput.addEventListener('keydown',(e)=>{if(e.key==='Enter'){e.preventDefault();submitRoomCode();}});

    optionsSubmenu.addEventListener('click',(e)=>{
      const btn=e.target.closest('.opt-btn[data-opt]');if(!btn)return;
      const opt=btn.dataset.opt;
      if(opt==='share'){if(!activeRoomCode)activeRoomCode=generateRoomCode();setRoomInUrl(activeRoomCode);navigator.clipboard?.writeText(window.location.href).catch(()=>{});setOptionsSubmenuOpen(false);}
      else if(opt==='switch'){const isRight=!appEl.classList.contains('is-right-ui');appEl.classList.toggle('is-right-ui',isRight);btn.classList.toggle('is-selected',isRight);btn.setAttribute('aria-pressed',String(isRight));setOptionsSubmenuOpen(false);}
    });

    const DB_NAME='WhiteboardCatPermanentDB',DB_STORE='boards',LS_INDEX_KEY='wbcat_saved_index_v1',LS_GH_KEY='wbcat_github_cfg_v1',LS_BOARD_PREFIX='wbcat_board_v1_';
    let wbDb=null;
    function openWbDb(){
      return new Promise((resolve)=>{
        if(wbDb)return resolve(wbDb);
        if(!('indexedDB' in window))return resolve(null);
        try{const req=indexedDB.open(DB_NAME,1);req.onupgradeneeded=(ev)=>{if(!ev.target.result.objectStoreNames.contains(DB_STORE))ev.target.result.createObjectStore(DB_STORE,{keyPath:'id'});};req.onsuccess=(ev)=>{wbDb=ev.target.result;resolve(wbDb);};req.onerror=()=>resolve(null);}catch(_e){resolve(null);}
      });
    }
    function readSavedIndex(){try{const arr=JSON.parse(localStorage.getItem(LS_INDEX_KEY)||'[]');return Array.isArray(arr)?arr:[];}catch(_e){return [];}}
    function writeSavedIndex(arr){try{localStorage.setItem(LS_INDEX_KEY,JSON.stringify(arr));}catch(_e){}}
    function upsertSavedIndex(id,updatedAt,itemCount,explicitOwner){
      if(!id)return;
      const prevList=readSavedIndex(),prevEntry=prevList.find((x)=>x&&x.id===id);
      const ownerId=prevEntry?.ownerId||explicitOwner||(typeof getCurrentUser==='function'?getCurrentUser():'')||'';
      const list=prevList.filter((x)=>x&&x.id!==id);
      list.unshift({id,ownerId,updatedAt:updatedAt||new Date().toISOString(),itemCount:Number(itemCount)||0});
      writeSavedIndex(list.slice(0,50));renderSavedWhiteboardsList();
    }
    function removeSavedIndex(id){
      const currentUser=typeof getCurrentUser==='function'?getCurrentUser():'',entry=readSavedIndex().find((x)=>x&&x.id===id);
      if(!currentUser){if(mmStatusEl)mmStatusEl.textContent='Log in first to manage your whiteboards.';document.getElementById('mm-auth-username')?.focus();return;}
      if(entry?.ownerId&&entry.ownerId!==currentUser){if(mmStatusEl)mmStatusEl.textContent=`Only the owner (${entry.ownerId}) can delete whiteboard "${id}".`;return;}
      writeSavedIndex(readSavedIndex().filter((x)=>x&&x.id!==id));
      try{localStorage.removeItem(LS_BOARD_PREFIX+id);}catch(_e){}
      openWbDb().then((db)=>{if(!db)return;try{db.transaction(DB_STORE,'readwrite').objectStore(DB_STORE).delete(id);}catch(_e){}});
      renderSavedWhiteboardsList();
    }

    function serializeBoardState(boardId){
      const id=normalizeRoomCode(boardId)||activeRoomCode||'default-board',shapes=[],items=[];
      getAllDrawableElements().forEach((el)=>{const attrs={};for(const a of el.attributes)attrs[a.name]=a.value;shapes.push({tag:el.tagName,attrs});});
      Array.from(itemsLayer.children).filter(isImageItemElement).forEach((img)=>items.push({kind:'image',src:img.src,alt:img.alt||'',worldX:img.dataset.worldX||img.style.left||'0',worldY:img.dataset.worldY||img.style.top||'0',baseWidth:img.dataset.baseWidth||'',baseHeight:img.dataset.baseHeight||'',scaleFactor:img.dataset.scaleFactor||'1',rotDeg:img.dataset.rotDeg||'0',flippedX:img.dataset.flippedX||'0',styleWidth:img.style.width||'',styleHeight:img.style.height||'',styleMaxWidth:img.style.maxWidth||'',styleMaxHeight:img.style.maxHeight||'',styleTransform:img.style.transform||''}));
      Array.from(textLayer.children).filter(isTextItemElement).forEach((txt)=>items.push({kind:'text',text:txt.textContent||'',worldX:txt.dataset.worldX||txt.style.left||'0',worldY:txt.dataset.worldY||txt.style.top||'0',baseWidth:txt.dataset.baseWidth||'',baseHeight:txt.dataset.baseHeight||'',baseFontSize:txt.dataset.baseFontSize||'20',fontSize:txt.style.fontSize||'',textAlign:txt.dataset.textAlign||txt.style.textAlign||'left',scaleFactor:txt.dataset.scaleFactor||'1',rotDeg:txt.dataset.rotDeg||'0',flippedX:txt.dataset.flippedX||'0',fontFamily:txt.style.fontFamily||'',color:txt.style.color||'',opacity:txt.style.opacity||'',styleWidth:txt.style.width||'',styleHeight:txt.style.height||'',styleTransform:txt.style.transform||''}));
      const existingSaved=readSavedIndex().find((x)=>x&&x.id===id),ownerId=existingSaved?.ownerId||(typeof getCurrentUser==='function'?getCurrentUser():'')||'';
      return {version:1,id,ownerId,updatedAt:new Date().toISOString(),camera:{scale,tx,ty},toolState:{currentColor,currentSizePos,currentGridStrokeWidth,currentOpacity,currentShape,snapToGrid,darkModeEnabled},shapes,items};
    }

    function applyBoardState(data){
      if(!data||typeof data!=='object')return;
      clearSelection();strokeHistory.length=0;redoHistory.length=0;syncRedoSubmenuState();
      getAllDrawableElements().forEach((el)=>el.parentNode&&el.parentNode.removeChild(el));
      Array.from(itemsLayer.children).forEach((el)=>el.parentNode&&el.parentNode.removeChild(el));
      Array.from(textLayer.children).forEach((el)=>el.parentNode&&el.parentNode.removeChild(el));
      if(data.toolState){
        if(data.toolState.currentColor)setDrawPencilColor(data.toolState.currentColor);
        if(typeof data.toolState.currentSizePos==='number')syncHorizontalSlider(data.toolState.currentSizePos);
        if(typeof data.toolState.currentGridStrokeWidth==='number')currentGridStrokeWidth=data.toolState.currentGridStrokeWidth;
        if(typeof data.toolState.currentOpacity==='number')syncVerticalOpacitySlider(data.toolState.currentOpacity);
        if(data.toolState.currentShape)currentShape=data.toolState.currentShape;
        if(typeof data.toolState.snapToGrid==='boolean')setSnapEnabled(data.toolState.snapToGrid);
        if(typeof data.toolState.darkModeEnabled==='boolean'){darkModeEnabled=data.toolState.darkModeEnabled;appEl.classList.toggle('is-dark',darkModeEnabled);optDarkBtn.classList.toggle('is-selected',darkModeEnabled);optDarkBtn.setAttribute('aria-pressed',String(darkModeEnabled));}
      }
      if(Array.isArray(data.shapes))data.shapes.forEach((s)=>{if(!s||!s.tag||!s.attrs)return;const el=document.createElementNS(SVG_NS,s.tag);Object.entries(s.attrs).forEach(([k,v])=>el.setAttribute(k,String(v)));viewportGroup.insertBefore(el,lassoPathEl);});
      if(Array.isArray(data.items))data.items.forEach((it)=>{
        if(!it)return;
        if(it.kind==='image'){const img=document.createElement('img');img.className='board-image-item';img.draggable=false;img.src=it.src||'';img.alt=it.alt||'';setHtmlItemWorldPosition(img,parseFloat(it.worldX)||0,parseFloat(it.worldY)||0);if(it.baseWidth)img.dataset.baseWidth=it.baseWidth;if(it.baseHeight)img.dataset.baseHeight=it.baseHeight;if(it.scaleFactor)img.dataset.scaleFactor=it.scaleFactor;if(it.rotDeg)img.dataset.rotDeg=it.rotDeg;if(it.flippedX)img.dataset.flippedX=it.flippedX;if(it.styleWidth)img.style.width=it.styleWidth;if(it.styleHeight)img.style.height=it.styleHeight;if(it.styleMaxWidth)img.style.maxWidth=it.styleMaxWidth;if(it.styleMaxHeight)img.style.maxHeight=it.styleMaxHeight;if(it.styleTransform)img.style.transform=it.styleTransform;itemsLayer.appendChild(img);}
        else if(it.kind==='text'){const txt=document.createElement('div');txt.className='board-text-item';txt.contentEditable='false';txt.textContent=it.text||'';setHtmlItemWorldPosition(txt,parseFloat(it.worldX)||0,parseFloat(it.worldY)||0);if(it.baseWidth)txt.dataset.baseWidth=it.baseWidth;if(it.baseHeight)txt.dataset.baseHeight=it.baseHeight;if(it.baseFontSize)txt.dataset.baseFontSize=it.baseFontSize;if(it.fontSize)txt.style.fontSize=it.fontSize;if(it.textAlign){txt.dataset.textAlign=it.textAlign;txt.style.textAlign=it.textAlign;}if(it.scaleFactor)txt.dataset.scaleFactor=it.scaleFactor;if(it.rotDeg)txt.dataset.rotDeg=it.rotDeg;if(it.flippedX)txt.dataset.flippedX=it.flippedX;if(it.fontFamily)txt.style.fontFamily=it.fontFamily;if(it.color)txt.style.color=it.color;if(it.opacity)txt.style.opacity=it.opacity;if(it.styleWidth)txt.style.width=it.styleWidth;if(it.styleHeight)txt.style.height=it.styleHeight;if(it.styleTransform)txt.style.transform=it.styleTransform;textLayer.appendChild(txt);}
      });
      if(data.camera&&typeof data.camera.scale==='number'){scale=data.camera.scale;tx=Number(data.camera.tx)||0;ty=Number(data.camera.ty)||0;}
      scheduleRender();
    }

    let saveTimer=null;
    function persistCurrentBoardNow(){
      const id=normalizeRoomCode(activeRoomCode)||'default-board',payload=serializeBoardState(id),count=(payload.shapes?.length||0)+(payload.items?.length||0);
      openWbDb().then((db)=>{if(!db)return;try{db.transaction(DB_STORE,'readwrite').objectStore(DB_STORE).put(payload);}catch(_e){}});
      try{localStorage.setItem(LS_BOARD_PREFIX+id,JSON.stringify(payload));}catch(_e){}
      upsertSavedIndex(id,payload.updatedAt,count);
    }
    function schedulePersistBoard(){if(saveTimer)clearTimeout(saveTimer);saveTimer=setTimeout(()=>{persistCurrentBoardNow();scheduleGitHubAutoSave(2500);},120);}

    async function loadBoardFromPermanentStorage(id){
      const clean=normalizeRoomCode(id)||'default-board',db=await openWbDb();
      if(db){const idbRecord=await new Promise((res)=>{try{const r=db.transaction(DB_STORE,'readonly').objectStore(DB_STORE).get(clean);r.onsuccess=()=>res(r.result||null);r.onerror=()=>res(null);}catch(_e){res(null);}});if(idbRecord)return idbRecord;}
      try{const raw=localStorage.getItem(LS_BOARD_PREFIX+clean);if(raw)return JSON.parse(raw);}catch(_e){}
      return null;
    }

    const mmSavedListEl=document.getElementById('mm-saved-list'),mmSavedCountEl=document.getElementById('mm-saved-count');
    function renderSavedWhiteboardsList(){
      if(!mmSavedListEl||!mmSavedCountEl)return;
      const list=readSavedIndex();mmSavedCountEl.textContent=String(list.length);mmSavedListEl.innerHTML='';
      if(list.length===0){const empty=document.createElement('div');empty.style.fontSize='12px';empty.style.color='#64748b';empty.textContent='No saved whiteboards yet. Every board you draw in is saved automatically.';mmSavedListEl.appendChild(empty);return;}
      list.forEach((entry)=>{
        const row=document.createElement('div');row.className='mm-saved-item';
        const openBtn=document.createElement('button');openBtn.type='button';openBtn.className='mm-saved-open';openBtn.textContent=entry.id;openBtn.addEventListener('click',()=>enterBoard(entry.id));
        const currentUser=typeof getCurrentUser==='function'?getCurrentUser():'',isOwner=!entry.ownerId||(Boolean(currentUser)&&entry.ownerId===currentUser);
        const ownerBadge=document.createElement('span');ownerBadge.className='mm-owner-tag';ownerBadge.textContent=entry.ownerId?`Owner: ${entry.ownerId}`:'Unowned';
        const meta=document.createElement('span');meta.className='mm-saved-meta';meta.textContent=`${entry.itemCount||0} items`;
        row.append(openBtn,ownerBadge,meta);
        if(isOwner&&currentUser){const delBtn=document.createElement('button');delBtn.type='button';delBtn.className='mm-saved-del';delBtn.textContent='Delete';delBtn.addEventListener('click',(ev)=>{ev.stopPropagation();removeSavedIndex(entry.id);});row.append(delBtn);}
        mmSavedListEl.appendChild(row);
      });
    }

    const _origRecordAdd=recordAdd;recordAdd=function(el){_origRecordAdd(el);schedulePersistBoard();};
    const _origRecordRemove=recordRemove;recordRemove=function(el){_origRecordRemove(el);schedulePersistBoard();};
    board.addEventListener('pointerup',()=>schedulePersistBoard(),true);
    window.addEventListener('beforeunload',()=>persistCurrentBoardNow());

    const LS_USER_KEY='wbcat_logged_in_user_v1',mmAuthUserLabel=document.getElementById('mm-auth-user-label'),mmAuthUsernameInput=document.getElementById('mm-auth-username'),mmAuthLoginBtn=document.getElementById('mm-auth-login-btn'),mmAuthLogoutBtn=document.getElementById('mm-auth-logout-btn');
    function getCurrentUser(){try{return String(localStorage.getItem(LS_USER_KEY)||'').trim();}catch(_e){return '';}}
    function syncAuthUi(){
      const user=getCurrentUser(),actor=typeof getVerifiedGitHubActor==='function'?getVerifiedGitHubActor():null;
      if(user){
        if(mmAuthUserLabel){mmAuthUserLabel.textContent=`Signed in as ${user}${actor&&actor.login?` (@${actor.login})`:''}`;mmAuthUserLabel.style.display='';}
        if(mmAuthUsernameInput)mmAuthUsernameInput.style.display='none';if(mmAuthLoginBtn)mmAuthLoginBtn.style.display='none';if(mmAuthLogoutBtn)mmAuthLogoutBtn.style.display='';
      }else{
        if(mmAuthUserLabel){mmAuthUserLabel.textContent='';mmAuthUserLabel.style.display='none';}
        if(mmAuthUsernameInput)mmAuthUsernameInput.style.display='';if(mmAuthLoginBtn)mmAuthLoginBtn.style.display='';if(mmAuthLogoutBtn)mmAuthLogoutBtn.style.display='none';
      }
      renderSavedWhiteboardsList();
    }

    const LS_USERNAME_REGISTRY_KEY='wbcat_username_registry_v1',LS_GITHUB_ACTOR_KEY='wbcat_github_actor_v1',REGISTRY_FILE_PATH='users/usernames.json';
    function readLocalRegistry(){try{const p=JSON.parse(localStorage.getItem(LS_USERNAME_REGISTRY_KEY)||'{}');return p&&typeof p==='object'?p:{};}catch(_e){return {};}}
    function writeLocalRegistry(reg){try{localStorage.setItem(LS_USERNAME_REGISTRY_KEY,JSON.stringify(reg));}catch(_e){}}
    function getVerifiedGitHubActor(){try{const r=localStorage.getItem(LS_GITHUB_ACTOR_KEY);return r?JSON.parse(r):null;}catch(_e){return null;}}
    function setVerifiedGitHubActor(actor){try{if(actor)localStorage.setItem(LS_GITHUB_ACTOR_KEY,JSON.stringify(actor));else localStorage.removeItem(LS_GITHUB_ACTOR_KEY);}catch(_e){}}
    async function fetchAuthenticatedGitHubUser(token){
      if(!token)return null;
      const resp=await fetch('https://api.github.com/user',{headers:{'Accept':'application/vnd.github+json','Authorization':'Bearer '+token},cache:'no-store'});
      if(!resp.ok)throw new Error(`GitHub auth check failed (HTTP ${resp.status})`);
      const data=await resp.json();if(!data||!data.login)throw new Error('Could not read GitHub account login.');
      return {login:String(data.login),id:Number(data.id)||0};
    }
    async function fetchRepoUsernameRegistry(cfg){
      const localReg=readLocalRegistry();if(!cfg||!cfg.owner||!cfg.repo)return {registry:localReg,sha:undefined,remoteAvailable:false};
      const headers={'Accept':'application/vnd.github+json'};if(cfg.token)headers['Authorization']='Bearer '+cfg.token;
      const resp=await fetch(`https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${REGISTRY_FILE_PATH}?ref=${encodeURIComponent(cfg.branch||'main')}`,{headers,cache:'no-store'});
      if(resp.status===404)return {registry:localReg,sha:undefined,remoteAvailable:true};
      if(!resp.ok)throw new Error(`Could not load username registry (HTTP ${resp.status})`);
      const json=await resp.json();let remoteReg={};
      try{const d=JSON.parse(fromBase64Utf8(json.content));if(d&&typeof d==='object')remoteReg=d;}catch(_e){}
      const merged={...localReg,...remoteReg};writeLocalRegistry(merged);return {registry:merged,sha:json.sha,remoteAvailable:true};
    }
    async function saveRepoUsernameRegistry(cfg,reg,sha){
      writeLocalRegistry(reg);if(!cfg||!cfg.owner||!cfg.repo||!cfg.token)return false;
      const body={message:'Claim/sync whiteboard username to GitHub account',content:toBase64Utf8(JSON.stringify(reg,null,2)),branch:cfg.branch||'main'};if(sha)body.sha=sha;
      const putResp=await fetch(`https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${REGISTRY_FILE_PATH}`,{method:'PUT',headers:{'Accept':'application/vnd.github+json','Authorization':'Bearer '+cfg.token,'Content-Type':'application/json'},body:JSON.stringify(body)});
      if(!putResp.ok){const errText=await putResp.text();throw new Error(`Failed saving username registry (HTTP ${putResp.status}): ${errText.slice(0,120)}`);}
      return true;
    }
    async function claimOrVerifyUsernameWithGitHub(rawUsername){
      const cleanName=String(rawUsername||'').trim().replace(/[^a-zA-Z0-9._-]/g,'');if(!cleanName)return {ok:false,message:'Enter a valid username.'};
      const key=cleanName.toLowerCase(),cfg=typeof getGhConfig==='function'?getGhConfig():{};let actor=getVerifiedGitHubActor();
      if(cfg.token){actor=await fetchAuthenticatedGitHubUser(cfg.token);setVerifiedGitHubActor(actor);}
      if(!actor||!actor.login)return {ok:false,message:'Connect your GitHub Personal Access Token in Options -> More first so your username is permanently tied to your GitHub account.'};
      const {registry,sha}=await fetchRepoUsernameRegistry(cfg),existing=registry[key];
      if(existing){
        const sameId=existing.githubId&&actor.id&&Number(existing.githubId)===Number(actor.id),sameLogin=String(existing.githubLogin||'').toLowerCase()===actor.login.toLowerCase();
        if(!sameId&&!sameLogin)return {ok:false,message:`Username "${cleanName}" is already claimed by GitHub user @${existing.githubLogin} and cannot be used by another account.`};
      }
      registry[key]={username:existing?.username||cleanName,githubLogin:actor.login,githubId:actor.id,claimedAt:existing?.claimedAt||new Date().toISOString(),lastVerifiedAt:new Date().toISOString()};
      await saveRepoUsernameRegistry(cfg,registry,sha);
      return {ok:true,username:cleanName,actor};
    }
    async function handleLogin(){
      const raw=String(mmAuthUsernameInput?.value||'').trim().replace(/[^a-zA-Z0-9._-]/g,'');
      if(!raw){if(mmStatusEl)mmStatusEl.textContent='Enter a username to log in before creating a whiteboard.';mmAuthUsernameInput?.focus();return;}
      if(mmStatusEl)mmStatusEl.textContent=`Verifying "${raw}" with GitHub...`;
      try{
        const res=await claimOrVerifyUsernameWithGitHub(raw);
        if(!res.ok){if(mmStatusEl)mmStatusEl.textContent=res.message;mmAuthUsernameInput?.focus();return;}
        try{localStorage.setItem(LS_USER_KEY,res.username);}catch(_e){}
        if(mmAuthUsernameInput)mmAuthUsernameInput.value='';
        if(mmStatusEl)mmStatusEl.textContent=`Logged in as ${res.username} (locked to GitHub @${res.actor.login}).`;
        syncAuthUi();
      }catch(err){if(mmStatusEl)mmStatusEl.textContent=`Login check failed: ${err.message}`;}
    }
    function handleLogout(){try{localStorage.removeItem(LS_USER_KEY);}catch(_e){}if(mmStatusEl)mmStatusEl.textContent='Logged out. Log in to create a new whiteboard or delete your boards.';syncAuthUi();}
    mmAuthLoginBtn?.addEventListener('click',handleLogin);
    mmAuthUsernameInput?.addEventListener('keydown',(e)=>{if(e.key==='Enter'){e.preventDefault();handleLogin();}});
    mmAuthLogoutBtn?.addEventListener('click',handleLogout);
    syncAuthUi();

    const freshStartBtn=mmStartBtn.cloneNode(true);mmStartBtn.parentNode.replaceChild(freshStartBtn,mmStartBtn);
    freshStartBtn.addEventListener('click',()=>{
      const user=getCurrentUser();
      if(!user){if(mmStatusEl)mmStatusEl.textContent='Please log in at the top right before creating a whiteboard.';mmAuthUsernameInput?.focus();return;}
      enterBoard(generateRoomCode());
    });

    const _origEnterBoard=enterBoard;
    enterBoard=async function(code){
      if(activeRoomCode)persistCurrentBoardNow();
      const clean=normalizeRoomCode(code)||generateRoomCode();
      activeRoomCode=clean;mmStatusEl.textContent='';setRoomInUrl(clean);mainMenuEl.classList.add('is-hidden');
      const saved=await loadBoardFromPermanentStorage(clean);
      if(saved)applyBoardState(saved);
      else{
        clearSelection();strokeHistory.length=0;redoHistory.length=0;syncRedoSubmenuState();
        getAllDrawableElements().forEach((el)=>el.parentNode&&el.parentNode.removeChild(el));
        Array.from(itemsLayer.children).forEach((el)=>el.parentNode&&el.parentNode.removeChild(el));
        Array.from(textLayer.children).forEach((el)=>el.parentNode&&el.parentNode.removeChild(el));
        scale=1;tx=0;ty=0;
      }
      scheduleRender();persistCurrentBoardNow();
    };
    const _origShowMainMenu=showMainMenu;showMainMenu=function(){if(activeRoomCode)persistCurrentBoardNow();renderSavedWhiteboardsList();_origShowMainMenu();};

    const REQUIRED_PASSKEY='{L<{%<#PLT^<KPTYM<YO{IEJTE#QEGI*UEJHIQGJDAGJAD',LS_PASSKEY_UNLOCKED='wbcat_gh_passkey_ok_v1';
    const ghBackdrop=document.getElementById('gh-modal-backdrop'),ghCloseBtn=document.getElementById('gh-close-btn'),ghOwnerInput=document.getElementById('gh-owner'),ghRepoInput=document.getElementById('gh-repo'),ghBranchInput=document.getElementById('gh-branch'),ghPathInput=document.getElementById('gh-path'),ghTokenInput=document.getElementById('gh-token'),ghPasskeyInput=document.getElementById('gh-passkey'),ghAutosaveInput=document.getElementById('gh-autosave'),ghSaveCfgBtn=document.getElementById('gh-save-cfg-btn'),ghTestBtn=document.getElementById('gh-test-btn'),ghPushBtn=document.getElementById('gh-push-btn'),ghPullBtn=document.getElementById('gh-pull-btn'),ghExportBtn=document.getElementById('gh-export-btn'),ghStatusEl=document.getElementById('gh-status');
    function isPasskeyValid(){if(ghPasskeyInput&&ghPasskeyInput.value===REQUIRED_PASSKEY){try{localStorage.setItem(LS_PASSKEY_UNLOCKED,'1');}catch(_e){}return true;}try{return localStorage.getItem(LS_PASSKEY_UNLOCKED)==='1';}catch(_e){return false;}}
    function requirePasskey(){if(isPasskeyValid())return true;ghStatusEl.textContent='Invalid or missing passkey. Enter the passkey to unlock GitHub sync.';ghPasskeyInput?.focus();return false;}
    function getGhConfig(){try{const r=localStorage.getItem(LS_GH_KEY);return r?JSON.parse(r):{};}catch(_e){return {};}}
    function setGhConfig(cfg){try{localStorage.setItem(LS_GH_KEY,JSON.stringify(cfg));}catch(_e){}}
    function openGhModal(){
      const cfg=getGhConfig();ghOwnerInput.value=cfg.owner||'';ghRepoInput.value=cfg.repo||'';ghBranchInput.value=cfg.branch||'main';ghPathInput.value=cfg.path||'whiteboards/{id}.json';ghTokenInput.value=cfg.token||'';
      if(ghAutosaveInput)ghAutosaveInput.checked=Boolean(cfg.autoSave);if(ghPasskeyInput)ghPasskeyInput.value=isPasskeyValid()?REQUIRED_PASSKEY:'';
      ghStatusEl.textContent=isPasskeyValid()?'Passkey unlocked.':'Enter passkey to unlock GitHub actions.';ghBackdrop.classList.add('is-open');
    }
    function closeGhModal(){ghBackdrop.classList.remove('is-open');}
    function readFormGhConfig(){
      const prev=getGhConfig(),cfg={owner:ghOwnerInput.value.trim(),repo:ghRepoInput.value.trim(),branch:(ghBranchInput.value.trim()||'main'),path:(ghPathInput.value.trim()||'whiteboards/{id}.json'),token:ghTokenInput.value.trim(),autoSave:ghAutosaveInput?Boolean(ghAutosaveInput.checked):Boolean(prev.autoSave)};
      setGhConfig(cfg);return cfg;
    }
    function resolveGhFilePath(tpl){return (tpl||'whiteboards/{id}.json').replace(/\{id\}/g,normalizeRoomCode(activeRoomCode)||'default-board').replace(/^\/+/,'');}
    function toBase64Utf8(str){const bytes=new TextEncoder().encode(str);let bin='';for(let i=0;i<bytes.length;i++)bin+=String.fromCharCode(bytes[i]);return btoa(bin);}
    function fromBase64Utf8(b64){const bin=atob(String(b64||'').replace(/\s+/g,'')),bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);return new TextDecoder().decode(bytes);}

    ghCloseBtn.addEventListener('click',closeGhModal);
    ghSaveCfgBtn.addEventListener('click',()=>{if(!requirePasskey())return;readFormGhConfig();ghStatusEl.textContent='GitHub configuration saved locally.';});
    ghTestBtn.addEventListener('click',async()=>{
      if(!requirePasskey())return;const cfg=readFormGhConfig();if(!cfg.owner||!cfg.repo){ghStatusEl.textContent='Enter Owner and Repository first.';return;}
      ghStatusEl.textContent='Testing connection to GitHub...';
      try{const headers={'Accept':'application/vnd.github+json'};if(cfg.token)headers['Authorization']='Bearer '+cfg.token;const resp=await fetch(`https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`,{headers});if(!resp.ok)throw new Error(`HTTP ${resp.status}`);const repoData=await resp.json();ghStatusEl.textContent=`Connected to ${repoData.full_name} (default branch: ${repoData.default_branch}).`;}
      catch(err){ghStatusEl.textContent=`Connection failed: ${err.message}`;}
    });

    let ghAutoSaveTimer=null,ghPushInFlight=false,ghPushQueued=false;
    const ghLastPushedDigestByFile=new Map();
    function buildComparableBoardDigest(payload){if(!payload||typeof payload!=='object')return '';return JSON.stringify({...payload,updatedAt:''});}
    async function pushBoardToGitHub({isAuto=false}={}){
      const cfg=getGhConfig();if(!cfg.owner||!cfg.repo||!cfg.token){if(!isAuto)ghStatusEl.textContent='Owner, Repository, and Token are required to push.';return false;}
      if(ghPushInFlight){ghPushQueued=true;return false;}
      ghPushInFlight=true;ghPushQueued=false;
      try{
        persistCurrentBoardNow();const id=normalizeRoomCode(activeRoomCode)||'default-board',payload=serializeBoardState(id),filePath=resolveGhFilePath(cfg.path),digest=buildComparableBoardDigest(payload);
        if(isAuto&&ghLastPushedDigestByFile.get(filePath)===digest)return true;
        const apiUrl=`https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${filePath}`;
        if(!isAuto||ghBackdrop.classList.contains('is-open'))ghStatusEl.textContent=isAuto?`Auto-saving ${filePath} to GitHub...`:`Pushing ${filePath} to GitHub...`;
        const headers={'Accept':'application/vnd.github+json','Authorization':'Bearer '+cfg.token,'Content-Type':'application/json'},encodedContent=toBase64Utf8(JSON.stringify(payload,null,2));
        let putOk=false,lastErr='';
        for(let attempt=0;attempt<2;attempt++){
          let sha=undefined;const getResp=await fetch(`${apiUrl}?ref=${encodeURIComponent(cfg.branch)}`,{headers,cache:'no-store'});
          if(getResp.ok){const existing=await getResp.json();sha=existing.sha;}
          const body={message:isAuto?`Auto-save whiteboard ${id}`:`Save whiteboard ${id}`,content:encodedContent,branch:cfg.branch};if(sha)body.sha=sha;
          const putResp=await fetch(apiUrl,{method:'PUT',headers,body:JSON.stringify(body)});
          if(putResp.ok){putOk=true;break;}
          const errText=await putResp.text();lastErr=`HTTP ${putResp.status}: ${errText.slice(0,120)}`;
          if(putResp.status===409&&attempt===0)continue;break;
        }
        if(!putOk)throw new Error(lastErr||'Push failed');
        ghLastPushedDigestByFile.set(filePath,digest);
        if(!isAuto||ghBackdrop.classList.contains('is-open'))ghStatusEl.textContent=`${isAuto?'Auto-saved':'Saved'} whiteboard "${id}" to GitHub at ${filePath}.`;
        return true;
      }catch(err){if(!isAuto||ghBackdrop.classList.contains('is-open'))ghStatusEl.textContent=`${isAuto?'Auto-save':'Push'} failed: ${err.message}`;return false;}
      finally{ghPushInFlight=false;if(ghPushQueued){ghPushQueued=false;scheduleGitHubAutoSave(800);}}
    }
    function scheduleGitHubAutoSave(delayMs=2500){
      const cfg=getGhConfig();if(!cfg.autoSave||!isPasskeyValid()||!cfg.owner||!cfg.repo||!cfg.token)return;
      if(ghAutoSaveTimer)clearTimeout(ghAutoSaveTimer);
      ghAutoSaveTimer=setTimeout(()=>{ghAutoSaveTimer=null;pushBoardToGitHub({isAuto:true});},delayMs);
    }
    ghAutosaveInput?.addEventListener('change',()=>{
      if(ghAutosaveInput.checked&&!requirePasskey()){ghAutosaveInput.checked=false;return;}
      const cfg=readFormGhConfig();
      if(cfg.autoSave){ghStatusEl.textContent='GitHub auto-save enabled (debounced 2.5s after edits).';scheduleGitHubAutoSave(600);}
      else{if(ghAutoSaveTimer){clearTimeout(ghAutoSaveTimer);ghAutoSaveTimer=null;}ghStatusEl.textContent='GitHub auto-save disabled.';}
    });
    ghPushBtn.addEventListener('click',async()=>{if(!requirePasskey())return;readFormGhConfig();await pushBoardToGitHub({isAuto:false});});
    ghPullBtn.addEventListener('click',async()=>{
      if(!requirePasskey())return;const cfg=readFormGhConfig();if(!cfg.owner||!cfg.repo){ghStatusEl.textContent='Enter Owner and Repository first.';return;}
      const filePath=resolveGhFilePath(cfg.path),apiUrl=`https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${filePath}?ref=${encodeURIComponent(cfg.branch)}`;
      ghStatusEl.textContent=`Pulling ${filePath} from GitHub...`;
      try{const headers={'Accept':'application/vnd.github+json'};if(cfg.token)headers['Authorization']='Bearer '+cfg.token;const resp=await fetch(apiUrl,{headers});if(!resp.ok)throw new Error(`HTTP ${resp.status}`);const decoded=JSON.parse(fromBase64Utf8((await resp.json()).content));if(decoded.id){activeRoomCode=normalizeRoomCode(decoded.id)||activeRoomCode;setRoomInUrl(activeRoomCode);}applyBoardState(decoded);persistCurrentBoardNow();ghStatusEl.textContent=`Loaded whiteboard from ${filePath} and saved locally.`;}
      catch(err){ghStatusEl.textContent=`Pull failed: ${err.message}`;}
    });
    ghExportBtn.addEventListener('click',()=>{
      const id=normalizeRoomCode(activeRoomCode)||'default-board',blob=new Blob([JSON.stringify(serializeBoardState(id),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=url;a.download=`whiteboard-${id}.json`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);ghStatusEl.textContent=`Downloaded whiteboard-${id}.json.`;
    });
    optionsSubmenu.addEventListener('click',(e)=>{const btn=e.target.closest('.opt-btn[data-opt]');if(btn&&btn.dataset.opt==='more'){setOptionsSubmenuOpen(false);openGhModal();}});
    renderSavedWhiteboardsList();

    // --- Live Room Sync (WebSocket relay via ?ws=... or localStorage wbcat_ws_url_v1 + BroadcastChannel) ---
    const WB_SYNC_PEER_ID='p_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,8),WB_WS_STORAGE_KEY='wbcat_ws_url_v1',WB_DEFAULT_WS_URL='wss://whiteboard-cat.onrender.com';
    let wbSocket=null,wbSocketUrl='',wbJoinedRoom='',wbLastStrokeUpdateSentAt=0,wbLastSelectSyncSentAt=0,wbApplyingRemote=false,wbReconnectTimer=null,wbSyncRequestInterval=null,wbHasReceivedRemoteSync=false;
    const wbPendingPackets=[];
    const wbBroadcastChannel=('BroadcastChannel' in window)?new BroadcastChannel('wbcat_live_room_v1'):null;

    function normalizeWsEndpoint(raw){
      let u=String(raw||'').trim();
      if(!u)return '';
      if(u.startsWith('https://'))u='wss://'+u.slice(8);
      else if(u.startsWith('http://'))u='ws://'+u.slice(7);
      return u;
    }
    function getConfiguredWsUrl(){
      try{
        const qp=normalizeWsEndpoint(new URLSearchParams(window.location.search).get('ws'));
        if(qp){localStorage.setItem(WB_WS_STORAGE_KEY,qp);return qp;}
        const stored=normalizeWsEndpoint(localStorage.getItem(WB_WS_STORAGE_KEY));
        return stored||WB_DEFAULT_WS_URL;
      }catch(_e){return WB_DEFAULT_WS_URL;}
    }
    function ensureElementSyncId(el){
      if(!el)return '';
      if(!el.dataset)return '';
      if(!el.dataset.syncId)el.dataset.syncId='el_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,8);
      return el.dataset.syncId;
    }
    function collectElementAttributes(el){
      const attrs={};if(!el||!el.attributes)return attrs;
      for(const a of el.attributes)attrs[a.name]=a.value;
      return attrs;
    }
    function serializeHtmlItemForSync(el){
      if(!el)return null;
      const syncId=ensureElementSyncId(el);
      if(isImageItemElement(el)){
        return{kind:'image',syncId,src:el.src||'',alt:el.alt||'',worldX:el.dataset.worldX||el.style.left||'0',worldY:el.dataset.worldY||el.style.top||'0',baseWidth:el.dataset.baseWidth||'',baseHeight:el.dataset.baseHeight||'',scaleFactor:el.dataset.scaleFactor||'1',rotDeg:el.dataset.rotDeg||'0',flippedX:el.dataset.flippedX||'0',styleWidth:el.style.width||'',styleHeight:el.style.height||'',styleMaxWidth:el.style.maxWidth||'',styleMaxHeight:el.style.maxHeight||'',styleTransform:el.style.transform||''};
      }
      if(isTextItemElement(el)){
        return{kind:'text',syncId,text:el.textContent||'',worldX:el.dataset.worldX||el.style.left||'0',worldY:el.dataset.worldY||el.style.top||'0',baseWidth:el.dataset.baseWidth||'',baseHeight:el.dataset.baseHeight||'',baseFontSize:el.dataset.baseFontSize||'20',fontSize:el.style.fontSize||'',textAlign:el.dataset.textAlign||el.style.textAlign||'left',scaleFactor:el.dataset.scaleFactor||'1',rotDeg:el.dataset.rotDeg||'0',flippedX:el.dataset.flippedX||'0',fontFamily:el.style.fontFamily||'',color:el.style.color||'',opacity:el.style.opacity||'',styleWidth:el.style.width||'',styleHeight:el.style.height||'',styleTransform:el.style.transform||''};
      }
      return null;
    }
    function serializeAnyBoardElementForSync(el){
      if(!el||!isSelectableElement(el))return null;
      const syncId=ensureElementSyncId(el);
      if(isBoardItemElement(el)){
        return{kind:'item',syncId,item:serializeHtmlItemForSync(el)};
      }
      if(isDrawableShapeElement(el)){
        const attrs=collectElementAttributes(el);
        attrs['data-sync-id']=syncId;
        return{kind:'svg',syncId,tag:el.tagName,attrs};
      }
      return null;
    }
    function applyHtmlItemSync(item){
      if(!item||!item.syncId)return null;
      if(item.kind==='image'){
        let img=itemsLayer.querySelector(`[data-sync-id="${CSS.escape(item.syncId)}"]`);
        if(!img){img=document.createElement('img');img.className='board-image-item';img.draggable=false;img.dataset.syncId=item.syncId;itemsLayer.appendChild(img);}
        if(item.src)img.src=item.src;img.alt=item.alt||'';
        setHtmlItemWorldPosition(img,parseFloat(item.worldX)||0,parseFloat(item.worldY)||0);
        if(item.baseWidth!==undefined)img.dataset.baseWidth=item.baseWidth;if(item.baseHeight!==undefined)img.dataset.baseHeight=item.baseHeight;
        if(item.scaleFactor!==undefined)img.dataset.scaleFactor=item.scaleFactor;if(item.rotDeg!==undefined)img.dataset.rotDeg=item.rotDeg;
        if(item.flippedX!==undefined)img.dataset.flippedX=item.flippedX;
        if(item.styleWidth!==undefined)img.style.width=item.styleWidth;if(item.styleHeight!==undefined)img.style.height=item.styleHeight;
        if(item.styleMaxWidth!==undefined)img.style.maxWidth=item.styleMaxWidth;if(item.styleMaxHeight!==undefined)img.style.maxHeight=item.styleMaxHeight;
        if(item.styleTransform!==undefined)img.style.transform=item.styleTransform;
        return img;
      }else if(item.kind==='text'){
        let txt=textLayer.querySelector(`[data-sync-id="${CSS.escape(item.syncId)}"]`);
        if(!txt){txt=document.createElement('div');txt.className='board-text-item';txt.contentEditable='false';txt.dataset.syncId=item.syncId;textLayer.appendChild(txt);}
        txt.textContent=item.text||'';
        setHtmlItemWorldPosition(txt,parseFloat(item.worldX)||0,parseFloat(item.worldY)||0);
        if(item.baseWidth!==undefined)txt.dataset.baseWidth=item.baseWidth;if(item.baseHeight!==undefined)txt.dataset.baseHeight=item.baseHeight;
        if(item.baseFontSize!==undefined)txt.dataset.baseFontSize=item.baseFontSize;if(item.fontSize!==undefined)txt.style.fontSize=item.fontSize;
        if(item.textAlign!==undefined){txt.dataset.textAlign=item.textAlign;txt.style.textAlign=item.textAlign;}
        if(item.scaleFactor!==undefined)txt.dataset.scaleFactor=item.scaleFactor;if(item.rotDeg!==undefined)txt.dataset.rotDeg=item.rotDeg;
        if(item.flippedX!==undefined)txt.dataset.flippedX=item.flippedX;
        if(item.fontFamily!==undefined)txt.style.fontFamily=item.fontFamily;if(item.color!==undefined)txt.style.color=item.color;
        if(item.opacity!==undefined)txt.style.opacity=item.opacity;
        if(item.styleWidth!==undefined)txt.style.width=item.styleWidth;if(item.styleHeight!==undefined)txt.style.height=item.styleHeight;
        if(item.styleTransform!==undefined)txt.style.transform=item.styleTransform;
        return txt;
      }
      return null;
    }
    function applySerializedElementSync(entry){
      if(!entry||!entry.syncId)return null;
      if(entry.kind==='item'&&entry.item){
        return applyHtmlItemSync({...entry.item,syncId:entry.syncId});
      }
      if(entry.kind==='svg'&&entry.tag&&entry.attrs){
        let el=viewportGroup.querySelector(`[data-sync-id="${CSS.escape(entry.syncId)}"]`);
        if(!el){
          el=document.createElementNS(SVG_NS,entry.tag);
          el.dataset.syncId=entry.syncId;
          viewportGroup.insertBefore(el,lassoPathEl);
        }
        for(const[k,v]of Object.entries(entry.attrs)){
          if(v!==undefined&&v!==null)el.setAttribute(k,String(v));
        }
        el.dataset.syncId=entry.syncId;
        return el;
      }
      return null;
    }
    function broadcastElementsSync(elements,force=false){
      if(wbApplyingRemote||!Array.isArray(elements)||elements.length===0)return;
      const now=performance.now();
      if(!force&&now-wbLastSelectSyncSentAt<28)return;
      wbLastSelectSyncSentAt=now;
      const serialized=elements.map(serializeAnyBoardElementForSync).filter(Boolean);
      if(serialized.length===0)return;
      if(serialized.length===1){
        const one=serialized[0];
        if(one.kind==='item')publishRoomSyncMessage({type:'item-upsert',item:one.item});
        else publishRoomSyncMessage({type:'stroke-update',syncId:one.syncId,tag:one.tag,attrs:one.attrs});
      }else{
        publishRoomSyncMessage({type:'batch-upsert',elements:serialized});
      }
    }

    function flushPendingPackets(){
      if(!wbSocket||wbSocket.readyState!==WebSocket.OPEN)return;
      while(wbPendingPackets.length>0){
        const raw=wbPendingPackets.shift();
        try{wbSocket.send(raw);}catch(_e){}
      }
    }
    function publishRoomSyncMessage(payload){
      if(wbApplyingRemote)return;
      const room=normalizeRoomCode(activeRoomCode);if(!room)return;
      const packet={...payload,room,senderId:WB_SYNC_PEER_ID,sentAt:Date.now()};
      try{wbBroadcastChannel?.postMessage(packet);}catch(_e){}
      const encoded=JSON.stringify(packet);
      if(wbSocket&&wbSocket.readyState===WebSocket.OPEN){
        try{wbSocket.send(encoded);}catch(_e){wbPendingPackets.push(encoded);}
      }else{
        wbPendingPackets.push(encoded);
        if(wbPendingPackets.length>400)wbPendingPackets.shift();
        if(!wbSocket||wbSocket.readyState===WebSocket.CLOSED||wbSocket.readyState===WebSocket.CLOSING)connectWebSocketIfNeeded(room);
      }
    }
    function sendRoomJoinAndSyncRequest(room){
      const cleanRoom=normalizeRoomCode(room||activeRoomCode);
      if(!cleanRoom||!wbSocket||wbSocket.readyState!==WebSocket.OPEN)return;
      try{wbSocket.send(JSON.stringify({type:'join-room',room:cleanRoom,senderId:WB_SYNC_PEER_ID}));}catch(_e){}
      try{wbSocket.send(JSON.stringify({type:'sync-request',room:cleanRoom,senderId:WB_SYNC_PEER_ID}));}catch(_e){}
      flushPendingPackets();
    }
    function startPeriodicSyncRetry(room){
      if(wbSyncRequestInterval)clearInterval(wbSyncRequestInterval);
      let tries=0;
      wbSyncRequestInterval=setInterval(()=>{
        tries+=1;
        const r=normalizeRoomCode(activeRoomCode)||room;
        if(!r||wbHasReceivedRemoteSync||tries>8){
          clearInterval(wbSyncRequestInterval);
          wbSyncRequestInterval=null;
          return;
        }
        sendRoomJoinAndSyncRequest(r);
      },1200);
    }
    function scheduleWsReconnect(room){
      if(wbReconnectTimer)return;
      wbReconnectTimer=setTimeout(()=>{
        wbReconnectTimer=null;
        const r=normalizeRoomCode(activeRoomCode)||room;
        if(r)connectWebSocketIfNeeded(r);
      },2000);
    }
    function connectWebSocketIfNeeded(room){
      const url=getConfiguredWsUrl();if(!url)return;
      const cleanRoom=normalizeRoomCode(room||activeRoomCode);
      if(wbSocket&&wbSocketUrl===url&&(wbSocket.readyState===WebSocket.OPEN||wbSocket.readyState===WebSocket.CONNECTING)){
        if(wbSocket.readyState===WebSocket.OPEN&&cleanRoom)sendRoomJoinAndSyncRequest(cleanRoom);
        return;
      }
      if(wbSocket){try{wbSocket.onclose=null;wbSocket.close();}catch(_e){}wbSocket=null;}
      wbSocketUrl=url;
      try{
        const ws=new WebSocket(url);wbSocket=ws;
        ws.addEventListener('open',()=>{
          const activeR=normalizeRoomCode(activeRoomCode)||cleanRoom;
          if(activeR){
            wbJoinedRoom=activeR;
            sendRoomJoinAndSyncRequest(activeR);
            startPeriodicSyncRetry(activeR);
          }
        });
        ws.addEventListener('message',(ev)=>{try{handleIncomingRoomPacket(JSON.parse(String(ev.data||'')));}catch(_e){}});
        ws.addEventListener('close',()=>{if(wbSocket===ws){wbSocket=null;scheduleWsReconnect(activeRoomCode||cleanRoom);}});
        ws.addEventListener('error',()=>{scheduleWsReconnect(activeRoomCode||cleanRoom);});
      }catch(_e){scheduleWsReconnect(activeRoomCode||cleanRoom);}
    }
    function joinLiveRoom(roomCode){
      const clean=normalizeRoomCode(roomCode);if(!clean)return;
      wbJoinedRoom=clean;
      wbHasReceivedRemoteSync=false;
      connectWebSocketIfNeeded(clean);
      publishRoomSyncMessage({type:'sync-request'});
      startPeriodicSyncRetry(clean);
    }

    function buildFullSyncStatePayload(roomCode){
      const id=normalizeRoomCode(roomCode)||activeRoomCode||'default-board';
      const shapes=getAllDrawableElements().map((el,idx)=>{
        const attrs=collectElementAttributes(el);
        attrs['data-sync-id']=ensureElementSyncId(el)||('shape_'+idx);
        return{tag:el.tagName,attrs};
      });
      const items=[];
      Array.from(itemsLayer.children).filter(isImageItemElement).forEach((img,idx)=>{
        const it=serializeHtmlItemForSync(img);
        if(it){it.syncId=it.syncId||('img_'+idx);items.push(it);}
      });
      Array.from(textLayer.children).filter(isTextItemElement).forEach((txt,idx)=>{
        const it=serializeHtmlItemForSync(txt);
        if(it){it.syncId=it.syncId||('txt_'+idx);items.push(it);}
      });
      return{version:1,id,shapes,items};
    }

    function applyRemoteBoardSnapshot(snap){
      if(!snap||typeof snap!=='object')return;
      wbApplyingRemote=true;
      wbHasReceivedRemoteSync=true;
      try{
        let addedOrUpdated=0;
        const rawShapes=Array.isArray(snap.shapes)?snap.shapes:(Array.isArray(snap.strokes)?snap.strokes:[]);
        rawShapes.forEach((s,idx)=>{
          if(!s)return;
          if(s.tag&&s.attrs){
            const syncId=String(s.attrs['data-sync-id']||s.syncId||s.id||('hist_shape_'+idx));
            let el=viewportGroup.querySelector(`[data-sync-id="${CSS.escape(syncId)}"]`);
            if(!el){el=document.createElementNS(SVG_NS,s.tag);el.dataset.syncId=syncId;viewportGroup.insertBefore(el,lassoPathEl);}
            for(const[k,v]of Object.entries(s.attrs)){if(v!==undefined&&v!==null)el.setAttribute(k,String(v));}
            el.dataset.syncId=syncId;
            addedOrUpdated+=1;
          }else if(s.d||s.path){
            const syncId=String(s.syncId||s.id||('hist_path_'+idx));
            let el=viewportGroup.querySelector(`[data-sync-id="${CSS.escape(syncId)}"]`);
            if(!el){el=document.createElementNS(SVG_NS,'path');el.dataset.syncId=syncId;viewportGroup.insertBefore(el,lassoPathEl);}
            el.setAttribute('d',String(s.d||s.path));
            el.setAttribute('fill',s.fill||'none');
            el.setAttribute('stroke',s.stroke||s.color||'#28609c');
            el.setAttribute('stroke-width',String(s.strokeWidth||s.width||4));
            el.setAttribute('stroke-opacity',String(s.opacity??1));
            el.setAttribute('stroke-linecap','round');
            el.setAttribute('stroke-linejoin','round');
            addedOrUpdated+=1;
          }
        });
        const rawItems=Array.isArray(snap.items)?snap.items:[];
        rawItems.forEach((it,idx)=>{
          if(!it)return;
          const syncId=String(it.syncId||it.id||('hist_item_'+idx));
          applyHtmlItemSync({...it,syncId});
          addedOrUpdated+=1;
        });
        if(addedOrUpdated>0){
          scheduleRender();
          schedulePersistBoard();
        }
      }finally{wbApplyingRemote=false;}
    }

    function handleIncomingRoomPacket(msg){
      if(!msg||typeof msg!=='object')return;
      if(msg.senderId&&msg.senderId===WB_SYNC_PEER_ID)return;
      const currentRoom=normalizeRoomCode(activeRoomCode);
      if(msg.room&&currentRoom&&normalizeRoomCode(msg.room)!==currentRoom)return;
      wbApplyingRemote=true;
      try{
        const pType=String(msg.type||'');
        if(pType==='stroke-start'||pType==='stroke-update'||pType==='stroke-end'){
          wbHasReceivedRemoteSync=true;
          const syncId=String(msg.syncId||msg.id||'');if(!syncId)return;
          let el=viewportGroup.querySelector(`[data-sync-id="${CSS.escape(syncId)}"]`);
          if(!el&&msg.tag){el=document.createElementNS(SVG_NS,msg.tag);el.dataset.syncId=syncId;viewportGroup.insertBefore(el,lassoPathEl);}
          if(el&&msg.attrs&&typeof msg.attrs==='object'){
            for(const[k,v]of Object.entries(msg.attrs)){if(v!==undefined&&v!==null)el.setAttribute(k,String(v));}
            el.dataset.syncId=syncId;
            if(activeTool==='select'&&selectedElements.has(el))updateSelectionVisuals();
            scheduleRender();
            if(pType==='stroke-end')schedulePersistBoard();
          }
        }else if(pType==='item-upsert'){
          wbHasReceivedRemoteSync=true;
          if(msg.item){
            const domEl=applyHtmlItemSync(msg.item);
            if(domEl&&activeTool==='select'&&selectedElements.has(domEl))updateSelectionVisuals();
          }
          scheduleRender();schedulePersistBoard();
        }else if(pType==='batch-upsert'&&Array.isArray(msg.elements)){
          wbHasReceivedRemoteSync=true;
          msg.elements.forEach((entry)=>applySerializedElementSync(entry));
          if(activeTool==='select'&&selectedElements.size>0)updateSelectionVisuals();
          scheduleRender();schedulePersistBoard();
        }else if(pType==='shape-remove'||pType==='element-remove'){
          wbHasReceivedRemoteSync=true;
          const syncId=String(msg.syncId||msg.id||'');if(!syncId)return;
          const el=viewportGroup.querySelector(`[data-sync-id="${CSS.escape(syncId)}"]`)||itemsLayer.querySelector(`[data-sync-id="${CSS.escape(syncId)}"]`)||textLayer.querySelector(`[data-sync-id="${CSS.escape(syncId)}"]`);
          if(el&&el.parentNode){selectedElements.delete(el);el.parentNode.removeChild(el);updateSelectionVisuals();scheduleRender();schedulePersistBoard();}
        }else if(pType==='sync-request'){
          const hasShapes=getAllDrawableElements().length>0,hasItems=itemsLayer.children.length>0||textLayer.children.length>0;
          if(hasShapes||hasItems){
            publishRoomSyncMessage({type:'sync-state',targetSenderId:msg.senderId||'',state:buildFullSyncStatePayload(currentRoom||activeRoomCode)});
          }
        }else if(pType==='sync-state'||pType==='room-state'||pType==='room-history'||pType==='board-snapshot'||pType==='snapshot'||pType==='init'){
          if(msg.targetSenderId&&msg.targetSenderId!==WB_SYNC_PEER_ID)return;
          const snap=msg.state||msg.snapshot||msg.board||msg;
          if(snap)applyRemoteBoardSnapshot(snap);
        }else if(Array.isArray(msg.history)||Array.isArray(msg.strokes)||Array.isArray(msg.shapes)||Array.isArray(msg.items)){
          applyRemoteBoardSnapshot({shapes:msg.shapes||msg.strokes||msg.history||[],items:msg.items||[]});
        }
      }finally{wbApplyingRemote=false;}
    }

    wbBroadcastChannel?.addEventListener('message',(ev)=>handleIncomingRoomPacket(ev.data));

    // Capture-phase pointerdown so activeDrawing is captured before finishPointerAction clears it on pointerup
    let wbLastCapturedDrawingEl=null;
    board.addEventListener('pointerdown',()=>{
      wbLastCapturedDrawingEl=null;
      if(activeTool!=='draw'||!activeDrawing||!activeDrawing.element)return;
      wbLastCapturedDrawingEl=activeDrawing.element;
      const syncId=ensureElementSyncId(activeDrawing.element);
      wbLastStrokeUpdateSentAt=performance.now();
      publishRoomSyncMessage({type:'stroke-start',syncId,tag:activeDrawing.element.tagName,attrs:collectElementAttributes(activeDrawing.element)});
    },true);

    board.addEventListener('pointermove',()=>{
      if(activeTool!=='draw'||!activeDrawing||!activeDrawing.element)return;
      wbLastCapturedDrawingEl=activeDrawing.element;
      const now=performance.now();if(now-wbLastStrokeUpdateSentAt<35)return;
      wbLastStrokeUpdateSentAt=now;
      const syncId=ensureElementSyncId(activeDrawing.element);
      publishRoomSyncMessage({type:'stroke-update',syncId,tag:activeDrawing.element.tagName,attrs:collectElementAttributes(activeDrawing.element)});
    },true);

    board.addEventListener('pointerup',()=>{
      const el=activeDrawing?.element||wbLastCapturedDrawingEl;
      if(!el||!el.isConnected)return;
      const syncId=ensureElementSyncId(el);
      publishRoomSyncMessage({type:'stroke-end',syncId,tag:el.tagName,attrs:collectElementAttributes(el)});
      wbLastCapturedDrawingEl=null;
    },true);

    // Sync selection transforms (drag move, handle scale, rotate) during move and on release
    board.addEventListener('pointermove',()=>{
      if(activeTool!=='select'||selectedElements.size===0)return;
      if(activeSelectionDrag||activeHandleScale||activeRotate){
        broadcastElementsSync(Array.from(selectedElements),false);
      }
    },true);

    board.addEventListener('pointerup',()=>{
      if(activeTool!=='select'||selectedElements.size===0)return;
      if(activeSelectionDrag||activeHandleScale||activeRotate){
        broadcastElementsSync(Array.from(selectedElements),true);
      }
    },true);

    // Sync selection submenu operations (repaint, layer, copy, flip, delete)
    selectSubmenu.addEventListener('click',(e)=>{
      const btn=e.target.closest('.sub-btn[data-action]');
      if(!btn||wbApplyingRemote)return;
      const action=btn.dataset.action;
      if(action==='repaint'||action==='layer'||action==='copy'||action==='flip'){
        setTimeout(()=>{
          if(selectedElements.size>0)broadcastElementsSync(Array.from(selectedElements),true);
        },0);
      }
    },true);

    // Sync arrow-key nudges on selected elements
    document.addEventListener('keydown',(e)=>{
      if(wbApplyingRemote||activeTool!=='select'||selectedElements.size===0)return;
      const ae=document.activeElement,tag=ae?ae.tagName:'',isEditing=tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT'||Boolean(ae?.isContentEditable);
      if(!isEditing&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
        setTimeout(()=>{
          if(selectedElements.size>0)broadcastElementsSync(Array.from(selectedElements),true);
        },0);
      }
    });

    const _origRecordAddForLiveSync=recordAdd;
    recordAdd=function(element){
      const syncId=ensureElementSyncId(element);
      _origRecordAddForLiveSync(element);
      if(wbApplyingRemote||!element)return;
      if(isBoardItemElement(element)){
        const item=serializeHtmlItemForSync(element);
        if(item)publishRoomSyncMessage({type:'item-upsert',item});
      }else if(isDrawableShapeElement(element)){
        publishRoomSyncMessage({type:'stroke-end',syncId,tag:element.tagName,attrs:collectElementAttributes(element)});
      }
    };

    const _origRecordRemoveForLiveSync=recordRemove;
    recordRemove=function(element){
      const syncId=element?.dataset?.syncId||'';
      _origRecordRemoveForLiveSync(element);
      if(!wbApplyingRemote&&syncId)publishRoomSyncMessage({type:'shape-remove',syncId});
    };

    undoBtn.addEventListener('click',()=>{
      const lastUndone=redoHistory[redoHistory.length-1];
      if(!lastUndone||!lastUndone.element)return;
      const syncId=ensureElementSyncId(lastUndone.element);
      if(lastUndone.type==='add'&&syncId)publishRoomSyncMessage({type:'shape-remove',syncId});
      else if(lastUndone.type==='remove'){
        if(isBoardItemElement(lastUndone.element)){const item=serializeHtmlItemForSync(lastUndone.element);if(item)publishRoomSyncMessage({type:'item-upsert',item});}
        else{publishRoomSyncMessage({type:'stroke-end',syncId,tag:lastUndone.element.tagName,attrs:collectElementAttributes(lastUndone.element)});}
      }
    },false);

    redoBtn.addEventListener('click',()=>{
      const lastRedone=strokeHistory[strokeHistory.length-1];
      if(!lastRedone||!lastRedone.element)return;
      const syncId=ensureElementSyncId(lastRedone.element);
      if(lastRedone.type==='add'){
        if(isBoardItemElement(lastRedone.element)){const item=serializeHtmlItemForSync(lastRedone.element);if(item)publishRoomSyncMessage({type:'item-upsert',item});}
        else{publishRoomSyncMessage({type:'stroke-end',syncId,tag:lastRedone.element.tagName,attrs:collectElementAttributes(lastRedone.element)});}
      }else if(lastRedone.type==='remove'&&syncId)publishRoomSyncMessage({type:'shape-remove',syncId});
    },false);

    const _origEnterBoardForLiveSync=enterBoard;
    enterBoard=async function(code){
      await _origEnterBoardForLiveSync(code);
      const clean=normalizeRoomCode(activeRoomCode||code);
      if(clean){
        if(clean!==wbJoinedRoom)joinLiveRoom(clean);
        else{
          connectWebSocketIfNeeded(clean);
          publishRoomSyncMessage({type:'sync-request'});
        }
      }
    };

    document.addEventListener('visibilitychange',()=>{
      if(document.visibilityState==='visible'&&activeRoomCode){
        connectWebSocketIfNeeded(activeRoomCode);
        publishRoomSyncMessage({type:'sync-request'});
      }
    });

    const initialRoomParam=new URLSearchParams(window.location.search).get('room');
    if(initialRoomParam&&normalizeRoomCode(initialRoomParam))enterBoard(initialRoomParam);
    scheduleRender();

    // --- Users List, Anonymous ID, Presence & "Who drew what?" ---
    const WB_ANON_ID_KEY='wbcat_anon_id_v1';
    const usersPanelEl=document.getElementById('users-panel');
    const usersListEl=document.getElementById('users-list');
    const usersSearchBarEl=document.getElementById('users-search-bar');
    const usersSearchInputEl=document.getElementById('users-search-input');
    const usersWhoDrewBtn=document.getElementById('users-who-drew-btn');
    const usersSearchBtn=document.getElementById('users-search-btn');
    const userActionMenuEl=document.getElementById('user-action-menu');
    const roomUsersMap=new Map();
    const elementAuthorsMap=new Map();
    let whoDrewWhatEnabled=false;
    let userSearchOpen=false;
    let userSearchQuery='';
    const AVATAR_COLORS=['#dc5f68','#d49b6a','#254ed8','#1f2937','#b5892a','#0d9488','#7c3aed','#db2777'];

    function getOrCreateAnonId(){
      try{
        let anon=String(localStorage.getItem(WB_ANON_ID_KEY)||'').trim();
        if(!/^anon\.[0-9]{4}$/.test(anon)){
          const num=Math.floor(1000+Math.random()*9000);
          anon=`anon.${num}`;
          localStorage.setItem(WB_ANON_ID_KEY,anon);
        }
        return anon;
      }catch(_e){
        return `anon.${Math.floor(1000+Math.random()*9000)}`;
      }
    }
    function getLocalDisplayIdentity(){
      const loggedUser=typeof getCurrentUser==='function'?getCurrentUser():'';
      const anonId=getOrCreateAnonId();
      return {
        peerId:WB_SYNC_PEER_ID,
        name:loggedUser||anonId,
        isLoggedIn:Boolean(loggedUser),
        anonId,
        active:true,
        lastSeen:Date.now()
      };
    }
    function getAvatarColorForName(name){
      let h=0;
      const s=String(name||'anon');
      for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;
      return AVATAR_COLORS[h%AVATAR_COLORS.length];
    }
    function getInitialsForName(name){
      const clean=String(name||'').replace(/^anon\./i,'').trim();
      return (clean.slice(0,2)||'?').toUpperCase();
    }
    function upsertRoomUser(info){
      if(!info||!info.peerId)return;
      const prev=roomUsersMap.get(info.peerId)||{};
      roomUsersMap.set(info.peerId,{
        peerId:info.peerId,
        name:info.name||prev.name||getOrCreateAnonId(),
        isLoggedIn:typeof info.isLoggedIn==='boolean'?info.isLoggedIn:Boolean(prev.isLoggedIn),
        active:info.active!==false,
        lastSeen:Date.now()
      });
      renderUsersList();
    }
    function announceLocalUserPresence(){
      const me=getLocalDisplayIdentity();
      upsertRoomUser(me);
      publishRoomSyncMessage({
        type:'user-presence',
        peerId:me.peerId,
        name:me.name,
        isLoggedIn:me.isLoggedIn,
        active:true
      });
    }
    function closeUserActionMenu(){
      userActionMenuEl?.classList.remove('is-open');
      userActionMenuEl.innerHTML='';
    }
    function openUserActionMenu(anchorBtn,userInfo){
      if(!userActionMenuEl||!anchorBtn)return;
      const rect=anchorBtn.getBoundingClientRect();
      userActionMenuEl.innerHTML='';
      const highlightBtn=document.createElement('button');
      highlightBtn.type='button';
      highlightBtn.textContent='Select their elements';
      highlightBtn.addEventListener('click',()=>{
        const matching=getAllSelectableElements().filter((el)=>{
          const sid=el?.dataset?.syncId||'';
          return sid&&elementAuthorsMap.get(sid)===userInfo.name;
        });
        setActiveTool('select');
        selectedElements.clear();
        matching.forEach((el)=>selectedElements.add(el));
        updateSelectionVisuals();
        closeUserActionMenu();
        usersPanelEl?.classList.remove('is-open');
      });
      const copyIdBtn=document.createElement('button');
      copyIdBtn.type='button';
      copyIdBtn.textContent='Copy name';
      copyIdBtn.addEventListener('click',()=>{
        navigator.clipboard?.writeText(userInfo.name).catch(()=>{});
        closeUserActionMenu();
      });
      userActionMenuEl.append(highlightBtn,copyIdBtn);
      userActionMenuEl.style.top=`${Math.min(window.innerHeight-90,rect.bottom+2)}px`;
      userActionMenuEl.style.left=`${Math.max(8,Math.min(window.innerWidth-170,rect.left-60))}px`;
      userActionMenuEl.classList.add('is-open');
    }

    function renderUsersList(){
      if(!usersListEl)return;
      const me=getLocalDisplayIdentity();
      if(!roomUsersMap.has(me.peerId))roomUsersMap.set(me.peerId,me);
      const q=userSearchQuery.trim().toLowerCase();
      const entries=Array.from(roomUsersMap.values()).filter((u)=>{
        if(!q)return true;
        return String(u.name||'').toLowerCase().includes(q);
      });
      entries.sort((a,b)=>{
        if(a.peerId===me.peerId)return -1;
        if(b.peerId===me.peerId)return 1;
        return String(a.name||'').localeCompare(String(b.name||''));
      });
      usersListEl.innerHTML='';
      if(entries.length===0){
        const empty=document.createElement('div');
        empty.style.fontSize='13px';
        empty.style.color='#4b5563';
        empty.style.padding='8px 4px';
        empty.textContent='No matching users in this room.';
        usersListEl.appendChild(empty);
        return;
      }
      entries.forEach((u)=>{
        const isYou=u.peerId===me.peerId;
        const row=document.createElement('div');
        row.className='user-row';

        const left=document.createElement('div');
        left.className='user-row-left';

        const avatarWrap=document.createElement('div');
        avatarWrap.className='user-avatar-wrap';

        const circle=document.createElement('div');
        circle.className='user-avatar-circle';
        circle.style.background=getAvatarColorForName(u.name);
        circle.textContent=getInitialsForName(u.name);

        const dot=document.createElement('span');
        dot.className='user-status-dot'+(u.active===false?' is-idle':'');

        avatarWrap.append(circle,dot);

        const nameEl=document.createElement('span');
        nameEl.className='user-name-label';
        nameEl.textContent=isYou?`${u.name} (you)`:u.name;
        nameEl.title=nameEl.textContent;

        left.append(avatarWrap,nameEl);
        row.appendChild(left);

        if(!isYou){
          const optBtn=document.createElement('button');
          optBtn.type='button';
          optBtn.className='user-opts-btn';
          optBtn.textContent='Options';
          optBtn.addEventListener('click',(ev)=>{
            ev.stopPropagation();
            openUserActionMenu(optBtn,u);
          });
          row.appendChild(optBtn);
        }

        usersListEl.appendChild(row);
      });
    }

    function applyWhoDrewWhatOverlay(){
      const existing=textLayer.querySelectorAll('.wb-author-tag');
      existing.forEach((n)=>n.remove());
      if(!whoDrewWhatEnabled)return;
      getAllSelectableElements().forEach((el)=>{
        const sid=el?.dataset?.syncId||'';
        const author=elementAuthorsMap.get(sid);
        if(!author)return;
        const b=getWorldBoundsForElement(el);
        if(!b)return;
        const tag=document.createElement('div');
        tag.className='board-text-item wb-author-tag';
        tag.style.fontSize='12px';
        tag.style.padding='2px 5px';
        tag.style.background='rgba(255,255,255,0.88)';
        tag.style.color='#1d4ed8';
        tag.style.border='1px solid #93c5fd';
        tag.style.pointerEvents='none';
        tag.textContent=author;
        setHtmlItemWorldPosition(tag,b.x,Math.max(0,b.y-18));
        textLayer.appendChild(tag);
      });
    }

    function setUsersPanelOpen(open){
      if(!usersPanelEl)return;
      usersPanelEl.classList.toggle('is-open',open);
      closeUserActionMenu();
      if(open){
        announceLocalUserPresence();
        publishRoomSyncMessage({type:'users-request'});
        renderUsersList();
      }
    }

    optionsSubmenu.addEventListener('click',(e)=>{
      const btn=e.target.closest('.opt-btn[data-opt]');
      if(!btn||btn.dataset.opt!=='users')return;
      const nextOpen=!usersPanelEl?.classList.contains('is-open');
      setOptionsSubmenuOpen(false);
      setUsersPanelOpen(nextOpen);
    });

    let whoDrewSwipeArmed=false;
    let whoDrewResultModalEl=null;

    function ensureWhoDrewResultModal(){
      if(whoDrewResultModalEl)return whoDrewResultModalEl;
      const backdrop=document.createElement('div');
      backdrop.id='wb-who-drew-modal';
      backdrop.style.cssText='position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:rgba(15,23,42,0.55);z-index:70;';
      backdrop.innerHTML=`
        <div style="width:360px;max-width:92vw;background:#1e293b;color:#f8fafc;border:1px solid #475569;border-radius:8px;padding:16px 18px;box-shadow:0 16px 36px rgba(0,0,0,0.45);display:flex;flex-direction:column;gap:12px;">
          <div id="wb-wd-title" style="font-size:15px;font-weight:700;color:#93c5fd;">Who drew this?</div>
          <div id="wb-wd-body" style="font-size:14px;line-height:1.45;color:#f1f5f9;"></div>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px;">
            <button id="wb-wd-close-btn" type="button" style="padding:7px 14px;border-radius:6px;border:1px solid #60a5fa;background:#eff6ff;color:#0f172a;font-size:13px;font-weight:600;cursor:pointer;">OK</button>
          </div>
        </div>`;
      document.body.appendChild(backdrop);
      backdrop.querySelector('#wb-wd-close-btn').addEventListener('click',()=>{
        backdrop.style.display='none';
      });
      backdrop.addEventListener('click',(ev)=>{
        if(ev.target===backdrop)backdrop.style.display='none';
      });
      whoDrewResultModalEl=backdrop;
      return backdrop;
    }

    function showWhoDrewResult(authorName,el){
      const modal=ensureWhoDrewResultModal();
      const titleEl=modal.querySelector('#wb-wd-title');
      const bodyEl=modal.querySelector('#wb-wd-body');
      const tag=el?.tagName?el.tagName.toLowerCase():'element';
      titleEl.textContent='Who drew what?';
      bodyEl.textContent=authorName
        ? `This ${tag} was created by ${authorName}.`
        : `No author recorded yet for this ${tag} (drawn before tracking or locally).`;
      modal.style.display='flex';
    }

    function findElementBySwipeSegment(a,b,cx,cy){
      const candidates=getAllSelectableElements().filter((el)=>!el.classList?.contains('wb-author-tag'));
      for(const el of candidates){
        if(el&&el.parentNode&&doesSegmentTouchElement(a,b,el))return el;
      }
      const hit=findSelectableAtClientPoint(cx,cy);
      if(hit&&!hit.classList?.contains('wb-author-tag'))return hit;
      return null;
    }

    let wbWhoDrewSwipe=null;
    board.addEventListener('pointerdown',(e)=>{
      if(!whoDrewSwipeArmed)return;
      if(e.button!==0&&e.pointerType==='mouse')return;
      e.preventDefault();
      e.stopImmediatePropagation();
      board.setPointerCapture(e.pointerId);
      const pt=screenToWorld(e.clientX,e.clientY);
      wbWhoDrewSwipe={pointerId:e.pointerId,lastPt:pt,matchedEl:null};
    },true);

    board.addEventListener('pointermove',(e)=>{
      if(!whoDrewSwipeArmed||!wbWhoDrewSwipe||e.pointerId!==wbWhoDrewSwipe.pointerId)return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const pt=screenToWorld(e.clientX,e.clientY);
      const hit=findElementBySwipeSegment(wbWhoDrewSwipe.lastPt,pt,e.clientX,e.clientY);
      wbWhoDrewSwipe.lastPt=pt;
      if(hit&&!wbWhoDrewSwipe.matchedEl){
        wbWhoDrewSwipe.matchedEl=hit;
      }
    },true);

    board.addEventListener('pointerup',(e)=>{
      if(!whoDrewSwipeArmed||!wbWhoDrewSwipe||e.pointerId!==wbWhoDrewSwipe.pointerId)return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if(board.hasPointerCapture(e.pointerId))board.releasePointerCapture(e.pointerId);
      const targetEl=wbWhoDrewSwipe.matchedEl||findElementBySwipeSegment(wbWhoDrewSwipe.lastPt,wbWhoDrewSwipe.lastPt,e.clientX,e.clientY);
      wbWhoDrewSwipe=null;
      whoDrewSwipeArmed=false;
      usersWhoDrewBtn?.classList.remove('is-active');
      usersWhoDrewBtn?.setAttribute('aria-pressed','false');
      board.style.cursor='';
      if(targetEl){
        const sid=targetEl?.dataset?.syncId||'';
        const author=sid?elementAuthorsMap.get(sid):'';
        showWhoDrewResult(author,targetEl);
      }
    },true);

    usersWhoDrewBtn?.addEventListener('click',()=>{
      whoDrewSwipeArmed=true;
      usersWhoDrewBtn.classList.add('is-active');
      usersWhoDrewBtn.setAttribute('aria-pressed','true');
      usersPanelEl?.classList.remove('is-open');
      board.style.cursor='crosshair';
      window.alert('Swipe on a line to see who drew that line');
    });

    usersSearchBtn?.addEventListener('click',()=>{
      userSearchOpen=!userSearchOpen;
      usersSearchBtn.classList.toggle('is-active',userSearchOpen);
      usersSearchBtn.setAttribute('aria-pressed',String(userSearchOpen));
      usersSearchBarEl?.classList.toggle('is-open',userSearchOpen);
      if(userSearchOpen){
        usersSearchInputEl?.focus();
      }else{
        userSearchQuery='';
        if(usersSearchInputEl)usersSearchInputEl.value='';
        renderUsersList();
      }
    });

    usersSearchInputEl?.addEventListener('input',()=>{
      userSearchQuery=usersSearchInputEl.value||'';
      renderUsersList();
    });

    document.addEventListener('click',(e)=>{
      if(userActionMenuEl?.classList.contains('is-open')&&!e.target.closest('#user-action-menu')&&!e.target.closest('.user-opts-btn')){
        closeUserActionMenu();
      }
      if(usersPanelEl?.classList.contains('is-open')&&!e.target.closest('#users-panel')&&!e.target.closest('[data-opt="users"]')){
        setUsersPanelOpen(false);
      }
    });

    // Track authors on local draws/adds and incoming sync packets
    const _origPublishForAuthor=publishRoomSyncMessage;
    publishRoomSyncMessage=function(payload){
      const me=getLocalDisplayIdentity();
      const enriched={...payload,authorName:payload.authorName||me.name,authorIsLoggedIn:typeof payload.authorIsLoggedIn==='boolean'?payload.authorIsLoggedIn:me.isLoggedIn};
      if(enriched.syncId)elementAuthorsMap.set(String(enriched.syncId),enriched.authorName);
      if(enriched.item&&enriched.item.syncId)elementAuthorsMap.set(String(enriched.item.syncId),enriched.authorName);
      if(Array.isArray(enriched.elements)){
        enriched.elements.forEach((entry)=>{if(entry&&entry.syncId)elementAuthorsMap.set(String(entry.syncId),enriched.authorName);});
      }
      return _origPublishForAuthor(enriched);
    };

    const _origHandlePacketForUsers=handleIncomingRoomPacket;
    handleIncomingRoomPacket=function(msg){
      if(msg&&msg.senderId&&msg.senderId!==WB_SYNC_PEER_ID){
        const displayName=msg.authorName||msg.name||(`anon.${String(msg.senderId).slice(-4)}`);
        upsertRoomUser({
          peerId:msg.senderId,
          name:displayName,
          isLoggedIn:Boolean(msg.authorIsLoggedIn||msg.isLoggedIn),
          active:msg.type!=='user-leave'
        });
        if(msg.syncId)elementAuthorsMap.set(String(msg.syncId),displayName);
        if(msg.item&&msg.item.syncId)elementAuthorsMap.set(String(msg.item.syncId),displayName);
        if(Array.isArray(msg.elements)){
          msg.elements.forEach((entry)=>{if(entry&&entry.syncId)elementAuthorsMap.set(String(entry.syncId),displayName);});
        }
      }
      if(msg&&msg.type==='users-request'){
        const me=getLocalDisplayIdentity();
        publishRoomSyncMessage({type:'user-presence',peerId:me.peerId,name:me.name,isLoggedIn:me.isLoggedIn,active:true});
      }
      if(msg&&msg.type==='user-presence'&&msg.peerId){
        upsertRoomUser({
          peerId:msg.peerId,
          name:msg.name||getOrCreateAnonId(),
          isLoggedIn:Boolean(msg.isLoggedIn),
          active:msg.active!==false
        });
      }
      if(msg&&msg.type==='user-leave'&&msg.peerId){
        const existing=roomUsersMap.get(msg.peerId);
        if(existing){roomUsersMap.set(msg.peerId,{...existing,active:false});renderUsersList();}
      }
      _origHandlePacketForUsers(msg);
      if(whoDrewWhatEnabled)applyWhoDrewWhatOverlay();
    };

    const _origEnterBoardForUsers=enterBoard;
    enterBoard=async function(code){
      await _origEnterBoardForUsers(code);
      announceLocalUserPresence();
      publishRoomSyncMessage({type:'users-request'});
    };
    window.addEventListener('beforeunload',()=>{
      const me=getLocalDisplayIdentity();
      publishRoomSyncMessage({type:'user-leave',peerId:me.peerId,name:me.name,isLoggedIn:me.isLoggedIn,active:false});
    });
    announceLocalUserPresence();

// --- Online (Green Dot) / Offline (Gray Dot) & Real-Only Remote User Tracking ---
    const ownElementSyncIds = new Set();
    const seenRemoteEventKeys = new Set();

    function setDotOnlineState(dotEl, isOnline) {
      if (!dotEl) return;
      if (isOnline) {
        dotEl.classList.remove('is-idle', 'is-offline');
        dotEl.classList.add('is-online');
        dotEl.style.backgroundColor = '#22c55e';
      } else {
        dotEl.classList.remove('is-online');
        dotEl.classList.add('is-idle', 'is-offline');
        dotEl.style.backgroundColor = '#9ca3af';
      }
    }

    function applyOnlineOfflineDotColors() {
      if (!usersListEl) return;
      const rows = usersListEl.querySelectorAll('.user-row');
      const users = typeof getUniqueRoomUsers === 'function'
        ? getUniqueRoomUsers()
        : Array.from(roomUsersMap.values());
      rows.forEach((row, idx) => {
        const dot = row.querySelector('.user-status-dot');
        const u = users[idx];
        const isOnline = u ? (u.active !== false) : !dot?.classList.contains('is-idle');
        setDotOnlineState(dot, isOnline);
      });
    }

    function isOwnStrokeOrRepeat(msg) {
      if (!msg || typeof msg !== 'object') return true;
      const senderId = String(msg.senderId || '').trim();
      if (!senderId || senderId === WB_SYNC_PEER_ID) return true;

      const sid = String(msg.syncId || msg.item?.syncId || '').trim();
      if (sid && ownElementSyncIds.has(sid)) return true;

      const dedupeKey = [
        senderId,
        String(msg.type || ''),
        sid,
        String(msg.sentAt || '')
      ].join('|');
      if (seenRemoteEventKeys.has(dedupeKey)) return true;
      seenRemoteEventKeys.add(dedupeKey);
      if (seenRemoteEventKeys.size > 2000) {
        const firstKey = seenRemoteEventKeys.values().next().value;
        seenRemoteEventKeys.delete(firstKey);
      }
      return false;
    }

    function isRealRemoteUserMessage(msg) {
      if (isOwnStrokeOrRepeat(msg)) return false;
      const pType = String(msg.type || '');
      const hasExplicitIdentity = Boolean(
        String(msg.userName || msg.username || msg.authorName || msg.name || '').trim()
      );
      const isPresenceOrDraw = [
        'user-presence',
        'stroke-start',
        'stroke-update',
        'stroke-end',
        'item-upsert',
        'batch-upsert'
      ].includes(pType);
      return isPresenceOrDraw && (hasExplicitIdentity || pType === 'user-presence' || Boolean(msg.syncId || msg.item?.syncId));
    }

    const _origRecordAddOwnTrack = recordAdd;
    recordAdd = function (element) {
      if (element && !wbApplyingRemote && typeof ensureElementSyncId === 'function') {
        const sid = ensureElementSyncId(element);
        if (sid) ownElementSyncIds.add(sid);
      }
      return _origRecordAddOwnTrack(element);
    };

    const _origRenderUsersDots = renderUsersList;
    renderUsersList = function () {
      _origRenderUsersDots();
      applyOnlineOfflineDotColors();
    };

    const _origHandlePacketStrictUsers = handleIncomingRoomPacket;
    handleIncomingRoomPacket = function (msg) {
      if (msg && typeof msg === 'object') {
        const pType = String(msg.type || '');
        if ((pType === 'user-leave' || pType === 'presence-leave') && msg.senderId && msg.senderId !== WB_SYNC_PEER_ID) {
          const existing = roomUsersMap.get(msg.senderId);
          if (existing) {
            roomUsersMap.set(msg.senderId, { ...existing, active: false, lastSeen: Date.now() });
            renderUsersList();
          }
        }
        if (isRealRemoteUserMessage(msg)) {
          const rawName = String(msg.userName || msg.username || msg.authorName || msg.name || '').trim();
          const isAnon = !rawName || /^anon[._-]/i.test(rawName);
          const displayName = rawName || ('anon.' + String(msg.senderId).slice(-4));
          roomUsersMap.set(msg.senderId, {
            peerId: msg.senderId,
            name: displayName,
            isAnon,
            isLoggedIn: !isAnon,
            active: pType !== 'user-leave' && pType !== 'presence-leave',
            isYou: false,
            lastSeen: Date.now()
          });
          if (msg.syncId && typeof elementAuthorsMap !== 'undefined') {
            elementAuthorsMap.set(String(msg.syncId), displayName);
          }
          renderUsersList();
          if (typeof syncUsersButtonCount === 'function') syncUsersButtonCount();
        }
      }
      _origHandlePacketStrictUsers(msg);
      applyOnlineOfflineDotColors();
    };

    applyOnlineOfflineDotColors();

    // --- Saved Whiteboards Deduplication & Ownership Normalization ---
    (function fixSavedWhiteboardsOwnership() {
      if (typeof readSavedIndex !== 'function' || typeof writeSavedIndex !== 'function' || typeof renderSavedWhiteboardsList !== 'function') {
        return;
      }

      function normalizeSavedList(rawList) {
        const byId = new Map();
        const currentUser = typeof getCurrentUser === 'function' ? String(getCurrentUser() || '').trim() : '';

        for (const item of Array.isArray(rawList) ? rawList : []) {
          if (!item || !item.id) continue;
          const id = String(item.id).trim();
          if (!id) continue;

          const prev = byId.get(id);
          const ownerId = String(
            item.ownerId ||
            prev?.ownerId ||
            currentUser ||
            ''
          ).trim();

          const itemCount = Math.max(
            Number(item.itemCount) || 0,
            Number(prev?.itemCount) || 0
          );

          const updatedAt = item.updatedAt || prev?.updatedAt || new Date().toISOString();

          byId.set(id, {
            id,
            ownerId,
            itemCount,
            updatedAt
          });
        }

        return Array.from(byId.values()).slice(0, 50);
      }

      const _origWriteSavedIndex = writeSavedIndex;
      writeSavedIndex = function (list) {
        return _origWriteSavedIndex(normalizeSavedList(list));
      };

      const _origReadSavedIndex = readSavedIndex;
      readSavedIndex = function () {
        return normalizeSavedList(_origReadSavedIndex());
      };

      writeSavedIndex(_origReadSavedIndex());
      renderSavedWhiteboardsList();
    })();

