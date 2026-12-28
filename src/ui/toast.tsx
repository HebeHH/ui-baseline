import "ui-baseline/css/overlay.css";
import { Toast as Base } from "@base-ui/react/toast";
import { useEffect, useState } from "react";
import { onShared, shared } from "../state/index.js";
import { Button, IconButton } from "./button.js";
import { applyShared } from "./dialog.js";
import { Icon, type IconName } from "./icon.js";

export type ToastTone = "info" | "success" | "warning" | "error";
export interface ToastOptions {
  /** Send the same id again to change a toast that is still up. */
  id?: string;
  /** What happened, in a few words: "CSV downloaded". */
  title: string;
  description?: string;
  tone?: ToastTone;
  /** Milliseconds. 0 stays until closed. Errors stay; toasts with an action get longer to be pressed. */
  timeout?: number;
  /** One thing to do about it: go somewhere, change shared state, or run a function. */
  action?: { label: string; href?: string; set?: Record<string, unknown>; onClick?: () => void };
}
type Message = (ToastOptions & { id: string }) | { id: string; close: true };

/**
 * The queue is a shared store, not React context, so any island or plain
 * script can add to it: import { toast } from "ui-baseline/ui/toast".
 * Messages sent before the Toaster has loaded wait for it.
 */
const QUEUE = "ui-baseline.toasts";
let sent = 0;
function send(message: Message) {
  if (typeof window === "undefined") return;
  const queue = shared<Message[]>(QUEUE, { initial: [] });
  queue.set([...(queue.get() ?? []), message]);
}
/** Show a brief message. Returns its id. */
export function toast(message: string | ToastOptions): string {
  const options = typeof message === "string" ? { title: message } : message;
  const id = options.id ?? `toast-${Date.now().toString(36)}-${++sent}`;
  send({ ...options, id });
  return id;
}
toast.close = (id: string) => send({ id, close: true });

const ICONS: Record<ToastTone, IconName> = { info: "info", success: "success", warning: "warning", error: "error" };

export interface ToasterProps { /** Bottom right unless you say. It moves away from the buttons of an open dialog or sheet by itself. */ position?: "bottom-start" | "bottom-end" | "bottom" | "top"; /** How many show at once. */ limit?: number; timeout?: number }
/** Put one on the page, with client:idle. It draws every toast. */
export function Toaster({ position = "bottom-end", limit = 3, timeout = 5000 }: ToasterProps) {
  const [manager] = useState(() => Base.createToastManager<{ action?: ToastOptions["action"] }>());
  useEffect(() => onShared<Message[]>(QUEUE, (queue) => {
    if (!queue?.length) return;
    shared<Message[]>(QUEUE).set([]);
    for (const m of queue) {
      if ("close" in m) { manager.close(m.id); continue; }
      const tone = m.tone ?? "info";
      manager.add({ id: m.id, title: m.title, description: m.description, type: tone, priority: tone === "error" ? "high" : "low", timeout: m.timeout ?? (tone === "error" ? 0 : m.action ? timeout * 2 : timeout), data: { action: m.action } });
    }
  }, { initial: [] }), [manager, timeout]);
  return (
    <Base.Provider toastManager={manager} limit={limit} timeout={timeout}>
      <Base.Portal><Base.Viewport className="ub-toast-region" data-position={position}><Toasts /></Base.Viewport></Base.Portal>
    </Base.Provider>
  );
}
function Toasts() {
  const { toasts, close } = Base.useToastManager<{ action?: ToastOptions["action"] }>();
  return toasts.map((t) => {
    const action = t.data?.action;
    const done = () => { applyShared(action?.set); action?.onClick?.(); close(t.id); };
    return (
      <Base.Root key={t.id} toast={t} className="ub-toast" swipeDirection={["left", "right", "down"]}>
        <Base.Content className="ub-toast-content">
          <Icon name={ICONS[(t.type as ToastTone) ?? "info"] ?? "info"} />
          <div className="ub-toast-text">
            <Base.Title className="ub-toast-title" render={<p />} />
            {t.description && <Base.Description className="ub-toast-desc" />}
            {action && (action.href ? <Button size="sm" className="ub-toast-action" href={action.href} onClick={done}>{action.label}</Button> : <Button size="sm" className="ub-toast-action" onClick={done}>{action.label}</Button>)}
          </div>
          {/* Base UI hides × until a stack is hovered; ours is a list, so it always counts */}
          <Base.Close className="ub-toast-close" aria-hidden={false} render={<IconButton icon="close" label="Dismiss" size="sm" />} />
        </Base.Content>
      </Base.Root>
    );
  });
}
