const root = () => document.documentElement;
const save = (k, v) => { try {
    if (v)
        localStorage.setItem(k, v);
    else
        localStorage.removeItem(k);
}
catch { /* blocked storage: fine */ } };
export const getMode = () => root().dataset.mode ?? "system";
/** What is on screen now, with "system" worked out. */
export const isDark = () => getMode() === "dark" || (getMode() === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
export function setMode(mode) {
    if (mode === "system")
        delete root().dataset.mode;
    else
        root().dataset.mode = mode;
    save("ub:mode", mode === "system" ? null : mode);
}
export const getLook = () => root().dataset.look ?? "linocut";
export function setLook(look) { root().dataset.look = look; save("ub:look", look); }
/** Put this in <head> before anything paints, so a saved choice doesn't flash. The integration does it for you. */
export const themeBootScript = `try{var d=document.documentElement,m=localStorage.getItem("ub:mode"),l=localStorage.getItem("ub:look");if(m)d.dataset.mode=m;if(l&&d.dataset.lookSwitch!==undefined)d.dataset.look=l}catch(e){}`;
