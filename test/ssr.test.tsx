// @vitest-environment node
/**
 * Astro draws every island on the server first, where there is no window and no document. So each component is drawn
 * here in plain Node: anything that reaches for either while it renders throws a ReferenceError and fails its line.
 */
import { readdirSync } from "node:fs";
import type { ReactElement } from "react";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AreaChart } from "../src/charts/area-chart.js";
import { BarChart } from "../src/charts/bar-chart.js";
import { Datatip } from "../src/charts/datatip.js";
import { DotPlot } from "../src/charts/dot-plot.js";
import { ChartFrame } from "../src/charts/frame.js";
import { Legend } from "../src/charts/legend.js";
import { LineChart } from "../src/charts/line-chart.js";
import { SankeyExplorer } from "../src/charts/sankey-explorer.js";
import { Sankey } from "../src/charts/sankey.js";
import { ScatterChart } from "../src/charts/scatter-chart.js";
import { SmallMultiples } from "../src/charts/small-multiples.js";
import { Sparkline } from "../src/charts/sparkline.js";
import { Treemap } from "../src/charts/treemap.js";
import { Accordion } from "../src/ui/accordion.js";
import { Alert, Callout } from "../src/ui/alert.js";
import { Avatar, AvatarGroup } from "../src/ui/avatar.js";
import { BarList, Meter } from "../src/ui/bars.js";
import { Answer, Bench, BenchBar, BenchGroup, Playback } from "../src/ui/bench.js";
import { Button, ButtonGroup, IconButton } from "../src/ui/button.js";
import { Card, Delta, Stat, StatRow } from "../src/ui/card.js";
import { Carousel } from "../src/ui/carousel.js";
import { Checkbox, CheckboxGroup } from "../src/ui/checkbox.js";
import { CodeBlock } from "../src/ui/code.js";
import { Combobox } from "../src/ui/combobox.js";
import { CommandPalette } from "../src/ui/command.js";
import { ContextMenu } from "../src/ui/context-menu.js";
import { DataTable } from "../src/ui/data-table.js";
import { Calendar, DateInput, DatePicker, DateRangePicker, TimeInput } from "../src/ui/date-picker.js";
import { AlertDialog, Dialog } from "../src/ui/dialog.js";
import { Cut, Drawing, Person } from "../src/ui/drawing.js";
import { DropdownMenu } from "../src/ui/dropdown-menu.js";
import { Empty, Progress, Skeleton, Spinner } from "../src/ui/feedback.js";
import { Field, FieldGroup, Fieldset, Label } from "../src/ui/field.js";
import { AspectRatio, Figure, PullFigure } from "../src/ui/figure.js";
import { HoverCard } from "../src/ui/hover-card.js";
import { Icon } from "../src/ui/icon.js";
import { Input, InputGroup, SearchInput, Textarea } from "../src/ui/input.js";
import { Item, ItemGroup } from "../src/ui/item.js";
import { MultiSelect } from "../src/ui/multi-select.js";
import { NativeSelect } from "../src/ui/native-select.js";
import { NavigationMenu } from "../src/ui/navigation-menu.js";
import { NumberField } from "../src/ui/number-field.js";
import { Pagination } from "../src/ui/pagination.js";
import { Popover } from "../src/ui/popover.js";
import { RadioGroup } from "../src/ui/radio-group.js";
import { Resizable } from "../src/ui/resizable.js";
import { Select } from "../src/ui/select.js";
import { DockedSheet, Sheet } from "../src/ui/sheet.js";
import { Sidebar } from "../src/ui/sidebar.js";
import { Slider, StepSlider } from "../src/ui/slider.js";
import { Switch } from "../src/ui/switch.js";
import { Tabs } from "../src/ui/tabs.js";
import { Chip, ChipRow, Swatch, Tag } from "../src/ui/tag.js";
import { Dek, Facts, Heading, InlineList, Kbd, Kicker, Lede, List, Meta, Prose, SectionBreak, SectionLabel, Separator, TitleBlock, TopicList } from "../src/ui/text.js";
import { Toaster } from "../src/ui/toast.js";
import { Toggle, ToggleGroup } from "../src/ui/toggle.js";
import { Tooltip } from "../src/ui/tooltip.js";

const rows = [2024, 2025, 2026].flatMap((year, i) => ["Health", "Defence"].map((name, k) => ({ id: `${name}${year}`, year, name, amount: 10 + i * 2 + k, last: 9 + i })));
const now = rows.filter((r) => r.year === 2026);
const blocks = [{ id: "all", parent: null, label: "All", value: null }, { id: "a", parent: "all", label: "Social", value: null }, { id: "b", parent: "all", label: "Security", value: 5 }, { id: "a1", parent: "a", label: "Health", value: 4 }, { id: "a2", parent: "a", label: "Schools", value: 3 }];
const nodes = [{ id: "hub", label: "Budget", value: 10 }, { id: "tax", parent: "hub", side: "in" as const, label: "Tax", value: 10 }, { id: "health", parent: "hub", side: "out" as const, label: "Health", value: 6 }, { id: "ward", parent: "health", label: "Wards", value: 6 }, { id: "army", parent: "hub", side: "out" as const, label: "Defence", value: 4 }];
const options = ["Health", "Defence", "Education"], links = [{ label: "Budget", href: "/budget/" }];

/** One entry per module, named after its file. */
const ui: Record<string, ReactElement> = {
  bench: <Bench answer={<Answer figure="14 min" detail="Rough.">to wait</Answer>} figure={<i />} bar={<><Playback playing={false} onPlayingChange={() => {}} at={3} onAtChange={() => {}} max={9} track="Minute" steps speeds={["1×", "4×"]} onRestart={() => {}} /><BenchBar>x</BenchBar></>} rail={<BenchGroup label="Your tea" note="One">x</BenchGroup>} />,
  drawing: <Drawing ratio={0.4} label="A person">{(w, h) => <><rect data-ink="object" width={9} height={9} /><Cut x={0} y={0} width={30} height={20} /><Cut x={0} y={0} width={30} height={20} run="across" on="solid" /><Person x={9} y={40} yours /><Person x={9} y={40} pose="asleep" flip behind /><text x={w} y={h}>One</text></>}</Drawing>,
  accordion: <Accordion items={[{ value: "a", title: "Health", content: "Text" }]} />,
  alert: <><Alert title="Late">Text</Alert><Callout title="Note">Text</Callout></>,
  avatar: <><Avatar name="Health" /><AvatarGroup people={[{ name: "A B" }, { name: "C D" }]} max={1} /></>,
  bars: <><Meter label="Health" value={3} max={9} /><BarList items={[{ label: "Health", value: 3 }]} defaultValue={null} /></>,
  button: <ButtonGroup label="Zoom"><Button icon="download">CSV</Button><IconButton icon="plus" label="Zoom in" /></ButtonGroup>,
  card: <Card title="Health"><StatRow items={[{ label: "Total", value: 3, change: 0.1 }]} /><Stat label="One" value="S$3bn" /><Delta value={-0.2} /></Card>,
  carousel: <Carousel label="Stories"><p>One</p><p>Two</p></Carousel>,
  checkbox: <><Checkbox label="One" /><CheckboxGroup label="Some" options={options} all="All" /></>,
  code: <CodeBlock code="select 1" lang="SQL" />,
  combobox: <Combobox label="Find" options={options} defaultValue="Health" />,
  command: <CommandPalette commands={[{ value: "home", label: "Home" }]} />,
  "context-menu": <ContextMenu items={[{ label: "Copy" }]}><p>Row</p></ContextMenu>,
  "data-table": <DataTable caption="Spending" rows={rows} columns={[{ key: "name", label: "Ministry" }, { key: "amount", label: "Amount", bar: true, total: true }]} pageSize={2} />,
  "date-picker": <><Calendar label="Day" defaultValue="2026-02-12" /><DatePicker label="Day" /><DateRangePicker label="Period" /><DateInput label="Day" /><TimeInput label="Time" /></>,
  dialog: <><Dialog trigger="Open" title="Title">Text</Dialog><AlertDialog trigger="Delete" title="Delete it?" confirmLabel="Delete" /></>,
  "dropdown-menu": <DropdownMenu trigger="Options" items={[{ label: "Copy" }, { type: "separator" }, { type: "checkbox", label: "Show", bind: "ssr.show" }]} />,
  feedback: <><Skeleton lines={2} label="Loading" /><Spinner /><Progress label="Tables" value={3} max={9} /><Empty title="Nothing yet" /></>,
  field: <FieldGroup><Field label="Name" hint="Whole"><Input /></Field><Fieldset label="Set"><Label htmlFor="x">X</Label></Fieldset></FieldGroup>,
  figure: <><Figure src="/a.png" alt="A" caption="Caption" /><PullFigure value="S$3bn">of it</PullFigure><AspectRatio>Box</AspectRatio></>,
  "hover-card": <HoverCard href="/health/" label="Health">Text</HoverCard>,
  icon: <Icon name="search" />,
  input: <><Input label="a" defaultValue="x" /><Textarea label="b" /><SearchInput label="c" defaultValue="x" /><InputGroup label="d" prefix="S$" select={{ label: "Unit", options }} /></>,
  item: <ItemGroup items={[{ title: "Health" }]}><Item as="li" title="Defence" meta="S$3bn" /></ItemGroup>,
  "multi-select": <MultiSelect label="Ministries" options={options} defaultValue={["Health"]} />,
  "native-select": <NativeSelect label="Year" options={options} />,
  "navigation-menu": <NavigationMenu items={[{ label: "Data", links }, { label: "About", href: "/about/" }]} currentHref="/budget/" />,
  "number-field": <NumberField label="Least" defaultValue={3} prefix="S$" />,
  pagination: <Pagination count={9} defaultValue={4} />,
  popover: <Popover trigger="What is it?" title="NIRC">Text</Popover>,
  "radio-group": <RadioGroup label="One of" options={options} />,
  resizable: <Resizable label="Width" start="A" end="B" />,
  select: <Select label="Sector" options={options} defaultValue="Health" />,
  sheet: <><Sheet trigger="Filters" title="Filters">Text</Sheet><Sheet trigger="Swipe" title="Swipe" swipe>Text</Sheet><DockedSheet title="Health" defaultValue>Text</DockedSheet></>,
  sidebar: <Sidebar title="Budget" groups={[{ links: [{ label: "Home", href: "/", icon: "home" }] }]} currentHref="/" />,
  slider: <><Slider label="Rows" inline scale /><Slider label="Years" range min={2016} max={2026} format={{ kind: "year" }} /><StepSlider label="Better?" options={options} /></>,
  switch: <Switch label="Labels" defaultValue />,
  tabs: <Tabs label="By" tabs={[{ value: "a", label: "Sector", content: "Text" }, { value: "b", label: "Ministry", content: "Text" }]} />,
  tag: <ChipRow label="Topics"><Tag tone="up">New</Tag><Chip>Health</Chip><Swatch series={1} /></ChipRow>,
  text: <><TitleBlock title="Title" kicker="Kicker" dek="Dek" meta={["May"]} /><Heading>H</Heading><Kicker>K</Kicker><Dek>D</Dek><Lede>L</Lede><Meta items={["a"]} /><SectionLabel>S</SectionLabel><Prose><p>P</p></Prose><List items={["a"]} /><TopicList items={[{ title: "T" }]} /><InlineList items={["a", "b"]} /><Facts items={[{ label: "Year", value: "2026" }]} /><Separator /><SectionBreak /><Kbd>K</Kbd></>,
  toast: <Toaster />,
  toggle: <><Toggle label="Only changes" /><ToggleGroup label="View" options={options} /><ToggleGroup label="Some" multiple options={options} /></>,
  tooltip: <Tooltip trigger="Basis" text="Estimates" />,
};
const charts: Record<string, ReactElement> = {
  "area-chart": <AreaChart data={rows} x="year" y="amount" series="name" />,
  "bar-chart": <><BarChart data={now} label="name" value="amount" title="Ministries" expand /><BarChart data={now} label="name" value="amount" orientation="vertical" /></>,
  datatip: <Datatip content={{ title: "Health", figure: "S$3bn" }} x={1} y={1} />,
  "dot-plot": <DotPlot data={now} label="name" from="last" to="amount" />,
  frame: <ChartFrame title="Health" subtitle="S$bn" source="MOF" expand table={{ columns: [{ key: "a", label: "A" }], rows: [{ a: 1 }] }}><i /></ChartFrame>,
  legend: <Legend items={[{ id: "Health", color: "currentColor" }]} action="hide" />,
  "line-chart": <LineChart data={rows} x="year" y="amount" series="name" title="By year" />,
  sankey: <><Sankey label="Budget" nodes={nodes} /><Sankey label="Budget" nodes={nodes} mode="zoom" defaultOpen={["health"]} /></>,
  "sankey-explorer": <SankeyExplorer label="Budget" nodes={nodes} bind="ssr.flow" persist="url" />,
  "scatter-chart": <ScatterChart data={now} x="last" y="amount" label="name" trend />,
  "small-multiples": <SmallMultiples title="By ministry" data={rows} facet="name" x="year" y="amount" />,
  sparkline: <Sparkline values={[1, 3, 2]} label="Three years" />,
  treemap: <><Treemap data={blocks} levels={2} title="Blocks" /><Treemap data={blocks} fill bind="ssr.map" /></>,
};
/** Parts that only work inside a chart, which draws them above. */
const INSIDE = ["axis", "plot"];

afterEach(() => vi.restoreAllMocks());
describe("on a server", () => {
  it("has no window and no document to lean on", () => {
    expect([typeof window, typeof document, typeof localStorage === "undefined" || !("ub:x" in localStorage)]).toEqual(["undefined", "undefined", true]);
  });
  it("covers every module", () => {
    const files = (dir: string) => readdirSync(new URL(`../src/${dir}/`, import.meta.url)).filter((f) => f.endsWith(".tsx")).map((f) => f.slice(0, -4));
    expect(Object.keys(ui).sort()).toEqual(files("ui").sort());
    expect([...Object.keys(charts), ...INSIDE].sort()).toEqual(files("charts").sort());
  });
  it.each(Object.entries({ ...ui, ...charts }))("draws %s, and React has nothing to say about it", (name, el) => {
    const said = vi.spyOn(console, "error").mockImplementation(() => {});
    const html = renderToString(el);
    expect(html).not.toMatch(/NaN|Infinity|\[object Object\]|undefined/);
    // a toaster has nothing on the page until there is a toast
    if (name !== "toast") expect(html.length).toBeGreaterThan(20);
    expect(renderToStaticMarkup(el)).toBeTypeOf("string");
    expect(said.mock.calls).toEqual([]);
  });
});
