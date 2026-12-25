import type { MapData, Prop } from "../net/protocol";
import type { Key } from "../i18n";

export const PROP_TYPES: { t: string; w: number; h: number; solid: boolean; labelKey: Key }[] = [
  { t: "desk", w: 2, h: 1, solid: true, labelKey: "prop.desk" },
  { t: "chair", w: 1, h: 1, solid: false, labelKey: "prop.chair" },
  { t: "table", w: 3, h: 2, solid: true, labelKey: "prop.table" },
  { t: "couch", w: 3, h: 1, solid: true, labelKey: "prop.couch" },
  { t: "plant", w: 1, h: 1, solid: true, labelKey: "prop.plant" },
  { t: "bookshelf", w: 2, h: 1, solid: true, labelKey: "prop.bookshelf" },
  { t: "coffee", w: 1, h: 1, solid: true, labelKey: "prop.coffee" },
  { t: "whiteboard", w: 3, h: 1, solid: false, labelKey: "prop.whiteboard" },
  { t: "rug", w: 4, h: 3, solid: false, labelKey: "prop.rug" },
  { t: "lamp", w: 1, h: 1, solid: true, labelKey: "prop.lamp" },
  { t: "reception_desk", w: 6, h: 1, solid: true, labelKey: "prop.reception_desk" },
  { t: "note", w: 1, h: 1, solid: true, labelKey: "prop.note" },
  { t: "embed", w: 2, h: 1, solid: true, labelKey: "prop.embed" },
  { t: "image", w: 1, h: 1, solid: true, labelKey: "prop.image" },
  { t: "portal", w: 1, h: 1, solid: false, labelKey: "prop.portal" },
  { t: "spotlight", w: 1, h: 1, solid: false, labelKey: "prop.spotlight" },
];
const byType = new Map(PROP_TYPES.map((p) => [p.t, p]));

export function propSize(p: Prop): [number, number] {
  const d = byType.get(p.t);
  return [p.w ?? d?.w ?? 1, p.h ?? d?.h ?? 1];
}

/** Same rule as the server (gamemap.Compile): walls plus the footprint of solid props. */
export function computeSolid(map: MapData): string[] {
  const rows = map.walls.map((r) => Array.from(r, (c) => (c === "#" ? "1" : "0")));
  for (const p of map.props) {
    if (!byType.get(p.t)?.solid) continue;
    const [w, h] = propSize(p);
    for (let y = p.y; y < p.y + h; y++) for (let x = p.x; x < p.x + w; x++) if (rows[y]?.[x] !== undefined) rows[y][x] = "1";
  }
  return rows.map((r) => r.join(""));
}

export function cloneMap(m: MapData): MapData {
  return JSON.parse(JSON.stringify(m)) as MapData;
}

/** Payload accepted by PUT /api/map: the editable fields only (the server recomputes the rest). */
export function toWire(m: MapData) {
  return { version: m.version, w: m.w, h: m.h, walls: m.walls, props: m.props, areas: m.areas, spawn: m.spawn };
}
