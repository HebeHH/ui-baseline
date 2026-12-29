import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { userEvent } from "@testing-library/user-event";
import { Field, FieldGroup } from "../src/ui/field.js";
import { Input, InputGroup, SearchInput, Textarea } from "../src/ui/input.js";
import { NumberField } from "../src/ui/number-field.js";
import { NativeSelect, Select } from "../src/ui/select.js";
import { Checkbox, CheckboxGroup } from "../src/ui/checkbox.js";
import { RadioGroup } from "../src/ui/radio-group.js";
import { Switch } from "../src/ui/switch.js";
import { Toggle, ToggleGroup } from "../src/ui/toggle.js";
import { Slider, StepSlider } from "../src/ui/slider.js";
import { addMonths, Calendar, DateInput, DatePicker, DateRangePicker } from "../src/ui/date-picker.js";
import { Combobox, dropX } from "../src/ui/combobox.js";
import { CommandPalette } from "../src/ui/command.js";
import { pageItems, Pagination } from "../src/ui/pagination.js";
import { MultiSelect } from "../src/ui/multi-select.js";
import { DataTable } from "../src/ui/data-table.js";
import { getShared, setShared } from "../src/state/index.js";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

/** A screen that can be folded and unfolded: matchMedia for the one width, and a way to change it. */
function foldable(narrow: boolean) {
  const media = Object.assign(new EventTarget(), { matches: narrow });
  vi.stubGlobal("matchMedia", (query: string) => (/max-width/.test(query) ? media : Object.assign(new EventTarget(), { matches: false })));
  return (next: boolean) => act(() => { media.matches = next; media.dispatchEvent(Object.assign(new Event("change"), { matches: next })); });
}
const SECTORS = [{ value: "social", label: "Social development" }, { value: "security", label: "Security" }, { value: "economic", label: "Economic development", keywords: ["trade"] }];

describe("names and descriptions", () => {
  it("every labelled control can be found by its label", () => {
    render(<>
      <Input label="Agency" /><Textarea label="Notes" /><SearchInput label="Find" /><NumberField label="Amount" /><NativeSelect label="Year" options={["2025", "2026"]} />
      <Select label="Sector" options={SECTORS} /><MultiSelect label="Ministries" options={["Health"]} /><Combobox label="Programme" options={SECTORS} /><DateInput label="From" /><InputGroup label="Phone" prefix="+64" />
      <Slider label="Share" />
    </>);
    for (const name of ["Agency", "Notes", "Find", "Amount", "Year", "Sector", "Ministries", "Programme", "From", "Phone", "Share"]) expect(screen.getAllByLabelText(name).length, name).toBeGreaterThan(0);
  });
  it("ties the hint, then the error, to the control", () => {
    const { rerender } = render(<Input label="Agency" hint="As in the Estimates" />);
    const described = () => document.getElementById(screen.getByLabelText("Agency").getAttribute("aria-describedby")!)!.textContent;
    expect(described()).toBe("As in the Estimates");
    rerender(<Input label="Agency" hint="As in the Estimates" error="Enter an agency" />);
    expect(described()).toBe("Enter an agency");
    expect(screen.getByLabelText("Agency").getAttribute("aria-invalid")).toBe("true");
  });
  it("a Field names the control inside it", () => {
    render(<FieldGroup><Field label="Agency" hint="Any" note="Optional"><Input /></Field><Field label="Sector"><Select options={SECTORS} /></Field></FieldGroup>);
    expect(screen.getByLabelText(/Agency/).getAttribute("aria-describedby")).toMatch(/-hint$/);
    expect(screen.getByLabelText("Sector").tagName).toBe("BUTTON");
  });
  it("a hidden label still names it", () => {
    render(<NativeSelect label="Year" labelHidden options={["2026"]} />);
    expect(screen.getByRole("combobox", { name: "Year" })).toBeTruthy();
    expect(screen.queryByText("Year")).toBeNull();
  });
});

describe("two controls on one shared value", () => {
  it("text, choices, flags and numbers", async () => {
    const user = userEvent.setup();
    render(<>
      <Input label="One" bind="f.text" /><SearchInput label="Two" bind="f.text" />
      <NativeSelect label="Three" bind="f.pick" options={SECTORS} /><RadioGroup label="Four" bind="f.pick" options={SECTORS} />
      <Checkbox label="Five" bind="f.on" /><Switch label="Six" bind="f.on" />
      <CheckboxGroup label="Seven" bind="f.many" options={SECTORS} all="All of them" /><MultiSelect label="Eight" bind="f.many" options={SECTORS} />
    </>);
    await user.type(screen.getByLabelText("One"), "tax");
    expect(screen.getByLabelText("Two")).toHaveProperty("value", "tax");
    await user.click(screen.getByRole("button", { name: "Clear search" }));
    expect(screen.getByLabelText("One")).toHaveProperty("value", "");
    await user.selectOptions(screen.getByLabelText("Three"), "economic");
    expect(within(screen.getByRole("group", { name: "Four" })).getByLabelText("Economic development")).toHaveProperty("checked", true);
    await user.click(screen.getByLabelText("Five"));
    expect(screen.getByRole("switch", { name: "Six" })).toHaveProperty("checked", true);
    const many = within(screen.getByRole("group", { name: "Seven" }));
    await user.click(many.getByLabelText("Security"));
    expect(many.getByLabelText("All of them")).toHaveProperty("indeterminate", true);
    await user.click(many.getByLabelText("Social development"));
    expect([...document.querySelectorAll(".ub-ms-chip")].map((c) => c.textContent)).toEqual(["Security", "Social development"]);
    await user.click(many.getByLabelText("All of them"));
    expect(getShared("f.many")).toEqual(["security", "social", "economic"]);
  });
});

describe("numbers", () => {
  it("reads commas, tidies on leaving, steps and stops at the limits", async () => {
    const user = userEvent.setup(), onValueChange = vi.fn();
    render(<NumberField label="Amount" min={0} max={2000} step={100} onValueChange={onValueChange} />);
    const box = screen.getByLabelText("Amount");
    await user.type(box, "1,900");
    await user.tab();
    expect(box).toHaveProperty("value", "1,900");
    await user.click(box);
    await user.keyboard("{ArrowUp}{ArrowUp}");
    expect(onValueChange.mock.lastCall![0]).toBe(2000);
    await user.clear(box);
    expect(onValueChange.mock.lastCall![0]).toBeNull();
  });
  it("a slider writes its value in the given format", () => {
    render(<><Slider label="Budget" defaultValue={20} max={30} format={{ kind: "money", symbol: "S$" }} /><Slider label="Years" range min={2015} max={2026} defaultValue={[2018, 2024]} format={{ kind: "year" }} /></>);
    expect(screen.getByText("S$20.0bn")).toBeTruthy();
    expect(screen.getByText("2018 – 2024")).toBeTruthy();
    expect(screen.getByLabelText("Years, from").getAttribute("aria-valuetext")).toBe("2018");
  });
  it("a slider moves by keyboard", () => {
    render(<Slider label="Budget" bind="f.slide" defaultValue={20} />);
    const thumb = screen.getByRole("slider");
    act(() => thumb.focus());
    fireEvent.keyDown(thumb, { key: "ArrowRight" });
    expect(getShared("f.slide")).toBe(21);
  });
});

describe("sliders", () => {
  it("clicking the label goes to the slider, or the first of two", async () => {
    const user = userEvent.setup();
    render(<><Slider label="Budget" /><Slider label="Years" range /><Slider label="Rows" inline /></>);
    for (const [text, name] of [["Budget", "Budget"], ["Years", "Years, from"], ["Rows", "Rows"]] as const) {
      await user.click(screen.getByText(text));
      expect(document.activeElement!.getAttribute("aria-label")).toBe(name);
    }
  });
  it("the readout is on the label's row", () => {
    render(<Slider label="Budget" defaultValue={20} />);
    expect(screen.getByText("Budget").parentElement!.textContent).toBe("Budget20");
  });
});

it("Reset puts every control back to where it started", async () => {
  const user = userEvent.setup();
  render(<form>
    <Input label="Text" defaultValue="as it was" /><NativeSelect label="Year" options={["2025", "2026"]} defaultValue="2026" /><Checkbox label="Remember" defaultValue /><Switch label="Labels" />
    <CheckboxGroup label="Show" options={["Grid", "Totals"]} defaultValue={["Grid"]} /><RadioGroup label="Count" options={["All", "Some"]} defaultValue="All" /><ToggleGroup label="View" options={["Chart", "Table"]} />
    <MultiSelect label="Sector" options={SECTORS} defaultValue={["social"]} /><Slider label="Share" defaultValue={20} /><NumberField label="Amount" defaultValue={5} />
    <button type="reset">Reset</button>
  </form>);
  const now = () => [
    ...["Text", "Year", "Amount"].map((l) => (screen.getByLabelText(l) as HTMLInputElement).value),
    ...["Remember", "Labels", "Grid", "Totals", "All", "Some", "Chart", "Table"].map((l) => (screen.getByLabelText(l) as HTMLInputElement).checked),
    document.querySelector(".ub-ms-chips")?.textContent, document.querySelector("output")!.textContent,
  ];
  const before = now();
  await user.type(screen.getByLabelText("Text"), "x");
  await user.selectOptions(screen.getByLabelText("Year"), "2025");
  for (const l of ["Remember", "Labels", "Grid", "Totals", "Some", "Table", "Remove Social development"]) await user.click(screen.getByLabelText(l));
  await user.type(screen.getByLabelText("Amount"), "0");
  const thumb = screen.getByRole("slider");
  act(() => thumb.focus());
  fireEvent.keyDown(thumb, { key: "ArrowRight" });
  expect(now().filter((v, i) => v === before[i])).toEqual([]);
  await user.click(screen.getByRole("button", { name: "Reset" }));
  await waitFor(() => expect(now()).toEqual(before));
  // nothing changed since, so React has nothing to redraw, but the browser still moves a select to its first option
  await user.click(screen.getByRole("button", { name: "Reset" }));
  await act(async () => { await new Promise((r) => setTimeout(r)); });
  expect(now()).toEqual(before);
});

it("a dropdown lines up with one side of its control, and stays off the screen's edge", () => {
  expect(dropX({ left: 100, right: 250 }, 300, 1000)).toBe(100);
  expect(dropX({ left: 800, right: 950 }, 300, 1000)).toBe(650);
  expect(dropX({ left: 100, right: 250 }, 300, 340)).toBe(32);
});

describe("choices", () => {
  it("a rich select opens, picks and shows it", async () => {
    const user = userEvent.setup(), onValueChange = vi.fn();
    render(<div data-density="compact"><Select label="Sector" onValueChange={onValueChange} options={SECTORS.map((s) => ({ ...s, description: `About ${s.value}` }))} /></div>);
    await user.click(screen.getByLabelText("Sector"));
    const list = await screen.findByRole("listbox");
    expect(list.closest("[data-density]")!.getAttribute("data-density")).toBe("compact");
    await user.click(within(list).getByRole("option", { name: /Security/ }));
    expect(onValueChange).toHaveBeenLastCalledWith("security");
    expect(screen.getByLabelText("Sector").textContent).toContain("Security");
  });
  it("toggles: one, several, on and off", async () => {
    const user = userEvent.setup(), many = vi.fn();
    render(<><ToggleGroup label="View" options={["Chart", "Table"]} /><ToggleGroup label="Show" multiple options={["Labels", "Grid"]} onValueChange={many} /><Toggle label="Only changes" /></>);
    expect(screen.getByRole("radio", { name: "Chart" })).toHaveProperty("checked", true);
    await user.click(screen.getByRole("radio", { name: "Table" }));
    expect(screen.getByRole("radio", { name: "Chart" })).toHaveProperty("checked", false);
    await user.click(screen.getByRole("checkbox", { name: "Grid" }));
    await user.click(screen.getByRole("checkbox", { name: "Labels" }));
    expect(many).toHaveBeenLastCalledWith(["Grid", "Labels"]);
    await user.click(screen.getByRole("button", { name: "Only changes" }));
    expect(screen.getByRole("button", { name: "Only changes" }).getAttribute("aria-pressed")).toBe("true");
  });
  it("a step slider starts empty and names every stop", async () => {
    const user = userEvent.setup();
    render(<StepSlider label="Mood" labels="ends" options={[{ value: "1", label: "Awful", glyph: "😞" }, { value: "2", label: "So-so", glyph: "😐" }, { value: "3", label: "Great", glyph: "😄" }]} />);
    expect(screen.getAllByRole("radio").some((r) => (r as HTMLInputElement).checked)).toBe(false);
    await user.click(screen.getByRole("radio", { name: "So-so" }));
    expect(screen.getByRole("radio", { name: "So-so" })).toHaveProperty("checked", true);
  });
  it("an input group keeps two values", async () => {
    const user = userEvent.setup();
    render(<InputGroup label="Phone" bind="f.phone" select={{ label: "Country code", bind: "f.code", options: [{ value: "NZ", label: "New Zealand +64", short: "+64" }, { value: "SG", label: "Singapore +65", short: "+65" }] }} />);
    expect(screen.getByText("+64")).toBeTruthy();
    await user.selectOptions(screen.getByLabelText("Country code"), "SG");
    await user.type(screen.getByLabelText("Phone"), "91234567");
    expect([getShared("f.code"), getShared("f.phone"), !!screen.queryByText("+65")]).toEqual(["SG", "91234567", true]);
  });
});

describe("dates", () => {
  it("adds months without spilling over", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2026-03-31", -13)).toBe("2025-02-28");
  });
  it("moves by keyboard, across months, and stays inside the limits", async () => {
    const user = userEvent.setup();
    render(<Calendar label="Day" defaultValue="2026-04-01" min="2026-03-30" bind="f.day" />);
    act(() => document.querySelector<HTMLElement>('[data-day="2026-04-01"]')!.focus());
    await user.keyboard("{ArrowLeft}");
    expect((document.activeElement as HTMLElement).dataset.day).toBe("2026-03-31");
    await user.keyboard("{ArrowUp}");
    expect((document.activeElement as HTMLElement).dataset.day).toBe("2026-03-30");
    await user.keyboard("{PageDown}{Enter}");
    expect(getShared("f.day")).toBe("2026-04-30");
  });
  it("picks a day from the dropdown and closes", async () => {
    const user = userEvent.setup();
    render(<DatePicker label="Published" defaultValue="2026-04-01" bind="f.pub" />);
    await user.click(screen.getByRole("button", { name: /Published: 1 Apr 2026/ }));
    await user.click(await screen.findByRole("button", { name: /15 April 2026/ }));
    expect(getShared("f.pub")).toBe("2026-04-15");
    expect(screen.getByRole("button", { name: /Published: 15 Apr 2026/ })).toBeTruthy();
  });
  it("reports a range only when both ends are picked, in order", async () => {
    const user = userEvent.setup(), onValueChange = vi.fn();
    render(<DateRangePicker label="Period" defaultValue={["2026-04-01", "2026-04-02"]} onValueChange={onValueChange} presets={[{ label: "FY2026/27", from: "2026-04-01", to: "2027-03-31" }]} />);
    await user.click(screen.getByRole("button", { name: /Period/ }));
    await user.click(await screen.findByRole("button", { name: /20 April 2026/ }));
    expect(onValueChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: /10 April 2026/ }));
    expect(onValueChange).toHaveBeenLastCalledWith(["2026-04-10", "2026-04-20"]);
    await user.click(screen.getByRole("button", { name: /Period/ }));
    await user.click(await screen.findByRole("button", { name: "FY2026/27" }));
    expect(onValueChange).toHaveBeenLastCalledWith(["2026-04-01", "2027-03-31"]);
  });
});

it("a range half picked survives the phone being folded: one month, on the day picked, still in focus", async () => {
  const user = userEvent.setup(), onValueChange = vi.fn(), fold = foldable(false);
  render(<DateRangePicker label="Period" defaultValue={["2026-04-01", "2026-04-02"]} onValueChange={onValueChange} />);
  await user.click(screen.getByRole("button", { name: /Period/ }));
  await user.click(await screen.findByRole("button", { name: /20 May 2026/ }));
  expect(document.querySelectorAll(".ub-cal-month")).toHaveLength(2);
  fold(true);
  expect(document.querySelectorAll(".ub-cal-month")).toHaveLength(1);
  expect((document.activeElement as HTMLElement).dataset.day).toBe("2026-05-20");
  expect(screen.getByText("Now pick the other end")).toBeTruthy();
  fold(false);
  await user.click(screen.getByRole("button", { name: /10 May 2026/ }));
  expect(onValueChange).toHaveBeenLastCalledWith(["2026-05-10", "2026-05-20"]);
});

it("two months are each named once", () => {
  render(<DateRangePicker label="Period" defaultValue={["2026-12-01", "2026-12-02"]} />);
  fireEvent.click(screen.getByRole("button", { name: /Period/ }));
  const box = document.querySelector(".ub-cal")!;
  expect(box.querySelectorAll("caption")).toHaveLength(0);
  expect([...box.querySelectorAll("strong")].map((s) => s.textContent)).toEqual(["January 2027"]);
});

describe("find one", () => {
  it("chooses, shows it, and puts it back on Escape", async () => {
    const user = userEvent.setup();
    render(<Combobox label="Sector" options={SECTORS} bind="f.sector" />);
    const box = screen.getByRole("combobox");
    await user.type(box, "trade{Enter}");
    expect(getShared("f.sector")).toBe("economic");
    expect(box).toHaveProperty("value", "Economic development");
    await user.type(box, "xx{Escape}");
    expect(box).toHaveProperty("value", "Economic development");
    await user.click(screen.getByRole("button", { name: "Clear Economic development" }));
    expect(getShared("f.sector")).toBe("");
  });
  it("jumps: waits for typing, clears after, and repeats", async () => {
    const user = userEvent.setup(), onSelect = vi.fn();
    render(<Combobox label="Go to" mode="jump" shortcut="/" options={SECTORS} onSelect={onSelect} />);
    await user.keyboard("/");
    const box = screen.getByRole("combobox");
    expect(document.activeElement).toBe(box);
    expect(screen.queryByRole("listbox")).toBeNull();
    await user.keyboard("sec{Enter}sec{Enter}");
    expect(onSelect).toHaveBeenCalledTimes(2);
    expect(box).toHaveProperty("value", "");
  });
  it("has an x once something is typed, and stays in the box after it", async () => {
    const user = userEvent.setup();
    render(<Combobox label="Go to" mode="jump" options={SECTORS} />);
    const box = screen.getByRole("combobox"), x = () => screen.queryByRole("button", { name: "Clear what you typed" });
    expect(x()).toBeNull();
    await user.type(box, "sec"); await user.click(x()!);
    expect(box).toHaveProperty("value", ""); expect(document.activeElement).toBe(box); expect(x()).toBeNull(); expect(screen.queryByRole("listbox")).toBeNull();
  });
  it("lets go of the keyboard after a pick by finger, and keeps the box after one by mouse", () => {
    const onSelect = vi.fn();
    render(<Combobox label="Go to" mode="jump" options={SECTORS} onSelect={onSelect} />);
    const box = screen.getByRole("combobox");
    for (const pointerType of ["mouse", "touch"]) {
      box.focus(); fireEvent.change(box, { target: { value: "sec" } });
      const row = screen.getByRole("option", { name: "Security" });
      fireEvent.pointerDown(row, { pointerType }); fireEvent.click(row);
      expect(document.activeElement === box).toBe(pointerType === "mouse");
    }
    expect(onSelect).toHaveBeenCalledTimes(2);
  });

  /** A 320 by 568 phone with 260 of keyboard over it. `slide`: how far a scroll moves the box up, and how much of that is the screen sliding down the page. */
  const phone = (top: number, slide: { page: number; screen: number }) => {
    let at = top;
    const see = Object.assign(new EventTarget(), { scale: 1, offsetTop: 0, height: 308, width: 320 });
    vi.stubGlobal("visualViewport", see); vi.stubGlobal("innerHeight", 568);
    vi.stubGlobal("matchMedia", (q: string) => Object.assign(new EventTarget(), { matches: /coarse/.test(q) }));
    const rect = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) { return (this.classList.contains("ub-cb") ? new DOMRect(20, at, 280, 38) : new DOMRect(0, 0, 0, 0)) as DOMRect; });
    const tall = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(350);
    const scroll = vi.fn(() => { at -= slide.page; see.offsetTop += slide.screen; });
    HTMLElement.prototype.scrollIntoView = scroll;
    return { scroll, undo: () => { rect.mockRestore(); tall.mockRestore(); delete (HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView; } };
  };
  it.each([
    // [box's top, what a scroll moves, side, room]
    ["the page can scroll", 130, { page: 130, screen: 0 }, "bottom", 308 - 38],
    ["only the screen can slide down the page", 130, { page: 0, screen: 130 }, "bottom", 130 + 308 - 168],
    ["nothing can move", 130, { page: 0, screen: 0 }, "bottom", 308 - 168],
  ] as const)("with a keyboard open and little room, the box goes to the top and the list opens under it: %s", (_, top, slide, side, room) => {
    const p = phone(top, slide);
    render(<Combobox label="Go to" mode="jump" options={SECTORS} />);
    const box = screen.getByRole("combobox");
    box.focus(); fireEvent.change(box, { target: { value: "e" } });
    const drop = document.querySelector<HTMLElement>(".ub-drop")!;
    expect(p.scroll).toHaveBeenCalledTimes(1);
    expect(drop.dataset.side).toBe(side); expect(drop.style.getPropertyValue("--available-height")).toBe(`${room}px`);
    p.undo();
  });
  it("above the box, the list ends where the visible part of the page does", () => {
    const p = phone(265, { page: 0, screen: 0 });
    window.visualViewport!.dispatchEvent(new Event("scroll"));
    Object.assign(window.visualViewport!, { offsetTop: 10 });
    render(<Combobox label="Go to" mode="jump" options={SECTORS} />);
    const box = screen.getByRole("combobox");
    box.focus(); fireEvent.change(box, { target: { value: "e" } });
    const drop = document.querySelector<HTMLElement>(".ub-drop")!;
    expect(p.scroll).not.toHaveBeenCalled(); // 255 above is enough
    expect(drop.dataset.side).toBe("top"); expect(drop.style.getPropertyValue("--available-height")).toBe("255px"); expect(drop.style.getPropertyValue("--drop-y")).toBe(`${568 - 265}px`);
    p.undo();
  });
});

describe("the command palette", () => {
  it("opens with Ctrl+K, finds, and sets a shared value", async () => {
    const user = userEvent.setup();
    render(<CommandPalette commands={[{ value: "home", label: "Home", group: "Pages" }, { value: "only-health", label: "Show only Health", group: "Actions", set: { bind: "f.min", value: ["Health"] } }]} />);
    await user.keyboard("{Control>}k{/Control}");
    const box = await screen.findByRole("combobox");
    await waitFor(() => expect(document.activeElement).toBe(box));
    expect(screen.getByRole("button", { name: "Close", hidden: true })).toBeTruthy();
    await user.type(box, "heal{Enter}");
    expect(getShared("f.min")).toEqual(["Health"]);
    expect(screen.queryByRole("listbox")).toBeNull();
  });
  it("opens from another island", async () => {
    render(<CommandPalette trigger={false} openBind="f.palette" commands={[{ value: "home", label: "Home" }]} />);
    act(() => setShared("f.palette", true));
    expect(await screen.findByRole("option", { name: "Home" })).toBeTruthy();
  });
});

describe("pagination", () => {
  it("always has the same number of slots", () => {
    for (let p = 1; p <= 20; p++) { const items = pageItems(p, 20); expect(items).toHaveLength(7); expect(items).toContain(p); }
  });
  it("links when given an address", () => {
    render(<Pagination count={9} value={9} href="/p/{value}/" />);
    expect(screen.getByRole("link", { name: "Page 7" }).getAttribute("href")).toBe("/p/7/");
    expect(screen.getByRole("button", { name: "Next page" }).getAttribute("aria-disabled")).toBe("true");
  });
});

it("everything renders on the server, and the browser agrees with it", async () => {
  const all = <>
    <Input label="a" /><Textarea label="b" /><SearchInput label="c" /><InputGroup label="d" prefix="$" /><NumberField label="e" /><NativeSelect label="f" options={["x"]} /><Select label="g" options={["x"]} defaultValue="x" /><Checkbox label="h" />
    <CheckboxGroup label="i" options={["x"]} /><RadioGroup label="j" options={["x"]} /><Switch label="k" /><ToggleGroup label="l" options={["x"]} /><Slider label="m" range /><StepSlider label="n" options={["x", "y"]} /><Calendar label="o" />
    <DatePicker label="p" /><DateRangePicker label="q" /><Combobox label="r" options={["x"]} /><MultiSelect label="s" options={["x"]} defaultValue={["x"]} /><CommandPalette commands={[]} /><DataTable caption="t" columns={[{ key: "a", label: "A" }]} rows={[{ a: "in the page" }]} /><Pagination count={3} />
  </>;
  const host = document.createElement("div");
  host.innerHTML = renderToString(all);
  expect(host.textContent).toContain("in the page");
  const complaints: unknown[] = [], heard = vi.spyOn(console, "error").mockImplementation((...a) => { complaints.push(a); });
  document.body.append(host);
  await act(async () => { hydrateRoot(host, all, { onRecoverableError: (e) => complaints.push(e) }); });
  heard.mockRestore();
  expect(complaints).toEqual([]);
});

describe("typing before the script has come", () => {
  let n = 0;
  /** The server's page, typed into, and only then woken up. As in Astro, each island has its own prefix for ids. */
  const wake = async (el: React.ReactElement, type: (host: HTMLElement) => void) => {
    const host = document.createElement("div"), identifierPrefix = `wake${++n}`;
    host.innerHTML = renderToString(el, { identifierPrefix });
    document.body.append(host);
    type(host);
    const complaints: unknown[] = [];
    await act(async () => { hydrateRoot(host, el, { identifierPrefix, onRecoverableError: (e) => complaints.push(e) }); });
    expect(complaints).toEqual([]);
    return host;
  };
  const box = (host: HTMLElement, name: string) => { const id = [...host.querySelectorAll("label")].find((l) => l.textContent === name)!.htmlFor; return document.getElementById(id) as HTMLInputElement; };

  it("keeps it, and the value follows", async () => {
    const host = await wake(<><Input label="Name" bind="typed.name" defaultValue="Old" /><Textarea label="Note" bind="typed.note" defaultValue="First words" /><SearchInput label="Find" bind="typed.find" /><InputGroup label="Pay" prefix="$" bind="typed.pay" /><Input label="Untouched" bind="typed.not" defaultValue="Same" /></>,
      (h) => { box(h, "Name").value = "New"; box(h, "Note").value = "First words, then more"; box(h, "Find").value = "health"; box(h, "Pay").value = "68"; });
    expect(["name", "note", "find", "pay", "not"].map((k) => getShared(`typed.${k}`))).toEqual(["New", "First words, then more", "health", "68", "Same"]);
    expect(["Name", "Note", "Find", "Pay", "Untouched"].map((n) => box(host, n).value)).toEqual(["New", "First words, then more", "health", "68", "Same"]);
    host.remove();
  });
  it("filters the table by it, from two boxes at once", async () => {
    const rows = ["Health Services", "Health Promotion", "Schools", "Courts"].map((name, i) => ({ id: String(i), name, note: `n${i}` }));
    const host = await wake(<DataTable caption="t" columns={[{ key: "name", label: "Name" }, { key: "note", label: "Note" }]} rows={rows} />, (h) => { const [a, b] = h.querySelectorAll<HTMLInputElement>('input[type="search"]'); a!.value = "health"; b!.value = "n1"; });
    expect([...host.querySelectorAll<HTMLInputElement>('input[type="search"]')].map((i) => i.value)).toEqual(["health", "n1"]);
    expect([...host.querySelectorAll("tbody tr[data-row]")].map((r) => r.firstElementChild!.textContent)).toEqual(["Health Promotion"]);
    host.remove();
  });
  it("opens the list on it in a picker, and drops it when the reader has moved on", async () => {
    const options = Array.from({ length: 20 }, (_, i) => `Option ${i}`), el = <><Combobox label="One" options={options} defaultValue="Option 3" /><MultiSelect label="Many" options={options} /></>;
    const host = await wake(el, (h) => { const i = box(h, "One"); i.focus(); i.value = "Option 1"; });
    expect(box(host, "One").value).toBe("Option 1");
    expect(host.querySelectorAll('[role="option"]')).toHaveLength(11);
    host.remove();
    const later = await wake(el, (h) => { box(h, "One").value = "zzz"; box(h, "Many").value = "zzz"; });
    expect([box(later, "One").value, box(later, "Many").value]).toEqual(["Option 3", ""]);
    later.remove();
  });
});
