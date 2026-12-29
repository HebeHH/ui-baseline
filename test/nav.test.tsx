import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getShared, setShared } from "../src/state/index.js";
import { AlertDialog, Dialog } from "../src/ui/dialog.js";
import { DropdownMenu } from "../src/ui/dropdown-menu.js";
import { DockedSheet, Sheet } from "../src/ui/sheet.js";
import { Toaster } from "../src/ui/toast.js";
import { Accordion } from "../src/ui/accordion.js";
import { Carousel } from "../src/ui/carousel.js";
import { NavigationMenu } from "../src/ui/navigation-menu.js";
import { Resizable } from "../src/ui/resizable.js";
import { Sidebar } from "../src/ui/sidebar.js";
import { Tabs } from "../src/ui/tabs.js";

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

/** A screen that can be folded and unfolded: matchMedia for the one width, and a way to change it. */
function foldable(narrow: boolean) {
  const media = Object.assign(new EventTarget(), { matches: narrow });
  vi.stubGlobal("matchMedia", (query: string) => (/max-width/.test(query) ? media : Object.assign(new EventTarget(), { matches: false })));
  return (next: boolean) => act(() => { media.matches = next; media.dispatchEvent(Object.assign(new Event("change"), { matches: next })); });
}

describe("Tabs", () => {
  const tabs = [{ value: "out", label: "Spending", count: "137.3" }, { value: "in", label: "Revenue" }, { value: "method", label: "Method", disabled: true }];
  it("shows one panel, moves with the arrow keys and shares its value", async () => {
    const user = userEvent.setup();
    render(<Tabs label="Money" bind="n.tab" tabs={tabs} {...{ "panel-out": <p>Out</p>, panelIn: <p>In</p> }} />);
    expect(screen.getByRole("tablist", { name: "Money" })).toBeTruthy();
    expect(screen.getByText("Out")).toBeTruthy();
    expect(screen.queryByText("In")).toBeNull();
    await user.click(screen.getByRole("tab", { name: /Spending/ }));
    await user.keyboard("{ArrowRight}");
    await waitFor(() => expect(getShared("n.tab")).toBe("in"));
    expect(screen.getByRole("tabpanel").textContent).toBe("In");
    act(() => setShared("n.tab", "out"));
    expect(screen.getByRole("tab", { name: /Spending/ }).getAttribute("aria-selected")).toBe("true");
  });
  it("is a plain switch when there are no panels", () => {
    render(<Tabs label="View" tabs={tabs} />);
    expect(screen.queryByRole("tabpanel")).toBeNull();
  });
});

describe("Accordion", () => {
  const items = [{ value: "a", title: "Health", hint: "S$22.5bn", content: <p>Hospitals</p> }, { value: "b", title: "Transport", content: <p>Rail</p> }];
  it("opens one at a time, or several", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Accordion items={items} bind="n.one" />);
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: /Health/ }));
    await user.click(screen.getByRole("button", { name: "Transport" }));
    expect(getShared("n.one")).toEqual(["b"]);
    unmount();
    render(<Accordion items={items} multiple bind="n.many" defaultValue={["a"]} />);
    await user.click(screen.getByRole("button", { name: "Transport" }));
    expect(getShared("n.many")).toEqual(["a", "b"]);
    expect(screen.getByText("Hospitals")).toBeTruthy();
    expect(screen.getByText("Rail")).toBeTruthy();
  });
});

describe("NavigationMenu", () => {
  const items = [{ label: "Spending", links: [{ label: "Ministries", href: "/m", note: "17 of them" }, { label: "Transfers", href: "/t" }] }, { label: "Stories", href: "/s" }];
  it("opens a panel and marks where you are", async () => {
    const user = userEvent.setup();
    const { container } = render(<NavigationMenu items={items} currentHref="/m" collapse={false} />);
    const trigger = screen.getByRole("button", { name: "Spending" });
    expect(trigger.hasAttribute("data-current")).toBe(true);
    expect(container.querySelector('a[href="/s"]')!.hasAttribute("aria-current")).toBe(false);
    await user.click(trigger);
    expect((await screen.findByRole("link", { name: /Ministries/ })).getAttribute("aria-current")).toBe("page");
  });
  it("offers every link in one sheet on small screens", async () => {
    const user = userEvent.setup();
    render(<NavigationMenu items={items} />);
    await user.click(screen.getByRole("button", { name: "Menu" }));
    const sheet = await screen.findByRole("dialog", { name: "Menu" });
    expect(within(sheet).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["/m", "/t", "/s"]);
  });
  it("lets go of what is open when the screen unfolds or folds, since its button has gone", async () => {
    const user = userEvent.setup(), fold = foldable(true);
    render(<NavigationMenu items={items} />);
    await user.click(screen.getByRole("button", { name: "Menu" }));
    await screen.findByRole("dialog", { name: "Menu" });
    fold(false);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.querySelector(".ub-backdrop")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Spending" }));
    await screen.findByRole("link", { name: /Ministries/ });
    fold(true);
    await waitFor(() => expect(screen.queryByRole("link", { name: /Ministries/ })).toBeNull());
  });
});

describe("Sidebar", () => {
  it("folds to icons and keeps every link's name", async () => {
    const user = userEvent.setup();
    render(<Sidebar title="Budget" bind="n.fold" currentHref="/by-ministry" groups={[{ title: "Explore", links: [{ label: "Spending", href: "/s", icon: "flow", links: [{ label: "By ministry", href: "/by-ministry" }] }, { label: "Revenue", href: "/r", icon: "chart" }] }]} />);
    expect(screen.getByRole("link", { name: "By ministry" }).getAttribute("aria-current")).toBe("page");
    await user.click(screen.getByRole("button", { name: "Fold to icons" }));
    expect(getShared("n.fold")).toBe(true);
    expect(screen.queryByRole("link", { name: "By ministry" })).toBeNull();
    expect(screen.getByRole("link", { name: "Spending" }).getAttribute("aria-current")).toBe("true");
    await user.click(screen.getByRole("button", { name: "Show labels" }));
    expect(screen.getByRole("link", { name: "By ministry" })).toBeTruthy();
  });
  it("closes its sheet when the screen unfolds and the sidebar is back", async () => {
    const user = userEvent.setup(), fold = foldable(true);
    render(<Sidebar title="Budget" groups={[{ links: [{ label: "Revenue", href: "/r", icon: "chart" }] }]} />);
    await user.click(screen.getByRole("button", { name: "Budget" }));
    await screen.findByRole("dialog", { name: "Budget" });
    fold(false);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("Resizable", () => {
  it("moves with the keyboard, within its limits, and goes home", async () => {
    const user = userEvent.setup();
    const { container } = render(<Resizable label="Width of the list" defaultValue={40} min={25} max={70} start="A" end="B" />);
    const bar = screen.getByRole("separator", { name: "Width of the list" });
    const now = () => bar.getAttribute("aria-valuenow");
    bar.focus();
    await user.keyboard("{ArrowRight}");
    expect(now()).toBe("42");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(now()).toBe("32");
    await user.keyboard("{End}{ArrowRight}");
    expect(now()).toBe("70");
    await user.keyboard("{Enter}");
    expect((container.firstElementChild as HTMLElement).style.getPropertyValue("--split")).toBe("40%");
  });
  it("follows the pointer", () => {
    const { container } = render(<Resizable label="Width" start="A" end="B" />);
    vi.spyOn(container.firstElementChild!, "getBoundingClientRect").mockReturnValue({ left: 100, top: 0, width: 400, height: 100 } as DOMRect);
    const bar = screen.getByRole("separator");
    fireEvent.pointerDown(bar, { button: 0, pointerId: 1 });
    fireEvent.pointerMove(bar, { clientX: 200, pointerId: 1 });
    expect(bar.getAttribute("aria-valuenow")).toBe("25");
    fireEvent.pointerUp(bar, { pointerId: 1 });
    fireEvent.pointerMove(bar, { clientX: 400, pointerId: 1 });
    expect(bar.getAttribute("aria-valuenow")).toBe("25");
  });
});

describe("Carousel", () => {
  it("says where you are and moves one item at a time", async () => {
    const user = userEvent.setup();
    // jsdom has no layout: a 100-wide track, 90-wide items, and a scroll position the test keeps
    let left = 0;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const i = this.dataset.i;
      const x = i === undefined ? 0 : Number(i) * 95 - left, w = i === undefined ? 100 : 90;
      return { left: x, right: x + w, width: w, top: 0, bottom: 0, height: 0 } as DOMRect;
    });
    vi.spyOn(HTMLElement.prototype, "offsetLeft", "get").mockImplementation(function (this: HTMLElement) { return Number(this.dataset.i ?? 0) * 95; });
    HTMLElement.prototype.scrollTo = function (this: HTMLElement, o: ScrollToOptions) { left = o.left!; this.dispatchEvent(new Event("scroll")); } as never;
    render(<Carousel label="Ministries">{[0, 1, 2].map((i) => <article key={i} data-i={i}>Item {i}</article>)}</Carousel>);
    expect(screen.getByText("1 of 3")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Previous" }).getAttribute("aria-disabled")).toBe("true");
    await user.click(screen.getByRole("button", { name: "Next" }));
    await screen.findByText("2 of 3");
    screen.getByRole("group", { name: "Ministries" }).focus();
    await user.keyboard("{ArrowRight}");
    await screen.findByText("3 of 3");
    expect(screen.getByRole("button", { name: "Next" }).getAttribute("aria-disabled")).toBe("true");
  });
});

describe("as islands", () => {
  it("wake up on server markup without a mismatch", async () => {
    const all = (
      <>
        <Dialog trigger="Open" title="T" /><AlertDialog trigger="Delete" title="Sure?" confirmLabel="Delete" /><Sheet trigger="Filters" title="F" /><Sheet swipe trigger="More" title="M" />
        <DockedSheet bind="h.open" items={{ a: { title: "A" } }}>x</DockedSheet><DropdownMenu trigger="Menu" items={[{ label: "One" }]} /><Toaster />
        <Tabs label="V" tabs={[{ value: "a", label: "A", content: "a" }]} /><Accordion items={[{ value: "a", title: "A", content: "a" }]} defaultValue={["a"]} />
        <NavigationMenu items={[{ label: "S", links: [{ label: "L", href: "/l" }] }]} /><Sidebar title="B" groups={[]} /><Resizable label="W" /><Carousel label="C"><p>1</p></Carousel>
      </>
    );
    const box = document.createElement("div");
    document.body.append(box);
    const complaints = vi.spyOn(console, "error").mockImplementation(() => {}), wrong = vi.fn();
    box.innerHTML = renderToString(all);
    complaints.mockClear();
    let root!: ReturnType<typeof hydrateRoot>;
    await act(async () => { root = hydrateRoot(box, all, { onRecoverableError: wrong }); });
    expect(wrong).not.toHaveBeenCalled();
    expect(complaints.mock.calls.map((c) => String(c[0]).slice(0, 200))).toEqual([]);
    await act(async () => root.unmount());
    box.remove();
  });
});
