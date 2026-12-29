// Screen sizes in CSS pixels, upright. A phone's setting for "screen zoom" moves these, and so does the browser's own bar,
// so treat them as the middle of a range. "px / density" means the maker's pixel count over the phone's usual density.
export interface Device { id: string; label: string; w: number; h: number; kind: "phone" | "fold" | "tablet"; from: string; /** Closed and open sizes of one foldable share this. */ pair?: string; touch?: boolean }
export const devices: Device[] = [
  { id: "small", label: "Smallest phone", w: 320, h: 568, kind: "phone", from: "iPhone SE with larger display zoom" },
  { id: "s25", label: "Galaxy S25", w: 360, h: 780, kind: "phone", from: "screensizechecker.com" },
  { id: "iphone", label: "iPhone 17 / 18 Pro", w: 402, h: 874, kind: "phone", from: "screensizechecker.com" },
  { id: "ultra", label: "Galaxy S25 Ultra / Pixel", w: 412, h: 915, kind: "phone", from: "screensizechecker.com" },
  { id: "fold6", label: "Z Fold 6, closed", w: 369, h: 905, kind: "fold", pair: "fold6-open", from: "968 × 2376 px / 2.625" },
  { id: "fold6-open", label: "Z Fold 6, open", w: 707, h: 823, kind: "fold", pair: "fold6", from: "1856 × 2160 px / 2.625" },
  { id: "fold6-small", label: "Z Fold 6, closed, zoomed in", w: 323, h: 792, kind: "fold", pair: "fold6-zoom-open", from: "968 × 2376 px / 3" },
  { id: "fold6-zoom-open", label: "Z Fold 6, open, zoomed in", w: 619, h: 720, kind: "fold", pair: "fold6-small", from: "1856 × 2160 px / 3" },
  { id: "fold8-open", label: "Z Fold 8, open", w: 933, h: 704, kind: "fold", from: "read on the phone (Samsung Remote Test Lab)" },
  { id: "fold7-open", label: "Z Fold 7, open", w: 750, h: 832, kind: "fold", from: "read on the phone (Samsung Remote Test Lab)" },
  { id: "duo", label: "iPhone Duo, closed", w: 466, h: 678, kind: "fold", pair: "duo-open", from: "Apple, 1398 × 2034 px / 3" },
  { id: "duo-open", label: "iPhone Duo, open", w: 669, h: 951, kind: "fold", pair: "duo", from: "Apple, 2007 × 2853 px / 3" },
  { id: "mini", label: "iPad mini", w: 744, h: 1133, kind: "tablet", from: "yesviz.com" },
  { id: "air", label: "iPad Air 11", w: 820, h: 1180, kind: "tablet", from: "yesviz.com" },
  { id: "pro", label: "iPad Pro 13", w: 1032, h: 1376, kind: "tablet", from: "yesviz.com" },
];
/** Height left for a page once the phone's status bar and the browser's address bar are drawn, roughly. */
export const bars = { upright: 110, sideways: 70 };
/** An open keyboard, as a share of the screen's height. */
export const keyboard = 0.42;
