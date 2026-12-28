/** Look and mode: which one is on, and switching them. Works from islands and from plain scripts. */
export type Look = "linocut" | "halftone";
export type Mode = "light" | "dark" | "system";
export declare const getMode: () => Mode;
/** What is on screen now, with "system" worked out. */
export declare const isDark: () => boolean;
export declare function setMode(mode: Mode): void;
export declare const getLook: () => Look;
export declare function setLook(look: Look): void;
/** Put this in <head> before anything paints, so a saved choice doesn't flash. The integration does it for you. */
export declare const themeBootScript = "try{var d=document.documentElement,m=localStorage.getItem(\"ub:mode\"),l=localStorage.getItem(\"ub:look\");if(m)d.dataset.mode=m;if(l&&d.dataset.lookSwitch!==undefined)d.dataset.look=l}catch(e){}";
