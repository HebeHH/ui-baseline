import "ui-baseline/css/drawing.css";
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type SVGProps } from "react";
import { cx } from "../lib/cx.js";

export interface DrawingProps extends Omit<SVGProps<SVGSVGElement>, "viewBox" | "width" | "height" | "children"> {
  /** Height over width: 0.4 for a wide scene, 1 for a board. It is less tall than that where the screen is short. */
  ratio?: number;
  /** What the drawing shows now, in words. Leave it out only if the answer already says it. */
  label?: string;
  /** Draws it for a box this big, in pixels. Work out every position from w and h, and draw fewer, bigger things when w is small. */
  children: (w: number, h: number) => ReactNode;
}
/** The frame for anything drawn: a cup, a building, a coast. One unit is one pixel. Give its shapes data-ink (drawing.css lists the seven). */
export function Drawing({ ratio = 0.5, label, className, style, children, ...rest }: DrawingProps) {
  const ref = useRef<SVGSVGElement>(null);
  const [box, setBox] = useState({ w: 860, h: Math.round(860 * ratio) }); // a guess for the server; CSS already holds the right space
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect(), w = Math.floor(r.width), h = Math.floor(r.height);
      if (w > 0 && h > 0) setBox((was) => (was.w === w && was.h === h ? was : { w, h }));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return <svg ref={ref} className={cx("ub-drawing", className)} style={{ "--ratio": ratio, ...style } as CSSProperties} viewBox={`0 0 ${box.w} ${box.h}`} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : "true"} {...rest}>{children(box.w, box.h)}</svg>;
}

const n = (v: number) => Math.round(v * 100) / 100;
/** The same small unevenness every time, so marks look cut by hand but never move. */
const wobble = (i: number) => (Math.abs(Math.sin(i * 12.9898 + 4) * 43758.5453) % 1) - 0.5;
/** One pull of the gouge: a sliver that starts at a point, widens and closes again. */
export const gouge = (x1: number, y1: number, x2: number, y2: number, width: number, bend = 0) => {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, mx = (x1 + x2) / 2 + nx * bend, my = (y1 + y2) / 2 + ny * bend;
  return `M${n(x1)} ${n(y1)}Q${n(mx + nx * width)} ${n(my + ny * width)} ${n(x2)} ${n(y2)}Q${n(mx - nx * width)} ${n(my - ny * width)} ${n(x1)} ${n(y1)}Z`;
};

export interface CutProps {
  /** The patch to cut, in the drawing's units. Keep it inside the shape, on its right or lower side: the light comes from the top left. */
  x: number; y: number; width: number; height: number;
  /** What it is cut into, which picks the colour that shows. */
  on?: "solid" | "object" | "yours";
  /** Which way the cuts run. */
  run?: "down" | "across";
  /** Marks across the patch. Default: one every 9 units. */
  count?: number;
}
/** The one texture on the site: gouges in Linocut, dots in Halftone. One patch on each main object, none on small ones. */
export function Cut({ x, y, width, height, on = "object", run = "down", count }: CutProps) {
  const down = run === "down", wide = down ? width : height, long = down ? height : width, many = count ?? Math.max(3, Math.round(wide / 9)), gap = wide / many;
  const at = (a: number, b: number): [number, number] => (down ? [x + a, y + b] : [x + b, y + a]);
  const cuts = Array.from({ length: many }, (_, i) => {
    const a = (i + 0.5) * gap, from = (0.08 + (wobble(i) + 0.5) * 0.2) * long, to = (0.72 + (wobble(i + 9) + 0.5) * 0.26) * long;
    return gouge(...at(a, from), ...at(a + wobble(i + 3) * gap * 0.3, to), Math.min(gap * 0.42, 1.2 + (i / many) * 2.4));
  }).join("");
  const pitch = Math.max(3.4, gap * 0.55), dots: string[] = [];
  for (let r = 0, b = pitch / 2; b < long; r++, b += pitch * 0.87) for (let a = (r % 2 ? 1 : 0.5) * pitch; a < wide; a += pitch) {
    const size = pitch * 0.44 * Math.min(1, 0.25 + (a / wide) * 0.5 + (b / long) * 0.45), [px, py] = at(a, b);
    dots.push(`M${n(px - size)} ${n(py)}a${n(size)} ${n(size)} 0 1 0 ${n(size * 2)} 0a${n(size)} ${n(size)} 0 1 0 ${n(-size * 2)} 0`);
  }
  return <g className="ub-cut" data-on={on} aria-hidden="true"><path data-cut="carved" d={cuts} /><path data-cut="dots" d={dots.join("")} /></g>;
}

/** Feet at 0,0, one unit tall, facing right: [torso, limbs, head x, head y]. */
const POSES = {
  stand: ["M0 -.68V-.42", "M-.05 -.42L-.06 -.05M.05 -.42L.06 -.05M-.1 -.66L-.15 -.42M.1 -.66L.15 -.42", 0, -0.89],
  walk: ["M.03 -.68L0 -.42", "M0 -.4L.12 -.24L.13 -.05M0 -.4L-.06 -.22L-.2 -.07M.05 -.66L.18 -.5M0 -.66L-.13 -.5", 0.05, -0.89],
  wave: ["M0 -.68V-.42", "M-.05 -.42L-.06 -.05M.05 -.42L.06 -.05M-.1 -.66L-.15 -.42M.1 -.66L.2 -.8L.2 -.98", 0, -0.89],
  sit: ["M0 -.52V-.3", "M.02 -.28H.22V-.05M.06 -.5L.2 -.38", 0, -0.73],
  asleep: ["M-.2 -.1H.1", "M.1 -.07H.46", -0.4, -0.12],
} as const;
export interface PersonProps {
  /** Where the feet are. */
  x: number; y: number;
  /** Head to foot, in the drawing's units. Under 14 a person turns into a smudge: draw fewer, bigger people. */
  height?: number;
  pose?: keyof typeof POSES;
  /** The reader, or whoever they are following: an accent coat. */
  yours?: boolean;
  /** In the background, or done. */
  behind?: boolean;
  flip?: boolean;
}
/** The one way to draw a person. A thin edge of paper keeps them clear of whatever they stand in front of. */
export function Person({ x, y, height = 40, pose = "stand", yours, behind, flip }: PersonProps) {
  const [torso, limbs, hx, hy] = POSES[pose];
  return (
    <g className="ub-person" data-behind={behind ? "" : undefined} transform={`translate(${n(x)} ${n(y)}) scale(${flip ? -height : height} ${height})`}>
      <path data-edge="" strokeWidth={0.13} d={limbs} /><path data-edge="" strokeWidth={0.29} d={torso} /><circle data-edge="" cx={hx} cy={hy} r={0.13} />
      <path strokeWidth={0.09} d={limbs} /><path strokeWidth={0.25} d={torso} />{yours && <path data-coat="" strokeWidth={0.17} d={torso} />}<circle cx={hx} cy={hy} r={0.11} />
    </g>
  );
}
