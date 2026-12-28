import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/overlay.css";
import { Toast as Base } from "@base-ui/react/toast";
import { useEffect, useState } from "react";
import { onShared, shared } from "../state/index.js";
import { Button, IconButton } from "./button.js";
import { applyShared } from "./dialog.js";
import { Icon } from "./icon.js";
/**
 * The queue is a shared store, not React context, so any island or plain
 * script can add to it: import { toast } from "ui-baseline/ui/toast".
 * Messages sent before the Toaster has loaded wait for it.
 */
const QUEUE = "ui-baseline.toasts";
let sent = 0;
function send(message) {
    if (typeof window === "undefined")
        return;
    const queue = shared(QUEUE, { initial: [] });
    queue.set([...(queue.get() ?? []), message]);
}
/** Show a brief message. Returns its id. */
export function toast(message) {
    const options = typeof message === "string" ? { title: message } : message;
    const id = options.id ?? `toast-${Date.now().toString(36)}-${++sent}`;
    send({ ...options, id });
    return id;
}
toast.close = (id) => send({ id, close: true });
const ICONS = { info: "info", success: "success", warning: "warning", error: "error" };
/** Put one on the page, with client:idle. It draws every toast. */
export function Toaster({ position = "bottom-start", limit = 3, timeout = 5000 }) {
    const [manager] = useState(() => Base.createToastManager());
    useEffect(() => onShared(QUEUE, (queue) => {
        if (!queue?.length)
            return;
        shared(QUEUE).set([]);
        for (const m of queue) {
            if ("close" in m) {
                manager.close(m.id);
                continue;
            }
            const tone = m.tone ?? "info";
            manager.add({ id: m.id, title: m.title, description: m.description, type: tone, priority: tone === "error" ? "high" : "low", timeout: m.timeout ?? (tone === "error" ? 0 : m.action ? timeout * 2 : timeout), data: { action: m.action } });
        }
    }, { initial: [] }), [manager, timeout]);
    return (_jsx(Base.Provider, { toastManager: manager, limit: limit, timeout: timeout, children: _jsx(Base.Portal, { children: _jsx(Base.Viewport, { className: "ub-toast-region", "data-position": position, children: _jsx(Toasts, {}) }) }) }));
}
function Toasts() {
    const { toasts, close } = Base.useToastManager();
    return toasts.map((t) => {
        const action = t.data?.action;
        const done = () => { applyShared(action?.set); action?.onClick?.(); close(t.id); };
        return (_jsx(Base.Root, { toast: t, className: "ub-toast", swipeDirection: ["left", "right", "down"], children: _jsxs(Base.Content, { className: "ub-toast-content", children: [_jsx(Icon, { name: ICONS[t.type ?? "info"] ?? "info" }), _jsxs("div", { className: "ub-toast-text", children: [_jsx(Base.Title, { className: "ub-toast-title", render: _jsx("p", {}) }), t.description && _jsx(Base.Description, { className: "ub-toast-desc" }), action && (action.href ? _jsx(Button, { size: "sm", className: "ub-toast-action", href: action.href, onClick: done, children: action.label }) : _jsx(Button, { size: "sm", className: "ub-toast-action", onClick: done, children: action.label }))] }), _jsx(Base.Close, { className: "ub-toast-close", "aria-hidden": false, render: _jsx(IconButton, { icon: "close", label: "Dismiss", size: "sm" }) })] }) }, t.id));
    });
}
