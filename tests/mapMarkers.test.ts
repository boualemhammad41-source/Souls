import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  MAP_MARKER_DEFS,
  MAP_MARKER_GROUPS,
  drawMapMarker,
  renderMarkerSvg,
  renderMapLegendHtml,
} from '../src/game/world/mapMarkers';

function makeStubCanvasCtx(): CanvasRenderingContext2D {
  const noop = () => {};
  return {
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    arc: noop,
    rect: noop,
    bezierCurveTo: noop,
    fill: noop,
    stroke: noop,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineJoin: 'miter',
    lineCap: 'butt',
  } as unknown as CanvasRenderingContext2D;
}

describe('Minimap & World Map Markers', () => {
  it('assigns a unique shape and unique color to every marker definition', () => {
    const shapes = new Set<string>();
    const colors = new Set<string>();
    const ids = new Set<string>();

    for (const def of MAP_MARKER_DEFS) {
      assert.equal(ids.has(def.id), false, `duplicate id: ${def.id}`);
      assert.equal(shapes.has(def.shape), false, `duplicate shape: ${def.shape} on ${def.id}`);
      assert.equal(colors.has(def.color.toLowerCase()), false, `duplicate color: ${def.color} on ${def.id}`);
      ids.add(def.id);
      shapes.add(def.shape);
      colors.add(def.color.toLowerCase());
      assert.ok(def.label.trim().length > 0, `missing label on ${def.id}`);
      assert.ok(def.category.trim().length > 0, `missing category on ${def.id}`);
      assert.ok(def.shapeName.trim().length > 0, `missing shapeName on ${def.id}`);
      assert.ok(def.colorName.trim().length > 0, `missing colorName on ${def.id}`);
      assert.ok(def.desc.trim().length > 0, `missing desc on ${def.id}`);
    }
    assert.ok(MAP_MARKER_DEFS.length >= 18);
  });

  it('draws every marker on Canvas2D without errors and produces matching SVG icons', () => {
    const ctx = makeStubCanvasCtx();
    for (const def of MAP_MARKER_DEFS) {
      drawMapMarker(ctx, def.id, 32, 32, 6, { selected: def.id === 'idol', rotation: 0.4 });
      const svg = renderMarkerSvg(def.id, 24);
      assert.match(svg, /^<svg viewBox="-12 -12 24 24" width="24" height="24"/);
      assert.ok(svg.includes(def.color), `SVG for ${def.id} missing color ${def.color}`);
      assert.match(svg, /<\/svg>$/);
    }
  });

  it('renders filterable legend HTML covering every marker group', () => {
    const allHtml = renderMapLegendHtml('all');
    for (const def of MAP_MARKER_DEFS) {
      assert.ok(allHtml.includes(`data-marker="${def.id}"`), `all legend missing ${def.id}`);
      assert.ok(allHtml.includes(def.label), `all legend missing label for ${def.id}`);
      assert.ok(allHtml.includes(def.category), `all legend missing category for ${def.id}`);
    }
    for (const grp of MAP_MARKER_GROUPS) {
      if (grp.id === 'all') continue;
      const html = renderMapLegendHtml(grp.id);
      const expectedCount = MAP_MARKER_DEFS.filter((d) => d.group === grp.id).length;
      const actualCount = (html.match(/data-marker="/g) || []).length;
      assert.equal(actualCount, expectedCount);
      assert.ok(actualCount > 0);
    }
  });

  it('wires minimap legend trigger button, modal close button, and cleanup cleanly', () => {
    const hud = readFileSync('src/components/GameHud.tsx', 'utf8');
    const mapCode = readFileSync('src/game/world/mapAndNpcs.ts', 'utf8');
    assert.match(hud, /id="mapLegendBtn"/);
    assert.match(hud, /id="mapLegendBigBtn"/);
    assert.match(hud, /id="mapLegend"/);
    assert.match(hud, /id="mapLegendClose"/);
    assert.match(mapCode, /drawMapMarker\(/);
    assert.match(mapCode, /renderMapLegendHtml\(/);
    assert.match(mapCode, /removeEventListener\('keydown', onLegendKeyDown, true\)/);
  });
});
