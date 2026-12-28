/** Look and mode: which one is on, and switching them. Works from islands and from plain scripts. */
export type Look = "linocut" | "halftone";
export type Mode = "light" | "dark" | "system";
const root = () => document.documentElement;
const save = (k: string, v: string | null) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* blocked storage: fine */ } };

export const getMode = (): Mode => (root().dataset.mode as Mode | undefined) ?? "system";
/** What is on screen now, with "system" worked out. */
export const isDark = () => getMode() === "dark" || (getMode() === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
export function setMode(mode: Mode) {
  if (mode === "system") delete root().dataset.mode; else root().dataset.mode = mode;
  save("ub:mode", mode === "system" ? null : mode);
}
export const getLook = (): Look => (root().dataset.look as Look | undefined) ?? "linocut";
export function setLook(look: Look) { root().dataset.look = look; save("ub:look", look); }

/** Put this in <head> before anything paints, so a saved choice doesn't flash. The integration does it for you. */
export const themeBootScript = `try{var d=document.documentElement,m=localStorage.getItem("ub:mode"),l=localStorage.getItem("ub:look");if(m)d.dataset.mode=m;if(l&&d.dataset.lookSwitch!==undefined)d.dataset.look=l}catch(e){}`;
