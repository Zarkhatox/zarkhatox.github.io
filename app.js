'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('scene'), ctx = canvas.getContext('2d');
  const detail = $('detail'), search = $('search'), searchClear = $('search-clear');
  const marks = { key:'completionMarks', en:'Completion Marks', titleEn:'Completion Marks', cols:3, cellW:120, cellH:78 };
  const groups = [
    { key:'trinkets', fr:'Trinkets', en:'Trinkets', titleFr:'Trinkets', titleEn:'Trinkets', cols:13, cellW:36, cellH:36 },
    { key:'items', fr:'Objets', en:'Items', titleFr:'Objets passifs', titleEn:'Passive items', cols:30, cellW:36, cellH:36 },
    { key:'active', fr:'Actifs', en:'Active', titleFr:'Objets actifs', titleEn:'Active items', cols:30, cellW:36, cellH:36 },
    { key:'stats', en:'Attributes', hiddenNav:true, cols:7, cellW:36, cellH:36 },
    { key:'characters', fr:'Personnages et attributs', en:'Characters & Attributes', titleEn:'Characters & Attributes', cols:6, cellW:76, cellH:64 },
    { key:'pickups', fr:'Butin', en:'Pickups', titleFr:'Ramassables', titleEn:'Pickups', cols:5, cellW:36, cellH:36 },
    { key:'chests', parent:'pickups', fr:'Coffres', en:'Chests', titleFr:'Coffres', titleEn:'Chests', hiddenNav:true, cols:3, cellW:56, cellH:50 },
    { key:'rooms', en:'Rooms', titleEn:'Rooms', cols:6, cellW:76, cellH:76 },
    { key:'transformations', en:'Transformations', titleEn:'Transformations', cols:6, cellW:76, cellH:76 },
    marks
  ];
  const titles = {'Effect':'Effet','Effects':'Effets','Notes':'Notes','Interactions':'Interactions','Synergies':'Synergies','Unlock method':'Déblocage','Overview':'Présentation','Starting health':'Santé de départ','Stats':'Statistiques','Starting items':'Équipement de départ','Strategy':'Stratégie','General Strategies':'Stratégies','Item Interactions':'Interactions avec les objets','Item interactions':'Interactions avec les objets','Unlockable Items':'Objets à débloquer','Unlockable Achievements':'Succès à débloquer','Unlockable achievements':'Succès à débloquer','Unlockable Starting Items':'Objets de départ à débloquer','Trivia':'Anecdotes','Gallery':'Galerie','Favored Items':'Objets favorables','Favored items':'Objets favorables','Disfavored Items':'Objets défavorables','Unfavored items':'Objets défavorables','Good Items':'Objets utiles','Good items':'Objets utiles','Helpful Items':'Objets utiles','Helpful items':'Objets utiles','Bad Items':'Objets déconseillés','Bad items':'Objets déconseillés','Favorable items':'Objets favorables','Unfavorable items':'Objets défavorables','Unfavorable Items':'Objets défavorables','Neutral Items':'Objets neutres','Ineffective Items':'Objets sans effet','Situational Items':'Objets situationnels','Situational items':'Objets situationnels','Unlocking The Lost since Afterbirth':'Débloquer The Lost depuis Afterbirth','Unlocking The Lost in Rebirth':'Débloquer The Lost dans Rebirth','Notes on unlocking The Lost':'Notes sur le déblocage de The Lost','File Manipulation':'Modification des fichiers','Helpful Seeds For Rebirth':'Seeds utiles pour Rebirth','Shops':'Boutiques','Unlocking The Forgotten':'Débloquer The Forgotten','Poop Varieties':'Types de crottes','Throwable':'Peuvent être lancées','Non-Throwable':'Ne peuvent pas être lancées','Blood Clots':'Caillots de sang','Positive':'Avantages','Negative':'Inconvénients','Items':'Objets','Item Exclusion':"Exclusion d'objets",'Excluded Items':'Objets exclus','Offensive items':'Objets offensifs','Item quality':'Qualité des objets','Activated Collectibles':'Objets activables','Passive Collectibles':'Objets passifs'};
  titles.Interaction = 'Interaction';
  titles.Requirements = 'Conditions';
  const state = { lang:/^fr(?:-|$)/i.test(navigator.language || '')?'fr':'en', version:'plus', scale:1, targetScale:1, zoomLevel:1, x:0, y:0, targetX:0, targetY:0, anchorX:0, anchorY:0, selected:null, hovered:null, displayed:null, active:'trinkets', query:'', pool:null, pools:[], trinketSource:null, trinketSources:[], matchingCount:0, searchAnimating:[], dragging:false, pointer:null, entries:[], images:new Map(), details:null, width:0, height:0, dpr:1, last:0, frameId:null };
  try { const saved = JSON.parse(localStorage.getItem('wikisaac-web-settings') || '{}'); if (['fr','en'].includes(saved.lang)) state.lang=saved.lang; if (['rep','plus','all'].includes(saved.version)) state.version=saved.version; } catch (_) {}
  const tr = (fr,en) => state.lang === 'fr' ? fr : en;
  const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/gi,'oe').toLowerCase();
  const unescape = s => s.replace(/\\([tnr\\]|.)/g, (_,c) => ({t:'\t',n:'\n',r:'\r','\\':'\\'}[c] ?? c));
  const rows = s => s.split(/\r?\n/).filter(Boolean).map(line => line.split('\t').map(unescape));
  const trinketSourcesTop = 52;
  const brandImage = new Image();
  brandImage.onload = () => alignFixedSprites();
  brandImage.src = 'assets/isaac-head.png';
  const read = async path => { const r=await fetch('data/'+path); if (!r.ok) throw new Error(path+' : '+r.status); return r.text(); };
  const save = () => { try { localStorage.setItem('wikisaac-web-settings', JSON.stringify({lang:state.lang,version:state.version})); } catch (_) {} };
  const add = (group, id, name, img, extra={}) => { const entry = {group,id:Number(id),name,img,anim:0,searchVisibility:1,...extra}; entry.searchText=normalize(`${entry.name} ${entry.frName||''} ${entry.id}`); state.entries.push(entry); return entry; };
  function invalidate() {
    if (state.frameId!==null || document.hidden) return;
    state.last=performance.now();
    state.frameId=requestAnimationFrame(frame);
  }
  function layout() {
    const byKey = Object.fromEntries(groups.map(g => [g.key,g]));
    const trinkets=byKey.trinkets, items=byKey.items, active=byKey.active, pickups=byKey.pickups, chests=byKey.chests, stats=byKey.stats, chars=byKey.characters;
    Object.assign(items,{x:0,y:0,gridTop:trinketSourcesTop+4+Math.ceil((state.pools.length+1)/items.cols)*36}); Object.assign(trinkets,{x:items.cols*items.cellW+32,y:0,gridTop:trinketSourcesTop+4+Math.ceil((state.trinketSources.length+1)/trinkets.cols)*36});
    Object.assign(active,{x:items.x,y:items.y+items.gridTop+Math.ceil(items.entries.length/items.cols)*items.cellH+24,gridTop:52});
    Object.assign(stats,{x:trinkets.x+trinkets.cols*trinkets.cellW+32,y:0,gridTop:52});
    Object.assign(chars,{x:stats.x,y:stats.y,gridTop:stats.gridTop+Math.ceil(stats.entries.length/stats.cols)*stats.cellH+12});
    Object.assign(pickups,{x:trinkets.x,y:trinkets.gridTop+Math.ceil(trinkets.entries.length/trinkets.cols)*trinkets.cellH+24});
    Object.assign(chests,{x:pickups.x+pickups.cols*pickups.cellW+32,y:pickups.y});
    const transformations=byKey.transformations, rooms=byKey.rooms;
    const bottom=g=>g.y+(g.gridTop ?? 42)+Math.ceil(g.entries.length/g.cols)*g.cellH;
    Object.assign(rooms,{x:trinkets.x,y:Math.max(bottom(pickups),bottom(chests))+24,gridTop:52});
    Object.assign(transformations,{x:chars.x,y:bottom(chars)+24,gridTop:52});
    Object.assign(marks,{x:chars.x,y:bottom(transformations)+24,gridTop:52});
    for (const g of groups) g.entries.forEach((entry,i) => { entry.x=g.x+(i%g.cols)*g.cellW+g.cellW/2; entry.y=g.y+(g.gridTop ?? 42)+Math.floor(i/g.cols)*g.cellH+g.cellH/2; });
  }
  function markIcon(key, hard=false, tainted=false) {
    const prefix=key==='Void' || key==='Marks' ? (tainted?'Tainted_':'Repentance_') : '';
    return `data/completion_marks/${prefix}Completion_${key}${hard?'_Hard':''}.png`;
  }
  async function load() {
    const files=['trinkets.tsv','items.tsv','item_descriptions.tsv','active_items.tsv','reference.tsv','characters.tsv','details.json','item_pools.json','active_item_pools.json','trinket_obtainment.json','completion_marks.json','rooms.json','transformations.json','item_color_order.json','active_color_order.json','trinket_color_order.json'];
    const all=await Promise.all(files.map(read));
    const [tsv,items,descs,active,refs,characters,details,pools,activePools,trinketSources,completion,rooms,transformations,itemColorOrder,activeColorOrder,trinketColorOrder]=all;
    state.details=JSON.parse(details);
    const {marks:objectives,rewards}=JSON.parse(completion);
    const activePoolData=JSON.parse(activePools).pools;
    state.pools=JSON.parse(pools).pools.map(pool=>({...pool,ids:new Set([...pool.items,...activePoolData[pool.id]])}));
    state.trinketSources=JSON.parse(trinketSources).sources.map(source=>({...source,ids:new Set(source.items)}));
    const descMap=new Map(rows(descs).map(r=>[Number(r[0]),r]));
    const activeIds=new Set(rows(active).map(r=>Number(r[0])));
    for (const r of rows(tsv).slice(1)) { if (r.length<6) continue; const d=state.details.trinkets[r[0]] || {}; add('trinkets',r[0],r[1],`data/icons/${r[0]}.png`,{frName:d.nameFr || '',quote:r[2]}); }
    for (const r of rows(items)) { const d=descMap.get(Number(r[0])) || []; add(activeIds.has(Number(r[0]))?'active':'items',r[0],r[1],`data/items/collectibles_${r[0].padStart(3,'0')}.png`,{frName:d[5]||'',descriptions:d}); }
    for (const r of rows(refs)) { if (r.length<7) continue; add(r[1]==='pickup'?(r[2]==='chest'?'chests':'pickups'):'stats',r[0],r[3],`data/reference_icons/${r[0]}.png`,{frName:r[4],descriptions:[r[0],r[5],r[5],r[6],r[6],r[4]]}); }
    for (const r of rows(characters)) add('characters',r[0],r[1],`data/character_icons/${r[0]}.png`,{rewards:rewards[r[0]],tainted:r[1].startsWith('Tainted '),companion:[20015,20032].includes(Number(r[0]))?`data/character_companions/${r[0]}.png`:null});
    for (const objective of objectives) {
      const {id,key,name,symbol,aliases=''}=objective;
      const entry=add(marks.key,id,name,markIcon(key),{...objective,hard:markIcon(key,true)});
      entry.searchText+=normalize(` ${symbol.en} ${symbol.fr} ${aliases} Completion Marks Marques de complétion Marque de complétion completionmarks`);
    }
    for (const room of JSON.parse(rooms)) add('rooms',room.id,room.name,`data/rooms/${room.image}`,{...room,frName:room.frName});
    for (const transformation of JSON.parse(transformations)) {
      const entry=add('transformations',transformation.id,transformation.name,`data/transformations/${transformation.image}`,{...transformation});
      entry.searchText+=normalize(' '+transformation.sections.flatMap(section=>section.lines.map(line=>line.en+' '+line.fr)).join(' '));
    }
    for (const group of groups) group.entries=state.entries.filter(e=>e.group===group.key);
    // Keep unlisted new items visible at the end until the color order is regenerated.
    for (const [key,order] of [['items',itemColorOrder],['active',activeColorOrder],['trinkets',trinketColorOrder]]) {
      const colorRanks=new Map(JSON.parse(order).map((id,index)=>[id,index]));
      groups.find(group=>group.key===key).entries.sort((a,b)=>(colorRanks.get(a.id) ?? Infinity)-(colorRanks.get(b.id) ?? Infinity) || a.id-b.id);
    }
    layout(); applySearch(); buildNav(); buildPools(); buildTrinketSources(); resize(); resetCamera(true); updateStatus(); invalidate();
  }
  function imageFor(path) {
    if (!path) return null;
    if (!state.images.has(path)) { const img=new Image(); state.images.set(path,img); img.onload=invalidate; img.src=path; }
    const img=state.images.get(path); return img.complete && img.naturalWidth ? img : null;
  }
  function imageDivisor(entry,img) {
    if (entry.group==='items'||entry.group==='active') return img.naturalWidth/32;
    if (entry.group==='rooms') return img.naturalWidth<32 ? img.naturalWidth/32 : Math.max(1,img.naturalWidth/64,img.naturalHeight/48);
    if (entry.group==='transformations') return Math.max(1,img.naturalWidth/48,img.naturalHeight/52);
    return 1;
  }
  // Les ombres Canvas sont coûteuses à recalculer pour chaque sprite à chaque
  // déplacement. On les compose une seule fois à la taille native de la grille.
  function spriteFor(entry, img) {
    if (entry.sprite) return entry.sprite;
    const divisor=imageDivisor(entry,img);
    const width=img.naturalWidth/divisor, height=img.naturalHeight/divisor;
    const sprite=document.createElement('canvas');
    sprite.width=width+2; sprite.height=height+2;
    const c=sprite.getContext('2d');
    c.imageSmoothingEnabled=false;
    c.shadowColor='#4f3d2c75'; c.shadowBlur=0; c.shadowOffsetX=2; c.shadowOffsetY=2;
    c.drawImage(img,0,0,width,height);
    entry.sprite=sprite;
    return sprite;
  }
  // Le masque est créé à l'échelle logique : un pixel de contour correspond
  // ainsi à un pixel de sprite, y compris pour les objets stockés en 64 × 64.
  function outlineFor(entry, img, companion=false) {
    const key=companion?'companionOutline':'outline';
    if (entry[key]) return entry[key];
    const divisor=companion?1:imageDivisor(entry,img);
    const width=img.naturalWidth/divisor, height=img.naturalHeight/divisor;
    const mask=document.createElement('canvas'); mask.width=width; mask.height=height;
    const m=mask.getContext('2d'); m.imageSmoothingEnabled=false;
    m.drawImage(img,0,0,width,height); m.globalCompositeOperation='source-in';
    m.fillStyle='#fffdf3'; m.fillRect(0,0,width,height);
    const outline=document.createElement('canvas'); outline.width=width+2; outline.height=height+2;
    const c=outline.getContext('2d');
    for (const [x,y] of [[0,1],[2,1],[1,0],[1,2]]) c.drawImage(mask,x,y);
    entry[key]=outline;
    return outline;
  }
  function buildNav() {
    const nav=$('navigation'); nav.replaceChildren();
    for (const group of groups) { if (group.hiddenNav) continue; const b=document.createElement('button'); b.type='button'; b.textContent=group.en; b.className=state.active===group.key?'active':''; b.addEventListener('click',()=>goTo(group.key)); nav.append(b); }
    const road=document.createElement('button'); road.type='button'; road.textContent='Road to Dead God'; road.className=state.active==='road'?'active':''; road.addEventListener('click',showRoad); nav.append(road);
    search.placeholder=tr('Rechercher un objet...','Search for an item...'); search.setAttribute('aria-label',tr('Rechercher','Search'));
    searchClear.title=tr('Effacer la recherche','Clear search'); searchClear.setAttribute('aria-label',searchClear.title);
    $('ad-slot').setAttribute('aria-label',tr('Espace publicitaire','Advertising space'));
    $('settings-button').title=tr('Options','Settings');
    $('feedback-button').textContent=tr('Effectuer un retour','Send feedback');
    $('road-credit').textContent=tr('Image créée par u/imivani','Image created by u/imivani');
  }
  function updatePoolButtons() {
    for (const container of document.querySelectorAll('.pool-scene-buttons')) for (const button of container.children) button.setAttribute('aria-pressed',String(button.dataset.pool===(state.pool?.id || '')));
  }
  // Coordonnées des icônes de 13 × 13 pixels dans la planche d'IsaacGuru.
  const poolPositions={treasure:[0,16],shop:[13,16],boss:[26,16],devil:[39,16],angel:[52,16],secret:[39,29],library:[65,16],shellGame:[78,16],goldenChest:[91,16],redChest:[104,16],beggar:[117,16],demonBeggar:[130,16],curse:[143,16],keyMaster:[156,16],batteryBum:[169,16],momsChest:[182,16],greedTreasure:[195,16],greedBoss:[208,16],greedShop:[221,16],greedCurse:[234,16],greedDevil:[0,29],greedAngel:[13,29],greedSecret:[26,29],craneGame:[130,29],ultraSecret:[52,29],bombBum:[65,29],planetarium:[78,29],oldChest:[91,29],babyShop:[104,29],woodenChest:[117,29],rottenBeggar:[143,29]};
  function poolIcon(pool) {
    const outer=make('span','pool-icon'); outer.setAttribute('aria-hidden','true');
    const sprite=make('span','pool-icon-sprite');
    const [x,y]=poolPositions[pool.id]; sprite.style.backgroundPosition=`-${x}px -${y}px`;
    outer.append(sprite); return outer;
  }
  function buildPools() {
    const container=$('item-pool-buttons'); container.replaceChildren();
    container.setAttribute('aria-label',tr('Pools d’objets','Item pools'));
    for (const pool of [null,...state.pools]) {
      const button=make('button');
      const label=pool ? pool[state.lang] : tr('Tous les objets','All items');
      if (pool) button.append(poolIcon(pool));
      else { const icon=make('span','pool-icon-all','✦'); icon.setAttribute('aria-hidden','true'); button.append(icon); }
      button.append(make('span','trinket-tooltip',label));
      button.type='button'; button.dataset.pool=pool?.id || ''; button.setAttribute('aria-label',label);
      button.addEventListener('click',()=>selectPool(pool)); container.append(button);
    }
    updatePoolButtons();
  }
  function selectPool(pool) {
    state.pool=state.pool===pool ? null : pool;
    applySearch();
    if (state.hovered && !matches(state.hovered)) state.hovered=null;
    if (state.selected && !matches(state.selected)) state.selected=null;
    showDetail(state.hovered || state.selected);
    updatePoolButtons(); updateStatus();
    invalidate();
  }
  function updateTrinketButtons() {
    for (const button of $('trinket-buttons').children) button.setAttribute('aria-pressed',String(button.dataset.source===(state.trinketSource?.id || '')));
    $('status').title=state.trinketSource ? state.trinketSource['note_'+state.lang] : '';
  }
  function buildTrinketSources() {
    const container=$('trinket-buttons'); container.replaceChildren();
    container.setAttribute('aria-label',tr('Sources des trinkets','Trinket sources'));
    for (const source of [null,...state.trinketSources]) {
      const button=make('button');
      const label=source ? source[state.lang] : tr('Tous les trinkets','All trinkets');
      if (source) { const icon=make('img'); icon.src=source.icon; icon.alt=''; button.append(icon); }
      else { const icon=make('span','pool-icon-all','✦'); icon.setAttribute('aria-hidden','true'); button.append(icon); }
      button.append(make('span','trinket-tooltip',label));
      button.type='button'; button.dataset.source=source?.id || ''; button.setAttribute('aria-label',label);
      button.addEventListener('click',()=>selectTrinketSource(source)); container.append(button);
    }
    updateTrinketButtons();
  }
  function selectTrinketSource(source) {
    state.trinketSource=state.trinketSource===source ? null : source;
    applySearch();
    if (state.hovered && !matches(state.hovered)) state.hovered=null;
    if (state.selected && !matches(state.selected)) state.selected=null;
    showDetail(state.hovered || state.selected);
    updateTrinketButtons(); updateStatus();
    if (state.trinketSource && state.active!=='trinkets') goTo('trinkets');
    invalidate();
  }
  function alignFixedSprites() {
    const dpr=window.devicePixelRatio || 1, scale=WikiScene.pixelScale(1,dpr);
    for (const sprite of document.querySelectorAll('.brand-mark, .gold-row canvas')) {
      const logo=sprite.classList.contains('brand-mark');
      // La tête est dessinée à 2× sa taille native : chaque pixel reste
      // visible et carré, même sur les écrans à densité fractionnaire.
      sprite.style.width=(logo ? 2*(brandImage.naturalWidth || 32) : 32)*scale+'px';
      sprite.style.height=(logo ? 2*(brandImage.naturalHeight || 32) : 32)*scale+'px';
      if (logo && brandImage.complete && brandImage.naturalWidth) {
        const physicalScale=2*Math.max(1,Math.round(dpr));
        const width=brandImage.naturalWidth*physicalScale, height=brandImage.naturalHeight*physicalScale;
        if (sprite.width!==width) sprite.width=width;
        if (sprite.height!==height) sprite.height=height;
        const brandContext=sprite.getContext('2d');
        brandContext.clearRect(0,0,width,height);
        brandContext.imageSmoothingEnabled=false;
        brandContext.drawImage(brandImage,0,0,sprite.width,sprite.height);
      }
      sprite.style.transform='';
      const rect=sprite.getBoundingClientRect();
      sprite.style.transform=`translate(${(Math.round(rect.left*dpr)-rect.left*dpr)/dpr}px,${(Math.round(rect.top*dpr)-rect.top*dpr)/dpr}px)`;
    }
  }
  function resize() {
    if (!$('road-view').hidden) return;
    const rect=canvas.getBoundingClientRect(), dpr=window.devicePixelRatio || 1;
    if (dpr!==state.dpr) {
      const ratio=WikiScene.pixelScale(1,dpr)/WikiScene.pixelScale(1,state.dpr);
      if (state.scale===state.targetScale && !state.pointer) {
        state.anchorX=state.width/2; state.anchorY=state.height/2;
      }
      WikiScene.zoomAt(state,state.scale*ratio);
      state.targetScale=WikiScene.pixelScale(state.zoomLevel,dpr);
    }
    state.width=rect.width; state.height=rect.height; state.dpr=dpr;
    const markWidth=Math.max(100,Math.min(120,Math.floor((rect.width-8)/marks.cols)));
    if (marks.entries && markWidth!==marks.cellW) {
      marks.cellW=markWidth;
      layout();
    }
    const width=Math.max(1,Math.round(rect.width*state.dpr)), height=Math.max(1,Math.round(rect.height*state.dpr));
    if(canvas.width!==width) canvas.width=width;
    if(canvas.height!==height) canvas.height=height;
    alignFixedSprites(); invalidate();
  }
  function viewportCenter() { const panel = !detail.hidden && innerWidth > 600 ? detail.getBoundingClientRect().width + 25 : 0; return {x:(state.width-panel)/2+(detail.classList.contains('detail-left')?panel:0),y:state.height/2}; }
  function resetCamera(immediate=false) {
    const center=WikiScene.sceneCenter(groups); if(!center)return;
    state.zoomLevel=1; state.targetScale=WikiScene.pixelScale(1,state.dpr);
    const c={x:state.width/2,y:state.height/2}; state.anchorX=c.x; state.anchorY=c.y;
    $('zoom-label').textContent='1×';
    if(immediate) state.scale=state.targetScale;
    state.navigationDuringZoom=state.scale!==state.targetScale?{all:true,...center}:null;
    const target=WikiScene.centerTarget(state,center.x,center.y,c);
    state.targetX=target.x; state.targetY=target.y;
    if(immediate) { state.x=target.x; state.y=target.y; }
    invalidate();
  }
  function goTo(key) {
    const g=groups.find(g=>g.key===key); if (!g || !g.entries) return;
    if (!$('road-view').hidden) {
      $('road-view').hidden=true; $('scene-shell').hidden=false; search.closest('.search').hidden=false;
      resize();
    }
    state.active=key;
    applySearch();
    state.navigationDuringZoom=state.scale!==state.targetScale ? g : null;
    const target=WikiScene.groupTarget(state,g,viewportCenter());
    state.targetX=target.x; state.targetY=target.y;
    buildNav(); updateStatus(); invalidate();
  }
  function showRoad() {
    if (!$('road-view').hidden) {
      leaveRoad();
      return;
    }
    state.active='road'; state.selected=null; state.hovered=null; showDetail(null);
    $('scene-shell').hidden=true; search.closest('.search').hidden=true; $('road-view').hidden=false;
    buildNav();
  }
  function leaveRoad() {
    $('road-view').hidden=true; $('scene-shell').hidden=false; search.closest('.search').hidden=false;
    state.active='trinkets';
    resize(); applySearch(); resetCamera(); buildNav(); updateStatus();
  }
  function centerEntry(entry) { state.navigationDuringZoom=null; const c=viewportCenter(); state.targetX=c.x-entry.x*state.scale; state.targetY=c.y-entry.y*state.scale; }
  function zoom(delta,x,y) {
    const next=WikiScene.zoomTargetLevel(state.zoomLevel,delta); if(next===state.zoomLevel) return;
    state.navigationDuringZoom=null;
    state.zoomLevel=next; state.targetScale=WikiScene.pixelScale(next,state.dpr); state.anchorX=x; state.anchorY=y; $('zoom-label').textContent=next+'×'; invalidate();
  }
  function updateStatus() {
    if (!state.entries.length) return;
    const matching=state.matchingCount;
    const showTrinkets=state.trinketSource && state.active==='trinkets';
    const showPool=state.pool && ['items','active'].includes(state.active);
    $('status').textContent=showTrinkets ? tr(`${matching} trinket${matching===1?'':'s'} pour cette source`,`${matching} trinket${matching===1?'':'s'} for this source`) : showPool ? tr(`${matching} objet${matching===1?'':'s'} dans ce pool`,`${matching} item${matching===1?'':'s'} in this pool`) : state.query ? tr(`${matching} résultat${matching===1?'':'s'}`,`${matching} result${matching===1?'':'s'}`) : tr(`${state.entries.length} élément${state.entries.length===1?'':'s'}`,`${state.entries.length} item${state.entries.length===1?'':'s'}`);
  }
  function matches(e) { return e.searchMatch; }
  function applySearch() {
    let count=0, only=null;
    state.searchAnimating=[];
    for (const entry of state.entries) {
      const textMatch=!state.query || entry.searchText.includes(state.query);
      const collectible=entry.group==='items' || entry.group==='active';
      const trinket=entry.group==='trinkets';
      const sourceMatch=!state.trinketSource || !trinket || (state.trinketSource.random ? !state.trinketSource.ids.has(entry.id) : state.trinketSource.ids.has(entry.id));
      entry.searchMatch=textMatch && (!state.pool || !collectible || state.pool.ids.has(entry.id)) && sourceMatch;
      const countTrinkets=state.trinketSource && state.active==='trinkets';
      const countCollectibles=state.pool && ['items','active'].includes(state.active);
      if (entry.searchMatch && (countTrinkets ? trinket : countCollectibles ? collectible : true)) { count++; only=entry; }
      if (entry.searchVisibility !== (entry.searchMatch?1:0)) state.searchAnimating.push(entry);
    }
    state.matchingCount=count;
    return count===1 ? only : null;
  }
  // Les deux difficultés partagent la même case et la même fiche.
  function drawMark(entry, normal, sx, sy) {
    const hard=imageFor(entry.hard);
    if (!hard) return;
    const scale=state.scale, snap=n=>Math.round(n*state.dpr)/state.dpr;
    const size=(32*scale+8*entry.anim)*WikiScene.searchScale(entry.searchVisibility);
    const height=size*normal.naturalHeight/normal.naturalWidth;
    const top=snap(sy-9*scale-height/2), gap=2*scale;
    ctx.save();
    ctx.globalAlpha=.18+.82*entry.searchVisibility;
    ctx.drawImage(normal,snap(sx-gap-size),top,size,height);
    ctx.drawImage(hard,snap(sx+gap),top,size,height);
    ctx.textAlign='center';
    ctx.fillStyle=entry.anim ? '#944b3f' : '#59483a';
    ctx.font=`700 ${11*scale}px "DejaVu Sans"`;
    ctx.fillText(entry.label || entry.name,sx,sy+25*scale,(marks.cellW-4)*scale);
    ctx.restore();
  }
  function drawImage(entry, now) {
    const sx=state.x+entry.x*state.scale, sy=state.y+entry.y*state.scale;
    if (sx < -300 || sx > state.width+300 || sy < -300 || sy > state.height+300) return false;
    const img=imageFor(entry.img); if (!img) return false;
    const isHovered=state.hovered===entry, isSelected=state.selected===entry;
    const desired=(isHovered?1:0)+(isSelected?1:0), dt=Math.min(1,(now-state.last)/60); entry.anim += (desired-entry.anim)*dt;
    if (Math.abs(entry.anim-desired)<.005) entry.anim=desired;
    if (entry.group===marks.key) {
      drawMark(entry,img,sx,sy);
      return entry.anim!==desired;
    }
    const sizeScale=(state.scale+entry.anim*WikiScene.pixelScale(1,state.dpr))*WikiScene.searchScale(entry.searchVisibility), divisor=imageDivisor(entry,img);
    const w=img.naturalWidth/divisor*sizeScale,h=img.naturalHeight/divisor*sizeScale;
    const companion=entry.companion ? imageFor(entry.companion) : null;
    const companionWidth=companion ? companion.naturalWidth*sizeScale : 0;
    const gap=companion ? 4*sizeScale : 0;
    if (sx+w < -50 || sx-w > state.width+50 || sy+h < -50 || sy-h > state.height+50) return false;
    const snap=n=>Math.round(n*state.dpr)/state.dpr;
    const x=snap(sx-(w+gap+companionWidth)/2),y=snap(sy-h/2);
    ctx.globalAlpha=.18+.82*entry.searchVisibility;
    const sprite=spriteFor(entry,img);
    ctx.drawImage(sprite,x,y,sprite.width*sizeScale,sprite.height*sizeScale);
    const highlighted=(isHovered||isSelected) && matches(entry);
    if (highlighted) {
      const outline=outlineFor(entry,img);
      ctx.drawImage(outline,x-sizeScale,y-sizeScale,outline.width*sizeScale,outline.height*sizeScale);
      ctx.drawImage(img,x,y,w,h);
    }
    if(companion) {
      const companionX=snap(x+w+gap), companionY=snap(sy-companion.naturalHeight*sizeScale/2);
      if(highlighted) {
        const outline=outlineFor(entry,companion,true);
        ctx.drawImage(outline,companionX-sizeScale,companionY-sizeScale,outline.width*sizeScale,outline.height*sizeScale);
      }
      ctx.drawImage(companion,companionX,companionY,companionWidth,companion.naturalHeight*sizeScale);
    }
    ctx.globalAlpha=1;
    return entry.anim!==desired;
  }
  function frame(now) {
    state.frameId=null;
    if (state.targetScale!==state.scale) {
      let next=state.scale+(state.targetScale-state.scale)*Math.min(1,(now-state.last)/65);
      if(Math.abs(next-state.targetScale)<.003) next=state.targetScale;
      WikiScene.zoomAt(state,next);
    }
    if (state.navigationDuringZoom) {
      const navigation=state.navigationDuringZoom;
      const target=navigation.all ? WikiScene.centerTarget(state,navigation.x,navigation.y,{x:state.width/2,y:state.height/2}) : WikiScene.groupTarget(state,navigation,viewportCenter());
      state.targetX=target.x; state.targetY=target.y;
      if (state.scale===state.targetScale) state.navigationDuringZoom=null;
    }
    const cameraMoving=WikiScene.advanceCamera(state,(now-state.last)/1000);
    // L'emplacement fait partie de la scène, au-dessus des premières grilles.
    const adX=Math.round(state.x*state.dpr)/state.dpr;
    const adY=Math.round((state.y-130*state.scale)*state.dpr)/state.dpr;
    $('ad-slot').style.transform=`translate(${adX}px,${adY}px) scale(${state.scale})`;
    const trinketGroup=groups.find(g=>g.key==='trinkets');
    const filterX=Math.round((state.x+trinketGroup.x*state.scale)*state.dpr)/state.dpr, filterY=Math.round((state.y+(trinketGroup.y+trinketSourcesTop)*state.scale)*state.dpr)/state.dpr;
    $('trinket-buttons').style.transform=`translate(${filterX}px,${filterY}px) scale(${state.scale})`;
    const itemGroup=groups.find(g=>g.key==='items'), itemFilterX=Math.round((state.x+itemGroup.x*state.scale)*state.dpr)/state.dpr;
    $('item-pool-buttons').style.transform=`translate(${itemFilterX}px,${filterY}px) scale(${state.scale})`;
    ctx.setTransform(state.dpr,0,0,state.dpr,0,0);ctx.clearRect(0,0,state.width,state.height);ctx.imageSmoothingEnabled=false;
    for (const g of groups) {
      if (!g.titleEn) continue;
      const x=state.x+g.x*state.scale,y=state.y+(g.y+36)*state.scale;
      const width=g.cols*g.cellW*state.scale;
      if(x < state.width && x+width > 0 && y > -80 && y < state.height+80) {
        ctx.fillStyle='#59483a';
        ctx.font=`700 ${36*state.scale}px "DejaVu Sans"`;
        if (g===marks) ctx.fillText(g.titleEn,x,y,width);
        else ctx.fillText(g.titleEn,x,y);
      }
    }
    let animating=cameraMoving || state.targetScale!==state.scale;
    const searchBlend=1-Math.exp(-12*Math.min((now-state.last)/1000,.1));
    let pending=0;
    for(const entry of state.searchAnimating) {
      const target=entry.searchMatch?1:0;
      entry.searchVisibility+=(target-entry.searchVisibility)*searchBlend;
      if(Math.abs(entry.searchVisibility-target)<.001) entry.searchVisibility=target;
      else state.searchAnimating[pending++]=entry;
    }
    state.searchAnimating.length=pending;
    if(pending) animating=true;
    for(const g of groups) {
      if(!g.entries) continue;
      const visible=WikiScene.visibleCells(state,g,300);
      if(!visible) continue;
      for(let row=visible.firstRow;row<=visible.lastRow;row++) {
        for(let col=visible.firstCol;col<=visible.lastCol;col++) {
          const entry=g.entries[row*g.cols+col];
          if(entry && entry!==state.hovered && entry!==state.selected) animating=drawImage(entry,now)||animating;
        }
      }
    }
    if(state.selected && state.selected!==state.hovered) animating=drawImage(state.selected,now)||animating;
    if(state.hovered) animating=drawImage(state.hovered,now)||animating;
    state.last=now;
    if(animating && state.frameId===null && !document.hidden) state.frameId=requestAnimationFrame(frame);
  }
  function hit(x,y) {
    let best=null, dist=Infinity;
    for(const e of state.entries) { if(!matches(e)) continue; const g=groups.find(g=>g.key===e.group);const dx=(x-state.x)/state.scale-e.x,dy=(y-state.y)/state.scale-e.y;if(Math.abs(dx)>g.cellW/2||Math.abs(dy)>g.cellH/2) continue;const d=dx*dx+dy*dy;if(d<dist){best=e;dist=d;} }
    return best;
  }
  function setHover(entry) { if(state.hovered===entry)return;state.hovered=entry;showDetail(entry||state.selected);invalidate(); }
  function make(tag,classname,text) { const el=document.createElement(tag);if(classname)el.className=classname;if(text!==undefined)el.textContent=text;return el; }
  function icon(src) {
    const img=make('img');
    img.src=src; img.alt='';
    return img;
  }
  function markReward(character,mark) {
    const {rewards,tainted}=character;
    if (mark?.key==='Greed' && !tainted) return `Greed · ${rewards.Greed}\nGreedier · ${rewards.Greedier}`;
    const key=tainted && mark?.taintedKey ? mark.taintedKey : mark?.key;
    const reward=rewards[key || 'Full'];
    if (!reward) return tr('Aucune récompense individuelle','No individual reward');
    return typeof reward==='string' ? reward : reward[state.lang];
  }
  function markCondition(mark,tainted) {
    if (!mark) return tainted
      ? tr('Complétez les 34 post-it en Difficile, Greedier compris, pour obtenir Death Certificate.','Complete all 34 notes on Hard, including Greedier, for Death Certificate.')
      : tr('Complétez les 17 post-it classiques en Difficile, Greedier compris, pour obtenir Mega Mush.','Complete all 17 regular notes on Hard, including Greedier, for Mega Mush.');
    if (tainted) {
      if (mark.taintedKey==='Path') return tr('Réunissez les marques d’Isaac, de ???, de Satan et du Bélier avec le même personnage.','Earn the Isaac, ???, Satan and The Lamb marks with the same character.');
      if (mark.taintedKey==='Timed') return tr('Terminez Boss Rush et battez Hush avec le même personnage.','Clear Boss Rush and defeat Hush with the same character.');
      if (mark.key==='Greed') return tr('Récompense en Greedier uniquement.','Greedier only.');
      if (mark.key==='Heart') return tr('Le cœur en Difficile compte pour Death Certificate.','The Hard heart counts towards Death Certificate.');
    } else {
      if (mark.key==='Heart') return tr('Seul le mode Difficile débloque ces récompenses.','These rewards require Hard mode.');
      if (mark.key==='Brimstone') return tr('Battez Méga Satan avec les 17 personnages classiques pour débloquer Mega Blast.','Defeat Mega Satan with all 17 regular characters to unlock Mega Blast.');
    }
    return '';
  }
  function showCharacterMarks(character) {
    const box=make('section','detail-section character-marks');
    const picker=make('div','mark-picker'), info=make('div','mark-info');
    const title=tr('Marques de complétion','Completion marks');
    picker.setAttribute('role','group'); picker.setAttribute('aria-label',title);
    info.setAttribute('aria-live','polite');
    for (const mark of [null,...marks.entries]) {
      const label=mark ? mark.name : tr('Toutes en Difficile','All on Hard');
      const reward=markReward(character,mark);
      const button=make('button');
      button.type='button'; button.title=label+' · '+reward;
      button.setAttribute('aria-label',button.title);
      const img=icon(markIcon(mark?.key || 'Marks',false,character.tainted));
      button.append(img);
      function selectMark() {
        for (const b of picker.children) b.setAttribute('aria-pressed',String(b===button));
        info.replaceChildren(make('strong','',label),make('span','',reward));
        const condition=markCondition(mark,character.tainted);
        if (condition) info.append(make('p','',condition));
      }
      button.setAttribute('aria-pressed','false');
      button.onclick=selectMark;
      picker.append(button);
      if (!mark) selectMark();
    }
    box.append(make('h3','',title),picker,info);
    detail.append(box);
  }
  function showMarkIcons(sprite,mark,tainted=false) {
    sprite.classList.add('mark-pair');
    const modes=mark.key==='Greed' ? ['Greed','Greedier'] : ['Normal',tr('Difficile','Hard')];
    for (const [i,hard] of [false,true].entries()) {
      const mode=make('span');
      mode.append(icon(markIcon(mark.key,hard,tainted)),modes[i]);
      sprite.append(mode);
    }
  }
  function showMarkDetails(mark) {
    const box=make('section','detail-section');
    box.append(make('h3','',mark.symbol[state.lang]),make('p','',mark[state.lang]));
    if (mark.key!=='Greed') box.append(make('p','',tr('Une victoire en Difficile valide aussi la marque normale.','A Hard win also earns the Normal mark.')));
    if (state.version!=='rep') box.append(make('p','online-marks',tr('En ligne sur Repentance+, le bleu indique le mode Normal ou Greed et le violet le mode Difficile ou Greedier.','Online in Repentance+, blue means Normal or Greed and purple means Hard or Greedier.')));
    detail.append(box);
    const characters=groups.find(g=>g.key==='characters').entries;
    for (const tainted of [false,true]) {
      const section=make('section','detail-section');
      const title=tainted ? tr('Récompenses Tainted','Tainted rewards') : tr('Récompenses classiques','Regular rewards');
      section.append(make('h3','',title));
      if (tainted && mark.key==='Void') {
        const note=make('div','detail-sprite');
        showMarkIcons(note,mark,true);
        section.append(note);
      }
      const condition=markCondition(mark,tainted);
      if (condition) section.append(make('p','',condition));
      if (tainted && mark.key==='Heart') {
        section.append(make('p','',tr('Aucune récompense individuelle.','No individual reward.')));
      } else {
        const list=make('ul','mark-rewards');
        for (const character of characters) {
          if (character.tainted!==tainted) continue;
          const row=make('li');
          row.append(icon(character.img),make('span','',character.name),make('strong','',markReward(character,mark)));
          list.append(row);
        }
        section.append(list);
      }
      detail.append(section);
    }
  }
  function showDetail(entry, force=false) {
    if(entry===state.displayed&&!force)return;state.displayed=entry;
    if(!entry) { detail.hidden=true;detail.classList.remove('detail-left');return; }
    detail.hidden=false;detail.replaceChildren();detail.scrollTop=0;
    const close=make('button','detail-close','×');close.type='button';close.setAttribute('aria-label',tr('Fermer la fiche','Close details'));close.onclick=()=>{state.selected=null;state.hovered=null;showDetail(null);invalidate();};detail.append(close);
    const head=make('div','detail-top'), sprite=make('div','detail-sprite');
    if(['trinkets','items','active'].includes(entry.group)) sprite.classList.add('detail-sprite-object');
    if(entry.group===marks.key) showMarkIcons(sprite,entry);
    else sprite.append(icon(entry.img));
    head.append(sprite);
    const heading=make('div');heading.append(make('span','eyebrow',entry.group==='chests'?'PICKUPS / CHESTS':groups.find(g=>g.key===entry.group).en.toUpperCase()),make('h2','',entry.name));
    if(state.lang==='fr' && entry.frName && entry.frName!==entry.name) heading.append(make('div','translated',entry.frName));
    const id=entry.group==='trinkets'?`ID 5.350.${entry.id}`:entry.group==='items'||entry.group==='active'?`ID 5.100.${entry.id}`:'';if(id)heading.append(make('div','id',id));head.append(heading);detail.append(head);
    if(entry.group==='trinkets') {
      const goldRow=make('div','gold-row'), gold=document.createElement('canvas');gold.width=32;gold.height=32;gold.setAttribute('aria-label',tr('Variante dorée','Golden variant'));
      const source=new Image();source.onload=()=>{const c=gold.getContext('2d',{willReadFrequently:true});c.imageSmoothingEnabled=false;c.drawImage(source,0,0,32,32);const pixels=c.getImageData(0,0,32,32);for(let i=0;i<pixels.data.length;i+=4){const light=(.299*pixels.data[i]+.587*pixels.data[i+1]+.114*pixels.data[i+2])/255,shine=light**.7,highlight=light**3;pixels.data[i]=255*shine;pixels.data[i+1]=195*shine+45*highlight;pixels.data[i+2]=35*shine+105*highlight;}c.putImageData(pixels,0,0);};source.src=entry.img;
      goldRow.append(gold,make('span','',tr('Variante dorée','Golden variant')));detail.append(goldRow);alignFixedSprites();
    }
    const versionIndex=state.version==='rep'?0:state.version==='plus'?1:2;
    let sections=[];let missing=false;
    if(entry.group==='trinkets') { const d=state.details.trinkets[entry.id];if(d){if(d.quote){const quote=state.lang==='fr'?(d.quoteFr||d.quote):d.quote; detail.append(make('p','quote',`« ${quote} »`));if(state.lang==='fr'&&!d.quoteFr)missing=true;} sections=d.versions[versionIndex];} }
    else if(entry.group==='characters') {
      showCharacterMarks(entry);
      sections=state.details.characters[entry.id]?.[versionIndex]||[];
    }
    else if(entry.group===marks.key) showMarkDetails(entry);
    else if(entry.group==='rooms'||entry.group==='transformations') sections=entry.sections;
    else { const d=entry.descriptions||[],index=state.version==='rep'?1:2, fr=state.version==='rep'?3:4; const text=(state.lang==='fr'&&d[fr])?d[fr]:d[index];if(state.lang==='fr'&&!d[fr]&&text)missing=true;sections=[{title:'Effect',lines:(text||tr('Description pas encore disponible.','Description not yet available.')).split('#').filter(Boolean).map(t=>({en:t,fr:t,depth:0,bullet:true}))}]; }
    for(const section of sections) { if(!section.lines.length)continue;const box=make('section','detail-section');box.append(make('h3','',state.lang==='fr'?(titles[section.title]||section.title):section.title));for(const line of section.lines) { if(state.lang==='fr'&&!line.fr)missing=true;let text=state.lang==='fr'?(line.fr||line.en):line.en;if(state.lang==='fr'&&entry.group==='characters'&&line.fr){for(const [prefix,label] of [['Range:','Portée'],['Tears:','Cadence de tir'],['Shot speed:','Vitesse des projectiles'],['Speed:','Vitesse de déplacement'],['Pickups:','Ramassables'],['Items:','Objets']])if(line.en.startsWith(prefix)&&text.includes(':')){text=label+' : '+text.slice(text.indexOf(':')+1).trim();break;}}const p=make('p',line.bullet?'bullet':'',text);p.style.marginLeft=Math.min(line.depth,5)*12+'px';box.append(p); }detail.append(box); }
    if(missing){const footer=make('div','detail-footer');footer.append(make('p','',tr('Certains passages restent en anglais lorsqu’aucune traduction locale n’est disponible.','Some translations are unavailable.')));detail.append(footer);}
  }
  function position(e) {const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};}
  function positionDetail(p) {
    if (innerWidth<=600) return;
    const margin=25, width=Math.min(540,state.width*.48,state.width/2-margin);
    const inRight=p.y>=margin && p.y<=state.height-margin && p.x>=state.width-margin-width && p.x<=state.width-margin;
    detail.classList.toggle('detail-left',inRight);
  }
  canvas.addEventListener('pointerdown',e=>{ if((e.button!==0&&e.button!==1)||state.pointer)return;if(e.button===1)e.preventDefault();const p=position(e);state.navigationDuringZoom=null;state.targetX=state.x;state.targetY=state.y;state.pointer={id:e.pointerId,button:e.button,startX:p.x,startY:p.y,lastX:p.x,lastY:p.y};state.dragging=false;canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove',e=>{ const p=position(e),drag=state.pointer;if(drag&&drag.id===e.pointerId){if(Math.hypot(p.x-drag.startX,p.y-drag.startY)>4)state.dragging=true;if(state.dragging){const dx=p.x-(drag.moved?drag.lastX:drag.startX),dy=p.y-(drag.moved?drag.lastY:drag.startY);WikiScene.panWithinBounds(state,groups,dx,dy);state.targetX=state.x;state.targetY=state.y;drag.moved=true;canvas.classList.add('dragging');setHover(null);invalidate();}drag.lastX=p.x;drag.lastY=p.y;}else if(!drag&&e.pointerType!=='touch'&&innerWidth>600){const entry=hit(p.x,p.y);if(entry)positionDetail(p);setHover(entry);} });
  function endPointer(e,cancelled=false){ const drag=state.pointer;if(!drag||drag.id!==e.pointerId)return;const p=position(e);if(!state.dragging&&!cancelled&&drag.button===0){const entry=hit(p.x,p.y);state.selected=state.selected===entry?null:entry;if(e.pointerType==='touch')state.hovered=null;else state.hovered=entry;showDetail(state.hovered||state.selected,true);invalidate();}state.pointer=null;state.dragging=false;canvas.classList.remove('dragging'); }
  canvas.addEventListener('pointerup',e=>endPointer(e));canvas.addEventListener('pointercancel',e=>endPointer(e,true));canvas.addEventListener('lostpointercapture',e=>endPointer(e,true));canvas.addEventListener('pointerleave',e=>{if(!state.pointer&&!detail.contains(e.relatedTarget))setHover(null);});
  detail.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch'||innerWidth<=600||e.buttons||e.target.closest('button,a,input,select,textarea'))return;
    const p=position(e),entry=hit(p.x,p.y);
    if(entry && entry!==state.displayed){positionDetail(p);setHover(entry);}
  });
  detail.addEventListener('pointerleave',e=>{if(!state.pointer && e.relatedTarget!==canvas)setHover(null);});
  document.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch'||innerWidth<=600||!detail.classList.contains('detail-left'))return;
    const p=position(e), margin=25, width=Math.min(540,state.width*.48,state.width/2-margin);
    if(p.y<margin||p.y>state.height-margin||p.x<state.width-margin-width||p.x>state.width-margin)detail.classList.remove('detail-left');
  });
  canvas.addEventListener('mousedown',e=>{if(e.button===1)e.preventDefault();});
  canvas.addEventListener('auxclick',e=>{if(e.button===1)e.preventDefault();});
  canvas.addEventListener('wheel',e=>{e.preventDefault();const p=position(e);zoom(e.deltaY<0?1:-1,p.x,p.y);},{passive:false});
  for (const filter of document.querySelectorAll('.scene-filter-buttons')) filter.addEventListener('wheel',e=>{e.preventDefault();const p=position(e);zoom(e.deltaY<0?1:-1,p.x,p.y);},{passive:false});
  $('zoom-in').onclick=()=>{const c=viewportCenter();zoom(1,c.x,c.y);};$('zoom-out').onclick=()=>{const c=viewportCenter();zoom(-1,c.x,c.y);};$('home').onclick=()=>resetCamera();
  search.addEventListener('input',()=>{
    searchClear.hidden=!search.value;
    state.query=normalize(search.value.trim());
    const found=applySearch();
    if(state.hovered&&!matches(state.hovered))setHover(null);
    updateStatus();
    if(state.query && found) {
      state.active=found.group==='stats'?'characters':(groups.find(g=>g.key===found.group).parent || found.group);
      centerEntry(found);
      buildNav();
    } else if(state.query && marks.entries?.some(matches) && !state.entries.some(e=>matches(e) && e.group!==marks.key)) {
      goTo(marks.key);
    }
    invalidate();
  });
  function clearSearch() {
    search.value='';
    search.dispatchEvent(new Event('input', {bubbles:true}));
    search.focus({preventScroll:true});
  }
  searchClear.addEventListener('click',clearSearch);
  $('settings-button').onclick=()=>{$('language').value=state.lang;$('version').value=state.version;$('settings').showModal();};
  $('language').onchange=e=>{state.lang=e.target.value;document.documentElement.lang=state.lang;save();buildNav();buildPools();buildTrinketSources();updateStatus();showDetail(state.displayed,true);invalidate();};
  $('version').onchange=e=>{state.version=e.target.value;save();showDetail(state.displayed,true);};
  detail.addEventListener('scroll',alignFixedSprites,{passive:true});
  if (document.fonts) document.fonts.ready.then(()=>{alignFixedSprites();invalidate();});
  window.addEventListener('resize',resize);
  if(typeof ResizeObserver!=='undefined') new ResizeObserver(resize).observe(canvas);
  if(typeof ResizeObserver!=='undefined') new ResizeObserver(alignFixedSprites).observe(document.querySelector('.topbar'));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden) invalidate();});
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented || $('settings').open) return;
    if (!$('road-view').hidden) {
      if (e.key==='Escape' && !e.isComposing) { e.preventDefault(); leaveRoad(); }
      return;
    }
    if(e.key==='Escape' && !e.isComposing && search.value) {
      e.preventDefault();
      clearSearch();
      resetCamera();
      return;
    }
    if(e.target.closest('button,input,select,textarea,[contenteditable]:not([contenteditable="false"])'))return;
    const altGraph=e.getModifierState('AltGraph');
    if(e.metaKey||((e.ctrlKey||e.altKey)&&!altGraph))return;
    if(Array.from(e.key).length===1||e.key==='Dead'||e.key==='Process'){search.focus({preventScroll:true});return;}
    if(e.key==='Escape'){state.selected=null;state.hovered=null;showDetail(null);invalidate();}
    else if(e.key==='Home'){e.preventDefault();$('home').click();}
    else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const group=groups.find(g=>g.key===(state.selected?.group||state.active));if(!group.entries)return;const list=group.entries.filter(matches);if(!list.length)return;let i=list.indexOf(state.selected);if(i<0)i=0;else i=Math.max(0,Math.min(list.length-1,i+({ArrowLeft:-1,ArrowRight:1,ArrowUp:-group.cols,ArrowDown:group.cols}[e.key])));state.selected=list[i];state.hovered=null;centerEntry(state.selected);showDetail(state.selected);invalidate();}
  });
  document.documentElement.lang=state.lang;
  load().catch(error=>{console.error(error);$('status').textContent=tr('Impossible de charger les données. Lancez le site avec un serveur local.','Unable to load the data. Run the site with a local server.');});
})();
