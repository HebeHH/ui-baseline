import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getShared, setShared } from "../src/state/index.js";
import { ContextMenu } from "../src/ui/context-menu.js";
import { AlertDialog, Dialog, kindLine } from "../src/ui/dialog.js";
import { DropdownMenu, type MenuEntry } from "../src/ui/dropdown-menu.js";
import { HoverCard } from "../src/ui/hover-card.js";
import { watchKeyboard } from "../src/ui/keyboard.js";
import { Popover } from "../src/ui/popover.js";
import { DockedSheet, Sheet } from "../src/ui/sheet.js";
import { toast, Toaster } from "../src/ui/toast.js";
import { Tooltip } from "../src/ui/tooltip.js";

/** What an .astro page hands an island as children: markup inside <astro-slot>. */
const Slot = "astro-slot" as unknown as React.FC<{ dangerouslySetInnerHTML: { __html: string } }>;
const slot = (html: string) => <Slot dangerouslySetInnerHTML={{ __html: html }} />;

beforeEach(() => { document.body.innerHTML = ""; });
afterEach(cleanup);

describe("the head of an overlay", () => {
  it("never says the title twice", () => {
    expect(kindLine("Development spending", "Development expenditure")).toBeUndefined();
    expect(kindLine("Programme", "National Defence Programme")).toBeUndefined();
    expect(kindLine("Health", "health")).toBeUndefined();
    expect(kindLine("Ministry", "Health")).toBe("Ministry");
    expect(kindLine(undefined, "Health")).toBeUndefined();
  });
});

describe("Dialog", () => {
  it("opens from its trigger, takes focus, and gives it back on Escape", async () => {
    const user = userEvent.setup();
    render(<Dialog trigger="Edit filters" title="Filters" description="Choose what to show">Body</Dialog>);
    const button = screen.getByRole("button", { name: "Edit filters" });
    await user.click(button);
    const dialog = await screen.findByRole("dialog", { name: "Filters" });
    expect(document.getElementById(dialog.getAttribute("aria-describedby")!)?.textContent).toBe("Choose what to show");
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(button));
  });
  it("has a close button, and closes on a click outside", async () => {
    const user = userEvent.setup();
    render(<Dialog trigger="Open" title="Filters">Body</Dialog>);
    await user.click(screen.getByText("Open"));
    await user.click(await screen.findByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await user.click(screen.getByText("Open"));
    await screen.findByRole("dialog");
    await user.click(document.querySelector(".ub-dialog-viewport")!);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
  it("opens through shared state and closes from slot markup", async () => {
    const user = userEvent.setup();
    render(<Dialog bind="t.dialog" title="Save view" footer={slot('<button data-close>Save</button>')} />);
    expect(screen.queryByRole("dialog")).toBeNull();
    act(() => setShared("t.dialog", true));
    await screen.findByRole("dialog", { name: "Save view" });
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(getShared("t.dialog")).toBe(false);
  });
  it("carries a container's density into the popup", async () => {
    const user = userEvent.setup();
    render(<div data-density="compact"><Dialog trigger="Open" title="Filters" /></div>);
    await user.click(screen.getByText("Open"));
    expect((await screen.findByRole("dialog")).dataset.density).toBe("compact");
  });
});

describe("AlertDialog", () => {
  it("must be answered, and counts each yes", async () => {
    const user = userEvent.setup(), yes = vi.fn();
    render(<AlertDialog trigger="Delete" title="Delete this view?" confirmLabel="Delete view" onConfirm={yes} confirmBind="t.deleted" tone="danger" />);
    await user.click(screen.getByText("Delete"));
    const dialog = await screen.findByRole("alertdialog", { name: "Delete this view?" });
    await user.click(document.querySelector(".ub-dialog-viewport")!);
    expect(dialog.isConnected).toBe(true);
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(yes).not.toHaveBeenCalled();
    for (const n of [1, 2]) {
      await user.click(screen.getByText("Delete"));
      await user.click(await screen.findByRole("button", { name: "Delete view" }));
      await waitFor(() => expect(getShared("t.deleted")).toBe(n));
      await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    }
    expect(yes).toHaveBeenCalledTimes(2);
  });
});

describe("Sheet", () => {
  it("puts the path first, then one title", async () => {
    const user = userEvent.setup();
    render(<Sheet trigger="Method" title="Development expenditure" kind="Development spending" path={[{ label: "Spending", href: "#s" }, { label: "Development expenditure" }]}>Text</Sheet>);
    await user.click(screen.getByText("Method"));
    const sheet = await screen.findByRole("dialog", { name: "Development expenditure" });
    const head = sheet.querySelector(".ub-overlay-head")!;
    expect(head.firstElementChild!.getAttribute("aria-label")).toBe("Where this sits");
    expect(head.textContent).toBe("SpendingDevelopment expenditure");
  });
  it("can be swiped", async () => {
    const user = userEvent.setup();
    render(<Sheet swipe trigger="Health" title="Ministry of Health">Text</Sheet>);
    await user.click(screen.getByText("Health"));
    const sheet = await screen.findByRole("dialog", { name: "Ministry of Health" });
    expect(sheet.dataset.swipeDirection).toBe("down");
    await user.click(within(sheet).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("an iPhone's keyboard", () => {
  const root = document.documentElement, read = (name: string) => root.style.getPropertyValue(name);
  function fakeScreen() {
    const screen = Object.assign(new EventTarget(), { height: 700, offsetTop: 0, scale: 1 });
    vi.stubGlobal("innerHeight", 700);
    vi.stubGlobal("visualViewport", screen);
    return (change: Partial<typeof screen>) => act(() => { Object.assign(screen, change); screen.dispatchEvent(new Event("resize")); });
  }
  afterEach(() => vi.unstubAllGlobals());

  it("tells an open sheet how much it covers, and nothing once closed", async () => {
    const user = userEvent.setup(), show = fakeScreen();
    render(<Sheet trigger="Filters" title="Filters"><input aria-label="Name" /></Sheet>);
    expect(read("--keyboard")).toBe("");
    await user.click(screen.getByText("Filters"));
    await screen.findByRole("dialog");
    expect(read("--keyboard")).toBe("0px");
    const field = screen.getByLabelText("Name"), into = vi.fn();
    field.scrollIntoView = into;
    act(() => field.focus());
    show({ height: 400, offsetTop: 120 });
    expect([read("--keyboard"), read("--keyboard-top")]).toEqual(["300px", "120px"]);
    expect(into).toHaveBeenCalled();
    expect(root.hasAttribute("data-short-screen")).toBe(false);
    show({ height: 130, offsetTop: 0 });
    expect(root.hasAttribute("data-short-screen")).toBe(true);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(read("--keyboard")).toBe(""));
    expect(root.hasAttribute("data-short-screen")).toBe(false);
  });
  it("doesn't take a zoom or a browser bar for a keyboard", () => {
    const show = fakeScreen();
    render(<Dialog defaultOpen title="Filters">Body</Dialog>);
    show({ height: 350, scale: 2, offsetTop: 200 });
    expect([read("--keyboard"), read("--keyboard-top")]).toEqual(["0px", "0px"]);
    show({ height: 650, scale: 1, offsetTop: 0 });
    expect(read("--keyboard")).toBe("0px");
  });
  it("is watched until the last popup closes", () => {
    const show = fakeScreen();
    const a = watchKeyboard(), b = watchKeyboard();
    show({ height: 400 });
    a(); a();
    expect(read("--keyboard")).toBe("300px");
    b();
    expect(read("--keyboard")).toBe("");
  });
});

describe("DockedSheet", () => {
  const items = { health: { title: "Health", kind: "Ministry", path: [{ label: "Spending", value: "all" }], accent: "var(--color-series-1)" }, transport: { title: "Transport", kind: "Ministry" } };
  const html = '<div data-item="health">S$22.5bn</div><div data-item="transport">S$16.1bn</div>';
  const Page = ({ bind, stay }: { bind: string; stay?: boolean }) => (
    <><button onClick={() => setShared(bind, "health")}>Health bar</button><button onClick={() => setShared(bind, "transport")}>Transport bar</button><p>Blank</p><button data-keep-sheet>Zoom in</button><DockedSheet bind={bind} items={items} stay={stay}>{slot(html)}</DockedSheet></>
  );
  const panel = () => screen.queryByRole("complementary");

  it("shows the bound item's head and content, and only that", async () => {
    const user = userEvent.setup();
    render(<Page bind="t.a" />);
    expect(panel()).toBeNull();
    await user.click(screen.getByText("Health bar"));
    expect(panel()!.getAttribute("aria-labelledby")).toBe(screen.getByRole("heading", { name: "Health" }).id);
    expect(panel()!.style.getPropertyValue("--sheet-accent")).toBe("var(--color-series-1)");
    expect(screen.getByText("S$22.5bn").hidden).toBe(false);
    expect(screen.getByText("S$16.1bn").hidden).toBe(true);
    // clicking another mark changes the item; it must not count as a click outside
    await user.click(screen.getByText("Transport bar"));
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.getByRole("heading", { name: "Transport" })).toBeTruthy();
    expect(screen.getByText("S$16.1bn").hidden).toBe(false);
  });
  it("closes on ×, Escape and a click outside", async () => {
    const user = userEvent.setup();
    render(<Page bind="t.b" />);
    const open = async () => { await user.click(screen.getByText("Health bar")); await waitFor(() => expect(panel()).not.toBeNull()); };
    await open();
    await user.click(screen.getByRole("button", { name: "Close panel" }));
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(screen.getByText("Health bar"));
    await open();
    await user.keyboard("{Escape}");
    expect(panel()).toBeNull();
    await open();
    await user.click(screen.getByText("S$22.5bn"));
    await user.click(screen.getByText("Zoom in"));
    await new Promise((r) => setTimeout(r, 20));
    expect(panel()).not.toBeNull();
    await user.click(screen.getByText("Blank"));
    await waitFor(() => expect(panel()).toBeNull());
    expect(getShared("t.b")).toBeNull();
  });
  it("keeps showing what it held while it slides out, out of reach", async () => {
    const user = userEvent.setup();
    render(<><DockedSheet bind="t.e" items={items} actions={<button>Download rows</button>}>{(id) => <p>Open: {id}</p>}</DockedSheet></>);
    act(() => setShared("t.e", "health"));
    expect(panel()!.querySelector(".ub-overlay-head")!.contains(screen.getByRole("button", { name: "Download rows" }))).toBe(true);
    await user.click(screen.getByRole("button", { name: "Close panel" }));
    expect(panel()).toBeNull();
    const aside = document.querySelector<HTMLElement>("aside.ub-sheet")!;
    expect([aside.hidden, aside.hasAttribute("inert")]).toEqual([true, true]);
    expect(aside.textContent).toContain("HealthMinistry");
    expect(aside.textContent).toContain("Open: health");
  });
  it("doesn't take the end of a drag for a click", async () => {
    const user = userEvent.setup();
    render(<Page bind="t.c" />);
    await user.click(screen.getByText("Health bar"));
    const blank = screen.getByText("Blank");
    await user.pointer([{ keys: "[MouseLeft>]", target: blank, coords: { clientX: 10, clientY: 10 } }, { target: blank, coords: { clientX: 80, clientY: 10 } }, { keys: "[/MouseLeft]", target: blank, coords: { clientX: 80, clientY: 10 } }]);
    await new Promise((r) => setTimeout(r, 20));
    expect(panel()).not.toBeNull();
  });
  it("stays when told to, and its path moves up a level", async () => {
    const user = userEvent.setup();
    render(<><DockedSheet bind="t.d" stay items={{ ...items, all: { title: "All spending" } }}>{(id) => <p>Open: {id}</p>}</DockedSheet><p>Blank</p></>);
    act(() => setShared("t.d", "health"));
    await user.click(screen.getByText("Blank"));
    await new Promise((r) => setTimeout(r, 20));
    await user.click(screen.getByRole("button", { name: "Spending" }));
    expect(screen.getByText("Open: all")).toBeTruthy();
  });
});

describe("Popover, HoverCard and Tooltip", () => {
  it("opens a popover with a title and a close button", async () => {
    const user = userEvent.setup();
    render(<Popover trigger={{ label: "Units", icon: "info", iconOnly: true }} title="Units">S$1bn is a thousand million.</Popover>);
    await user.click(screen.getByRole("button", { name: "Units" }));
    await screen.findByRole("dialog", { name: "Units" });
    await user.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
  it("previews a link without changing where it goes", async () => {
    const user = userEvent.setup();
    render(<HoverCard href="/health" label="Ministry of Health">Three programmes</HoverCard>);
    const link = screen.getByRole("link", { name: "Ministry of Health" });
    expect(link.getAttribute("href")).toBe("/health");
    await user.hover(link);
    expect(await screen.findByText("Three programmes", {}, { timeout: 2000 })).toBeTruthy();
  });
  it("describes its control while it shows", async () => {
    const user = userEvent.setup();
    render(<Tooltip trigger={{ label: "Zoom in", icon: "plus", iconOnly: true }} text="Bigger" shortcut="+" delay={0} />);
    const button = screen.getByRole("button", { name: "Zoom in" });
    expect(button.hasAttribute("title")).toBe(false);
    await user.hover(button);
    const tip = await screen.findByRole("tooltip");
    expect(button.getAttribute("aria-describedby")).toBe(tip.id);
  });
  it("shows its hint to a finger that holds, without pressing; a tap presses", () => {
    vi.useFakeTimers();
    try {
      const press = vi.fn(), touch = { pointerType: "touch" };
      render(<Tooltip trigger={<button aria-label="Zoom in" onClick={press}>+</button>} text="Bigger" />);
      const button = screen.getByRole("button", { name: "Zoom in" });
      const tap = (ms: number) => { fireEvent.pointerDown(button, touch); act(() => vi.advanceTimersByTime(ms)); fireEvent.pointerUp(button, touch); fireEvent.click(button); };
      tap(100);
      act(() => vi.advanceTimersByTime(1000));
      expect(press).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole("tooltip")).toBeNull();
      tap(600);
      expect(press).toHaveBeenCalledTimes(1);
      expect(screen.getByRole("tooltip").textContent).toBe("Bigger");
      act(() => vi.advanceTimersByTime(3000));
      expect(button.hasAttribute("aria-describedby")).toBe(false);
      fireEvent.pointerDown(button, touch); fireEvent.pointerCancel(button, touch); // a scroll that began on it
      act(() => vi.advanceTimersByTime(1000));
      expect(button.hasAttribute("aria-describedby")).toBe(false);
    } finally { vi.useRealTimers(); }
  });
});

describe("menus", () => {
  const items: MenuEntry[] = [
    { label: "Download CSV", icon: "download", shortcut: "⌘S", set: { "t.did": "csv" } },
    { label: "Source", href: "/source" },
    { type: "separator" },
    { type: "checkbox", label: "Transfers", bind: "t.transfers" },
    { type: "radio", label: "Show as", bind: "t.view", options: [{ value: "flow", label: "Flow" }, { value: "table", label: "Table" }] },
    { type: "submenu", label: "Compare", items: [{ label: "FY2025", set: { "t.did": "2025" } }] },
  ];
  it("runs commands and changes shared settings from data alone", async () => {
    const user = userEvent.setup();
    render(<DropdownMenu trigger="Options" items={items} />);
    await user.click(screen.getByText("Options"));
    expect((await screen.findByRole("menuitem", { name: "Source" })).getAttribute("href")).toBe("/source");
    await user.click(screen.getByRole("menuitemcheckbox", { name: "Transfers" }));
    expect(getShared("t.transfers")).toBe(true);
    await user.click(screen.getByRole("menuitemradio", { name: "Table" }));
    expect(getShared("t.view")).toBe("table");
    await user.click(screen.getByRole("menuitem", { name: /Download CSV/ }));
    expect(getShared("t.did")).toBe("csv");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  });
  it("works from the keyboard, submenu included", async () => {
    const user = userEvent.setup();
    render(<DropdownMenu trigger="Options" items={items} />);
    await user.tab();
    await user.keyboard("{Enter}");
    await screen.findByRole("menu");
    await user.keyboard("{End}{ArrowRight}");
    await screen.findByRole("menuitem", { name: "FY2025" });
    await waitFor(() => expect(document.activeElement?.textContent).toBe("FY2025"));
    await user.keyboard("{Enter}");
    expect(getShared("t.did")).toBe("2025");
  });
  it("opens when a finger is held down", async () => {
    render(<ContextMenu items={[{ label: "Copy link" }]}><button>Health</button></ContextMenu>);
    fireEvent.touchStart(screen.getByText("Health"), { touches: [{ clientX: 5, clientY: 5 }] });
    expect(await screen.findByRole("menuitem", { name: "Copy link" }, { timeout: 2000 })).toBeTruthy();
  });
  it("opens on right-click", async () => {
    const user = userEvent.setup();
    render(<ContextMenu items={items}>{slot("<p>Health row</p>")}</ContextMenu>);
    await user.pointer({ keys: "[MouseRight]", target: screen.getByText("Health row") });
    expect(await screen.findByRole("menuitem", { name: "Source" })).toBeTruthy();
  });
});

describe("toast", () => {
  it("lies bottom right; a popup opened inside a dialog is in the dialog's own portal, which overlay.css lifts over toasts", async () => {
    const user = userEvent.setup();
    render(<><Toaster /><Dialog trigger="Open" title="Outer"><Popover trigger="More" title="Inner">Text</Popover></Dialog></>);
    act(() => { toast({ title: "Here", timeout: 0 }); });
    await screen.findByText("Here", { selector: "p" });
    expect(document.querySelector<HTMLElement>(".ub-toast-region")!.dataset.position).toBe("bottom-end");
    await user.click(screen.getByRole("button", { name: "Open" }));
    await user.click(await screen.findByRole("button", { name: "More" }));
    await screen.findByText("Inner");
    const portal = document.querySelector(".ub-backdrop")!.parentElement!, popup = document.querySelector(".ub-positioner")!;
    expect(portal.hasAttribute("data-base-ui-portal")).toBe(true);
    expect(portal.contains(popup) || !!(portal.compareDocumentPosition(popup) & Node.DOCUMENT_POSITION_FOLLOWING && popup.parentElement!.parentElement === portal.parentElement)).toBe(true);
  });
  it("shows messages sent from anywhere, even before the Toaster is there", async () => {
    const user = userEvent.setup();
    toast("Showing FY2026/27");
    render(<Toaster />);
    expect(await screen.findByText("Showing FY2026/27", { selector: "p" })).toBeTruthy();
    act(() => { toast({ id: "x", tone: "error", title: "Didn’t load", action: { label: "Try again", set: { "t.retry": 1 } } }); });
    // an urgent toast is read out by an alert region, so its own box is hidden until focus reaches it
    await user.click(await screen.findByText("Try again"));
    expect(getShared("t.retry")).toBe(1);
    await waitFor(() => expect(screen.queryByText("Didn’t load", { selector: "p" })).toBeNull());
  });
  it("can be dismissed by hand and from code", async () => {
    const user = userEvent.setup();
    render(<Toaster />);
    let id = "";
    act(() => { id = toast({ title: "One", timeout: 0 }); toast({ title: "Two", timeout: 0 }); });
    await screen.findByText("One", { selector: "p" });
    act(() => toast.close(id));
    await waitFor(() => expect(screen.queryByText("One", { selector: "p" })).toBeNull());
    await user.click(screen.getAllByRole("button", { name: "Dismiss" })[0]);
    await waitFor(() => expect(screen.queryByText("Two", { selector: "p" })).toBeNull());
  });
});
