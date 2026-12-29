import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { headLines, layTiles } from "../src/charts/treemap.js";
import { Alert } from "../src/ui/alert.js";
import { Avatar, AvatarGroup, initials } from "../src/ui/avatar.js";
import { BarList, Meter } from "../src/ui/bars.js";
import { Card, Delta, Stat, StatRow } from "../src/ui/card.js";
import { CodeBlock } from "../src/ui/code.js";
import { Empty, Progress, Skeleton, Spinner } from "../src/ui/feedback.js";
import { Item, ItemGroup } from "../src/ui/item.js";
import { Chip, Tag } from "../src/ui/tag.js";
import { Facts, Heading, InlineList, Kbd, List, TitleBlock } from "../src/ui/text.js";

afterEach(cleanup);
const S = { kind: "money", symbol: "S$" } as const;

describe("text", () => {
  it("sizes a heading by job and keeps the tag separate", () => {
    render(<><Heading size="page">A</Heading><Heading size="page" as="h3">B</Heading></>);
    expect(screen.getByRole("heading", { level: 1, name: "A" }).dataset.size).toBe("page");
    expect(screen.getByRole("heading", { level: 3, name: "B" }).dataset.size).toBe("page");
  });
  it("leaves out the parts of a title block it isn't given", () => {
    const { container } = render(<TitleBlock title="Health" meta={["Budget 2026", "3 programmes"]} />);
    expect(container.querySelector(".ub-kicker, .ub-dek")).toBeNull();
    expect(container.querySelectorAll(".ub-meta > span")).toHaveLength(2);
  });
  it("keeps list semantics when the marker is off, and pairs facts", () => {
    render(<><List marker="ruled" items={["One", "Two"]} /><Facts items={[{ label: "Year", value: "2026/27", note: "April to March" }]} /></>);
    expect(screen.getByRole("list").getAttribute("role")).toBe("list");
    expect(screen.getByRole("term").textContent).toBe("Year");
    expect(screen.getAllByRole("definition").map((d) => d.textContent)).toEqual(["2026/27", "April to March"]);
  });
  it("keeps an inline list inside its paragraph", () => {
    // as the browser reads the page's markup, not as React builds it: a <ul> would end the <p>
    document.body.innerHTML = renderToString(<p>The largest are <InlineList items={["Defence", "Health"]} />.</p>);
    expect(document.querySelectorAll("p")).toHaveLength(1);
    expect(document.querySelector("p")!.textContent).toBe("The largest are DefenceHealth.");
    expect(screen.getAllByRole("listitem").map((n) => n.textContent)).toEqual(["Defence", "Health"]);
    document.body.innerHTML = "";
  });
  it("nests keys pressed together", () => {
    const { container } = render(<Kbd keys={["Ctrl", "K"]} />);
    expect(container.querySelectorAll("kbd kbd")).toHaveLength(2);
  });
});

describe("card and stat", () => {
  it("makes the title the link and keeps the actions outside it", () => {
    render(<Card title="Housing" href="/housing" actions={<button type="button">Save</button>} footer="2026">Body</Card>);
    const link = screen.getByRole("link", { name: "Housing" });
    expect(link.className).toBe("ub-card-link");
    expect(link.contains(screen.getByRole("button"))).toBe(false);
  });
  it("draws no empty header", () => {
    const { container } = render(<Card>Only a body</Card>);
    expect(container.querySelector(".ub-card-header, .ub-card-footer, .ub-card-media")).toBeNull();
  });
  it("colours a change only when a good direction is given", () => {
    const { container } = render(<><Delta value={0.042} /><Delta value={0.042} good="up" /><Delta value={0.042} good="down" /><Delta value="−S$0.3bn" good="down" /><Delta value={0} good="up" /></>);
    const d = [...container.querySelectorAll<HTMLElement>(".ub-delta")].map((n) => [n.textContent, n.dataset.dir, n.dataset.sense]);
    expect(d).toEqual([["+4.2%", "up", undefined], ["+4.2%", "up", "good"], ["+4.2%", "up", "bad"], ["−S$0.3bn", "down", "good"], ["0%", "flat", undefined]]);
  });
  it("writes the change with what it is measured against", () => {
    const { container } = render(<Stat label="Health" value={22.5} format={S} change={0.368} basis="on Education" />);
    expect(container.querySelector(".ub-stat-value")!.textContent).toBe("S$22.5bn");
    expect(container.querySelector(".ub-stat-change")!.textContent).toBe("+36.8% on Education");
  });
  it("lets the first figure of a row lead", () => {
    const items = [{ label: "A", value: 1 }, { label: "B", value: 2 }];
    const { container, rerender } = render(<StatRow items={items} />);
    const sizes = () => [...container.querySelectorAll<HTMLElement>(".ub-stat")].map((n) => n.dataset.size);
    expect(sizes()).toEqual(["lg", "md"]);
    rerender(<StatRow items={items} lead={false} />);
    expect(sizes()).toEqual(["md", "md"]);
  });
});

describe("alert, tag, avatar, item", () => {
  it("names the tone in words and only announces when live", () => {
    const { rerender } = render(<Alert tone="error" title="Failed" />);
    expect(screen.getByRole("img", { name: "Error" })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
    rerender(<Alert tone="error" title="Failed" live />);
    expect(screen.getByRole("alert")).toBeTruthy();
  });
  it("toggles a chip, and shares it by name", async () => {
    render(<><Chip bind="t.chip">Health</Chip><Chip bind="t.chip">Also health</Chip><Chip href="/x" current>Link</Chip><Tag>Static</Tag></>);
    const [a, b] = screen.getAllByRole("button");
    await userEvent.click(a!);
    expect([a, b].map((n) => n!.getAttribute("aria-pressed"))).toEqual(["true", "true"]);
    expect(screen.getByRole("link").getAttribute("aria-current")).toBe("true");
  });
  it("makes initials without the joining words and copes with one word or none", () => {
    expect(["Ministry of Health", "Defence", "Prime Minister’s Office", ""].map(initials)).toEqual(["MH", "D", "PO", ""]);
  });
  it("keeps initials under a photo, but not under an emblem", () => {
    render(<><Avatar name="Ada Lovelace" src="a.png" /><Avatar name="Law" src="b.png" shape="emblem" /></>);
    expect(screen.getByRole("img", { name: "Ada Lovelace" }).textContent).toBe("AL");
    expect(screen.getByRole("img", { name: "Law" }).textContent).toBe("");
  });
  it("hides a picture that fails, before or after React is listening, and shows it again if it arrives", async () => {
    const { container, rerender } = render(<Avatar name="Ada Lovelace" src="a.png" />);
    const img = () => container.querySelector("img")!;
    expect(img().hasAttribute("data-failed")).toBe(false);
    fireEvent.error(img());
    expect(img().hasAttribute("data-failed")).toBe(true);
    fireEvent.load(img());
    expect(img().hasAttribute("data-failed")).toBe(false);
    const complete = vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(true);
    rerender(<Avatar name="Law" src="b.png" shape="emblem" />);
    await waitFor(() => expect(img().hasAttribute("data-failed")).toBe(true));
    expect(screen.getByRole("img", { name: "Law" }).dataset.initials).toBe("L");
    complete.mockRestore();
  });
  it("counts the people it doesn't show", () => {
    render(<AvatarGroup label="Team" max={2} people={["A", "B", "C"].map((name) => ({ name }))} />);
    expect(within(screen.getByRole("group", { name: "Team" })).getByText("+1 more")).toBeTruthy();
  });
  it("puts items in a list, the title as the link", () => {
    render(<ItemGroup items={[{ title: "Health", href: "/health", meta: "S$22.5bn", current: true }]}><Item title="Law" /></ItemGroup>);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Health" }).getAttribute("aria-current")).toBe("true");
  });
});

describe("feedback", () => {
  it("says loading once, and hides the shapes", () => {
    const { container } = render(<Skeleton lines={3} label="Loading rows" />);
    expect(screen.getByRole("status").textContent).toBe("Loading rows");
    expect(container.querySelectorAll('.ub-skeleton[aria-hidden="true"]')).toHaveLength(3);
  });
  it("always gives a spinner words", () => {
    render(<Spinner hideLabel />);
    expect(screen.getByRole("status").textContent).toBe("Loading");
  });
  it("reports progress, and leaves the value out when it isn't known", () => {
    const { rerender } = render(<Progress label="Reading" value={12} max={17} valueText="12 of 17" />);
    const bar = () => screen.getByRole("progressbar", { name: "Reading" });
    expect([bar().getAttribute("aria-valuenow"), bar().getAttribute("aria-valuetext")]).toEqual(["12", "12 of 17"]);
    rerender(<Progress label="Reading" />);
    expect(bar().hasAttribute("aria-valuenow")).toBe(false);
  });
  it("shows only the parts of an empty state it is given", () => {
    const { container } = render(<Empty title="No matches" />);
    expect(container.querySelector(".ub-empty-body, .ub-empty-actions, .ub-empty-icon")).toBeNull();
  });
});

describe("bars", () => {
  const items = [{ id: "a", label: "Services", value: 8 }, { id: "b", label: "Prevention", value: 2 }];
  it("works out a meter's share and never overruns", () => {
    const { container, rerender } = render(<Meter label="Of the total" value={1} max={4} />);
    const m = () => container.querySelector<HTMLElement>(".ub-meter")!;
    expect([m().style.getPropertyValue("--value"), m().querySelector("b")!.textContent]).toEqual(["25%", "25%"]);
    rerender(<Meter label="Of the total" value={6} max={4} />);
    expect(m().style.getPropertyValue("--value")).toBe("100%");
    rerender(<Meter label="Of the total" value={6} max={0} />);
    expect([m().style.getPropertyValue("--value"), m().querySelector("b")!.textContent]).toEqual(["0%", "–"]);
  });
  it("is plain text unless rows can do something", () => {
    const { container } = render(<BarList items={items} total={10} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(container.querySelectorAll<HTMLElement>("li > span")[1]!.style.getPropertyValue("--share")).toBe("25%");
    expect([...container.querySelectorAll(".ub-bar-list-share")].map((n) => n.textContent)).toEqual(["80%", "20%"]);
  });
  it("chooses one, shares it by name, and clears it on a second press", async () => {
    const seen = vi.fn();
    render(<><BarList items={items} bind="t.bar" onValueChange={seen} /><BarList items={items} bind="t.bar" /></>);
    const pressed = () => screen.getAllByRole("button").map((b) => b.getAttribute("aria-pressed"));
    await userEvent.click(screen.getAllByRole("button")[1]!);
    expect(pressed()).toEqual(["false", "true", "false", "true"]);
    await userEvent.click(screen.getAllByRole("button")[3]!);
    expect(pressed()).toEqual(["false", "false", "false", "false"]);
    expect(seen).toHaveBeenCalledWith("b");
  });
  it("links rows that have an href", () => {
    render(<BarList items={[{ ...items[0]!, href: "/a" }]} />);
    expect(screen.getByRole("link").getAttribute("href")).toBe("/a");
  });
});

describe("code block", () => {
  it("copies and says so", async () => {
    const user = userEvent.setup();
    render(<CodeBlock code="select 1" title="Query" />);
    await user.click(screen.getByRole("button", { name: "Copy" }));
    expect(await navigator.clipboard.readText()).toBe("select 1");
    expect(screen.getByRole("button", { name: "Copied" })).toBeTruthy();
  });
  it("says when the browser won't let it copy", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValueOnce(new Error("blocked"));
    render(<CodeBlock code="select 1" />);
    await user.click(screen.getByRole("button", { name: "Copy" }));
    expect(screen.getByRole("button", { name: "Couldn’t copy" })).toBeTruthy();
  });
});

describe("a treemap group's name", () => {
  const fmt = (v: number) => `S$${v}bn`, node = { name: "Security and external relations", v: 37.3 };
  const flat = (l: ReturnType<typeof headLines>) => l?.map((x) => (typeof x === "string" ? x : [x.text, x.value].filter(Boolean).join(" ")));
  it("keeps its words and its figure where there is height, and is cut only in one line", () => {
    expect(flat(headLines(node, 400, 1, fmt))).toEqual(["Security and external relations S$37.3bn"]);
    expect(flat(headLines(node, 120, 3, fmt))).toEqual(["Security and", "external relations", "S$37.3bn"]);
    expect(flat(headLines(node, 98, 1, fmt))![0]).toMatch(/…$/);
    // the short form with its figure beats three lines without one, but not the whole name on one line
    expect(flat(headLines({ ...node, short: "Security" }, 98, 3, fmt))).toEqual(["Security", "S$37.3bn"]);
    expect(flat(headLines({ ...node, short: "Security" }, 215, 1, fmt))).toEqual(["Security and external relations"]);
  });
  it("gets a taller strip in a narrow, tall group, and the tiles start under it", () => {
    const leaf = (name: string, v: number) => ({ node: { id: name, name, v, group: "", kids: [], up: null }, kids: [] });
    const group = (name: string, vs: number[]) => ({ ...leaf(name, vs.reduce((a, b) => a + b, 0)), kids: vs.map((v, i) => leaf(`${name}${i}`, v)) });
    const { heads, tiles } = layTiles({ ...leaf("all", 0), kids: [group("Social development", [24, 22, 14, 5]), group("Security and external relations", [25, 9, 1.5, 1]), group("Economy", [15, 14])] }, 310, 384, fmt);
    const tall = heads[1]!, own = tiles.filter((t) => t.top === tall.node), rows = tall.head!.rows;
    expect(rows).toBeGreaterThan(1);
    expect(heads[0]!.head!.rows).toBe(1);
    expect(Math.min(...own.map((t) => t.y0)) - tall.y0).toBeGreaterThanOrEqual(rows * 15);
    expect(Math.max(...own.map((t) => t.y1))).toBeLessThanOrEqual(tall.y1 + 0.01);
  });
});
