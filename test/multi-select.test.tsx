import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { MultiSelect, type MultiSelectProps } from "../src/ui/multi-select.js";
import { getShared, setShared } from "../src/state/index.js";

const COUNTRIES = [
  { value: "au", label: "Australia" }, { value: "at", label: "Austria" }, { value: "ca", label: "Canada" }, { value: "dk", label: "Denmark" },
  { value: "fi", label: "Finland" }, { value: "fr", label: "France" }, { value: "ie", label: "Ireland" }, { value: "jp", label: "Japan" },
  { value: "nz", label: "New Zealand", keywords: ["NZ", "Aotearoa"], hint: "Pacific" }, { value: "no", label: "Norway" }, { value: "sg", label: "Singapore" }, { value: "se", label: "Sweden" },
  { value: "gb", label: "United Kingdom", keywords: ["UK"] },
];
const few = COUNTRIES.slice(0, 12);
const setup = (props: Partial<MultiSelectProps> = {}) => {
  const onValueChange = vi.fn();
  const view = render(<><MultiSelect label="Country" noun="countries" options={COUNTRIES} onValueChange={onValueChange} {...props} /><button>after</button></>);
  const last = () => onValueChange.mock.lastCall?.[0] as string[] | undefined;
  return { user: userEvent.setup(), box: screen.getByRole("combobox"), onValueChange, last, ...view };
};
const chips = () => [...document.querySelectorAll(".ub-ms-chip")].map((c) => c.textContent);
const selectedRows = () => within(screen.getByRole("group", { name: "Selected", hidden: true })).queryAllByRole("option").map((r) => r.querySelector(".ub-option-text")!.textContent);
const rows = () => screen.getAllByRole("option").map((r) => r.querySelector(".ub-option-text")!.textContent);
const highlighted = () => document.querySelector("[data-active] .ub-option-text")?.textContent;
afterEach(cleanup);

describe("nothing selected means everything", () => {
  it("says so, and the value is empty", async () => {
    const { user, box } = setup();
    expect(box).toHaveProperty("placeholder", "All countries");
    await user.click(box);
    expect(screen.getByText("None selected, so all are shown")).toBeTruthy();
    expect(rows()).toHaveLength(13);
    expect(document.querySelector(".ub-listbox-head")).toBeNull();
  });
  it("goes back to everything when the last one is removed", async () => {
    const { user, box, last } = setup({ defaultValue: ["fr"] });
    await user.click(box);
    await user.keyboard("{Backspace}");
    expect(last()).toEqual([]);
    await user.tab();
    expect(box).toHaveProperty("placeholder", "All countries");
  });
});

describe("the closed box", () => {
  it("lists the picks when focus is elsewhere", () => {
    setup({ defaultValue: ["jp", "au"] });
    expect(document.activeElement).toBe(document.body);
    expect(chips()).toEqual(["Japan", "Australia"]);
  });
  it("can show a count instead", () => {
    setup({ defaultValue: ["jp", "au", "fr"], summary: "count" });
    expect(screen.getByText("3 countries")).toBeTruthy();
  });
  it("folds the earliest picks into +N, so the last chip is the one Backspace removes", async () => {
    const width = vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (this: HTMLElement) { return this.className.includes("ub-ms-chip") ? 80 : 20; });
    const room = vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(function (this: Element) { return this.className.includes?.("ub-ms-control") ? 220 : 0; });
    const { user, box, last } = setup({ defaultValue: ["jp", "au", "fr", "nz"] });
    const visible = () => [...document.querySelectorAll(".ub-ms-chip:not([data-folded])")].map((c) => c.textContent);
    expect(document.querySelector(".ub-ms-more:not([data-folded])")!.textContent).toBe("+2");
    expect(visible()).toEqual(["France", "New Zealand"]);
    await user.click(box);
    expect(selectedRows()).toEqual(["Japan", "Australia", "France", "New Zealand"]);
    await user.keyboard("{Backspace}");
    expect(last()).toEqual(["jp", "au", "fr"]);
    expect(visible()).toEqual(["Australia", "France"]);
    expect(document.querySelector(".ub-ms-more:not([data-folded])")!.textContent).toBe("+1");
    width.mockRestore(); room.mockRestore();
  });
});

describe("the open list", () => {
  it("puts the selected first, in pick order, marked, then the rest", async () => {
    const { user, box } = setup({ defaultValue: ["se", "ca"] });
    await user.click(box);
    expect(selectedRows()).toEqual(["Sweden", "Canada"]);
    expect(rows().slice(0, 3)).toEqual(["Sweden", "Canada", "Australia"]);
    expect(screen.getAllByRole("option", { selected: true })).toHaveLength(2);
    expect(rows().filter((r) => r === "Sweden")).toHaveLength(1);
    expect(screen.getByText("Other countries")).toBeTruthy();
  });
  it("moves a row between the groups at once, both ways", async () => {
    const { user, box, last } = setup();
    await user.click(box);
    await user.click(screen.getByRole("option", { name: /Japan/ }));
    expect(selectedRows()).toEqual(["Japan"]);
    await user.click(screen.getByRole("option", { name: /Canada/ }));
    expect(last()).toEqual(["jp", "ca"]);
    await user.click(screen.getByRole("option", { name: /Japan/ }));
    expect(selectedRows()).toEqual(["Canada"]);
    expect(rows()).toContain("Japan");
    expect(last()).toEqual(["ca"]);
  });
  it("keeps its scroll position when a click moves a row", async () => {
    const { user, box } = setup();
    await user.click(box);
    const list = screen.getByRole("listbox");
    list.scrollTop = 140;
    await user.click(screen.getByRole("option", { name: /Norway/ }));
    expect(list.scrollTop).toBe(140);
    await user.click(screen.getByRole("option", { name: /Norway/ }));
    expect(list.scrollTop).toBe(140);
  });
  it("closes when focus leaves, and forgets the search", async () => {
    const { user, box } = setup();
    await user.type(box, "swe");
    await user.click(screen.getByText("after"));
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(box).toHaveProperty("value", "");
  });
});

describe("the keyboard", () => {
  it("highlights the top match that isn't selected", async () => {
    const { user, box, last } = setup({ defaultValue: ["au"] });
    await user.click(box);
    expect(highlighted()).toBe("Austria");
    await user.type(box, "aus");
    expect(rows()).toEqual(["Australia", "Austria"]);
    expect(highlighted()).toBe("Austria");
    await user.keyboard("{Enter}");
    expect(last()).toEqual(["au", "at"]);
    expect(box).toHaveProperty("value", "");
  });
  it("highlights nothing when every match is selected, so Enter can't remove one by accident", async () => {
    const { user, box, onValueChange } = setup({ defaultValue: ["se"] });
    await user.type(box, "swe");
    expect(highlighted()).toBeUndefined();
    await user.keyboard("{Enter}");
    expect(onValueChange).not.toHaveBeenCalled();
  });
  it("arrows reach selected rows too, and Enter removes one", async () => {
    const { user, box, last } = setup({ defaultValue: ["se", "ca"] });
    await user.click(box);
    await user.keyboard("{ArrowUp}");
    expect(highlighted()).toBe("Canada");
    await user.keyboard("{Enter}");
    expect(last()).toEqual(["se"]);
    expect(highlighted()).toBe("Australia");
  });
  it("Backspace removes the last one added, and only when nothing is typed", async () => {
    const { user, box, last } = setup({ defaultValue: ["se", "ca"] });
    await user.type(box, "xy{Backspace}");
    expect(chips()).toEqual(["Sweden", "Canada"]);
    await user.keyboard("{Backspace}{Backspace}");
    expect(last()).toEqual(["se"]);
    expect(chips()).toEqual(["Sweden"]);
    expect(selectedRows()).toEqual(["Sweden"]);
  });
  it("Escape clears the search, then closes", async () => {
    const { user, box } = setup();
    await user.type(box, "swe");
    await user.keyboard("{Escape}");
    expect(rows()).toHaveLength(13);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(document.activeElement).toBe(box);
  });
});

describe("search", () => {
  it("finds by quiet keywords, shows the hint, and marks the match", async () => {
    const { user, box, last } = setup();
    await user.type(box, "nz");
    expect(rows()).toEqual(["New Zealand"]);
    expect(screen.getByText("Pacific")).toBeTruthy();
    expect(screen.queryByText("Aotearoa")).toBeNull();
    await user.keyboard("{Enter}");
    expect(last()).toEqual(["nz"]);
    await user.type(box, "swe");
    expect(document.querySelector("mark")!.textContent).toBe("Swe");
  });
  it("a click keeps the search, so several matches can be ticked", async () => {
    const { user, box, last } = setup();
    await user.type(box, "aus");
    await user.click(screen.getByRole("option", { name: /Austria/ }));
    expect(box).toHaveProperty("value", "aus");
    await user.click(screen.getByRole("option", { name: /Australia/ }));
    expect(last()).toEqual(["at", "au"]);
  });
  it("appears only above twelve options", async () => {
    const { user, box } = setup({ options: few });
    expect(box).toHaveProperty("readOnly", true);
    await user.click(box);
    await user.keyboard("s");
    expect(rows()).toHaveLength(12);
    expect(highlighted()).toBe("Singapore");
    cleanup();
    expect(setup().box).toHaveProperty("readOnly", false);
  });
});

describe("removing", () => {
  it("by a chip's button, without opening", async () => {
    const { user, last } = setup({ defaultValue: ["se", "ca", "fr"] });
    await user.click(screen.getByRole("button", { name: "Remove Canada" }));
    expect(last()).toEqual(["se", "fr"]);
    expect(screen.queryByRole("listbox")).toBeNull();
  });
  it("all at once", async () => {
    const { user, box, last } = setup({ defaultValue: ["se", "ca"] });
    await user.click(box);
    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(last()).toEqual([]);
    expect(document.activeElement).toBe(box);
  });
});

it("shares its value through bind, both ways", async () => {
  const { user, box } = setup({ bind: "test.countries" });
  await user.type(box, "nz{Enter}");
  expect(getShared("test.countries")).toEqual(["nz"]);
  act(() => setShared("test.countries", ["fr", "nz"]));
  expect(chips()).toEqual(["France", "New Zealand"]);
});
it("a row sliding under a still pointer doesn't take the highlight", async () => {
  const { user, box } = setup();
  await user.click(box);
  const at = { clientX: 5, clientY: 50 };
  fireEvent.mouseMove(screen.getByRole("option", { name: /Denmark/ }), at);
  expect(highlighted()).toBe("Denmark");
  fireEvent.click(screen.getByRole("option", { name: /Denmark/ }), at);
  fireEvent.mouseMove(screen.getByRole("option", { name: /Canada/ }), at);
  expect(highlighted()).toBe("Australia");
});

it("shows an option's colour in its row and its chip", async () => {
  const { user, box } = setup({ options: [{ value: "a", label: "Social", swatch: 0 }, { value: "b", label: "Security", swatch: 1 }], defaultValue: ["b"] });
  expect(document.querySelectorAll(".ub-ms-chip .ub-swatch")).toHaveLength(1);
  await user.click(box);
  expect(document.querySelectorAll(".ub-option .ub-swatch")).toHaveLength(2);
});
it("takes one plain word from a chart that shares its name", () => {
  setShared<unknown>("test.word", "fr");
  setup({ bind: "test.word" });
  expect(chips()).toEqual(["France"]);
  act(() => setShared<unknown>("test.word", null));
  expect(chips()).toEqual([]);
});

describe("with a keyboard over half the screen", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
  /** A control 44 high at `top`, a list that would like 380, and 400 of 700 left to see. */
  function squeeze(top: number, coarse: boolean) {
    vi.stubGlobal("innerHeight", 700);
    vi.stubGlobal("visualViewport", Object.assign(new EventTarget(), { height: 400, offsetTop: 0, scale: 1 }));
    vi.stubGlobal("matchMedia", (q: string) => Object.assign(new EventTarget(), { matches: coarse && /coarse/.test(q) }));
    let at = top;
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(380);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(() => new DOMRect(0, at, 300, 44));
    const into = vi.fn(() => { at = 0; });
    Element.prototype.scrollIntoView = into;
    return into;
  }
  const drop = () => { const el = document.querySelector<HTMLElement>(".ub-drop")!; return [el.dataset.side, el.style.getPropertyValue("--available-height")]; };
  it("moves the box to the top of the screen, and the list has all that is left above the keyboard", async () => {
    const into = squeeze(180, true);
    const { user, box } = setup();
    await user.click(box);
    expect(into).toHaveBeenCalledTimes(1);
    expect(drop()).toEqual(["bottom", "356px"]);
  });
  it("leaves the page alone when there is room for four rows, or a mouse", async () => {
    const roomy = squeeze(100, true);
    const first = setup();
    await first.user.click(first.box);
    expect(roomy).not.toHaveBeenCalled();
    expect(drop()).toEqual(["bottom", "256px"]);
    cleanup(); vi.restoreAllMocks();
    const mouse = squeeze(180, false);
    const second = setup();
    await second.user.click(second.box);
    expect(mouse).not.toHaveBeenCalled();
  });
});
