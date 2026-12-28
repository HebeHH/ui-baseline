/**
 * Which slots have something in them, with what is in them.
 *
 * `Astro.slots.has("x")` says yes when a layout passes on an empty slot (`<slot name="x" slot="x" />`), so a
 * component used through another one can't tell "nothing here" from "something here" and leaves holes. This
 * renders each slot once and looks. Use the HTML it returns (`<Fragment set:html={s.x} />`); don't also write
 * `<slot name="x" />`, because rendering a slot twice drops the script an island needs to start.
 */
interface AstroSlots { has(name: string): boolean; render(name: string): Promise<string> }
export async function filled<const N extends string>(slots: AstroSlots, ...names: N[]): Promise<Partial<Record<N, string>>> {
  const out: Partial<Record<N, string>> = {};
  for (const name of names) {
    if (!slots.has(name)) continue;
    const html = await slots.render(name);
    if (html?.replace(/<!--[\s\S]*?-->/g, "").trim()) out[name] = html;
  }
  return out;
}
