// Géométrie partagée : le point sous la souris reste fixe pendant le zoom.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.WikiScene = factory();
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  // Les niveaux entiers utilisent un nombre entier de pixels physiques ;
  // le niveau 0.5 affiche les sprites à la moitié de cette taille.
  function pixelScale(level, dpr) {
    return level * Math.max(1, Math.round(dpr)) / dpr;
  }
  function searchScale(visibility) {
    return 0.5 + 0.5 * visibility;
  }
  function zoomTargetLevel(current, delta) {
    const levels = [0.5, 1, 2];
    const index = levels.indexOf(current);
    return levels[Math.max(0, Math.min(levels.length - 1, index + Math.sign(delta)))];
  }
  function zoomAt(scene, scale) {
    const ratio = scale / scene.scale;
    scene.x = scene.anchorX - (scene.anchorX - scene.x) * ratio;
    scene.y = scene.anchorY - (scene.anchorY - scene.y) * ratio;
    if (scene.targetX !== undefined) {
      scene.targetX = scene.anchorX - (scene.anchorX - scene.targetX) * ratio;
      scene.targetY = scene.anchorY - (scene.anchorY - scene.targetY) * ratio;
    }
    scene.scale = scale;
  }
  function pan(scene, dx, dy) {
    scene.x += dx; scene.y += dy;
    scene.anchorX += dx; scene.anchorY += dy;
  }
  // Déplacement indépendant de la fréquence d'affichage, sans saut initial.
  function advanceCamera(scene, dt) {
    const blend = 1 - Math.exp(-18 * Math.min(Math.max(dt, 0), 0.1));
    let dx = (scene.targetX - scene.x) * blend;
    let dy = (scene.targetY - scene.y) * blend;
    if (Math.abs(scene.targetX - scene.x - dx) < 0.05) dx = scene.targetX - scene.x;
    if (Math.abs(scene.targetY - scene.y - dy) < 0.05) dy = scene.targetY - scene.y;
    pan(scene, dx, dy);
    return scene.x !== scene.targetX || scene.y !== scene.targetY;
  }
  // Calcule une cible valable aussi pendant une transition de zoom.
  function centerTarget(scene, x, y, center) {
    const finalScale = scene.targetScale || scene.scale;
    // À l'échelle finale, l'ancre peut introduire une erreur d'arrondi d'un pixel.
    if (scene.scale === finalScale) return { x:center.x - x * finalScale, y:center.y - y * finalScale };
    const ratio = scene.scale / finalScale;
    return {
      x: scene.anchorX + (center.x - x * finalScale - scene.anchorX) * ratio,
      y: scene.anchorY + (center.y - y * finalScale - scene.anchorY) * ratio
    };
  }
  // Centre la grille entière à la fin d'un éventuel zoom en cours.
  function groupTarget(scene, group, center) {
    const columns = Math.min(group.cols, group.entries.length);
    const rows = Math.ceil(group.entries.length / group.cols);
    const x = group.x + columns * group.cellW / 2;
    const y = group.y + (group.gridTop === undefined ? 42 + rows * group.cellH / 2 : (group.gridTop + rows * group.cellH) / 2);
    return centerTarget(scene, x, y, center);
  }
  // Les limites englobent toutes les grilles, leurs titres et leurs filtres.
  function sceneBounds(groups) {
    const populated = groups.filter(group => group.entries && group.entries.length);
    if (!populated.length) return null;
    const left = Math.min(...populated.map(group => group.x));
    const right = Math.max(...populated.map(group => group.x + Math.min(group.cols, group.entries.length) * group.cellW));
    const top = Math.min(...populated.map(group => group.y));
    const bottom = Math.max(...populated.map(group => group.y + (group.gridTop ?? 42) + Math.ceil(group.entries.length / group.cols) * group.cellH));
    return {left,right,top,bottom};
  }
  function sceneCenter(groups) {
    const bounds = sceneBounds(groups);
    if (!bounds) return null;
    const {left,right,top,bottom} = bounds;
    return {x:(left + right) / 2, y:(top + bottom) / 2};
  }
  // Garde une partie de la scène à l'écran sans bloquer le retour après un zoom.
  function panWithinBounds(scene, groups, dx, dy) {
    const bounds = sceneBounds(groups);
    if (!bounds) return;
    const minX = scene.width * .25 - bounds.right * scene.scale;
    const maxX = scene.width * .75 - bounds.left * scene.scale;
    const minY = scene.height * .25 - bounds.bottom * scene.scale;
    const maxY = scene.height * .75 - bounds.top * scene.scale;
    const x = Math.max(Math.min(scene.x, minX), Math.min(Math.max(scene.x, maxX), scene.x + dx));
    const y = Math.max(Math.min(scene.y, minY), Math.min(Math.max(scene.y, maxY), scene.y + dy));
    pan(scene, x - scene.x, y - scene.y);
  }
  // Limites de cellules dont le centre peut entrer dans la zone de dessin.
  function visibleCells(scene, group, margin) {
    const rows = Math.ceil(group.entries.length / group.cols);
    const left = (-margin - scene.x) / scene.scale;
    const right = (scene.width + margin - scene.x) / scene.scale;
    const top = (-margin - scene.y) / scene.scale;
    const bottom = (scene.height + margin - scene.y) / scene.scale;
    const firstCol = Math.max(0, Math.ceil((left - group.x - group.cellW / 2) / group.cellW));
    const lastCol = Math.min(group.cols - 1, Math.floor((right - group.x - group.cellW / 2) / group.cellW));
    const firstRow = Math.max(0, Math.ceil((top - group.y - (group.gridTop ?? 42) - group.cellH / 2) / group.cellH));
    const lastRow = Math.min(rows - 1, Math.floor((bottom - group.y - (group.gridTop ?? 42) - group.cellH / 2) / group.cellH));
    return firstCol <= lastCol && firstRow <= lastRow ? {firstCol,lastCol,firstRow,lastRow} : null;
  }
  return { pixelScale, searchScale, zoomTargetLevel, zoomAt, pan, panWithinBounds, advanceCamera, groupTarget, centerTarget, sceneCenter, visibleCells };
});
