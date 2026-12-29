/*
  An iPhone's keyboard lies over the page and nothing in CSS says so. While something with a fixed place is open, this
  puts what the keyboard takes on <html>, and overlay.css and command.css keep clear of it:
    --keyboard         its height; 0 where the page itself gets shorter, as on Android
    --keyboard-top     how far the screen has slid down the page to show the field
    data-short-screen  hardly any height is left, so a popup scrolls as one piece
*/
const LEAST = 60; // less than this is a browser bar coming or going, not a keyboard
const SHORT = 240;
let users = 0;
let release = () => { };
/** Starts watching; call what it returns when the popup closes. Several popups can share it. */
export function watchKeyboard() {
    if (typeof window === "undefined" || !window.visualViewport)
        return () => { };
    if (users++ === 0)
        release = start(window.visualViewport, document.documentElement);
    let done = false;
    return () => { if (!done) {
        done = true;
        if (--users === 0)
            release();
    } };
}
function start(screen, root) {
    let was = "";
    const read = () => {
        // times the scale: zooming in with two fingers also makes the visible part smaller, and is not a keyboard
        const height = screen.height * screen.scale, gone = Math.round(window.innerHeight - height);
        const taken = gone > LEAST ? gone : 0, top = Math.round(Math.min(taken, Math.max(0, screen.offsetTop)));
        const now = `${taken} ${top} ${height < SHORT}`;
        if (now === was)
            return;
        const moved = was !== "" && !was.startsWith(`${taken} `);
        was = now;
        root.style.setProperty("--keyboard", `${taken}px`);
        root.style.setProperty("--keyboard-top", `${top}px`);
        root.toggleAttribute("data-short-screen", height < SHORT);
        // the popup has just become shorter, so the field may have slipped out of the part that scrolls
        if (moved)
            document.activeElement?.closest?.(".ub-overlay-body input, .ub-overlay-body textarea")?.scrollIntoView?.({ block: "nearest" });
    };
    read();
    screen.addEventListener("resize", read);
    screen.addEventListener("scroll", read);
    return () => {
        screen.removeEventListener("resize", read);
        screen.removeEventListener("scroll", read);
        root.style.removeProperty("--keyboard");
        root.style.removeProperty("--keyboard-top");
        root.removeAttribute("data-short-screen");
    };
}
