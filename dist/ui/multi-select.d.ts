import "ui-baseline/css/form.css";
import "ui-baseline/css/card.css";
import "ui-baseline/css/combobox.css";
import "ui-baseline/css/multiselect.css";
import "ui-baseline/css/scroll.css";
import { type Option } from "../lib/match.js";
import type { ValueProps } from "../state/index.js";
import { type ControlProps } from "./field.js";
export interface MultiSelectOption extends Option {
    /** A chart series number, to show that series' colour. */
    swatch?: number;
}
export interface MultiSelectProps extends ControlProps, ValueProps<string[]> {
    label: string;
    options: Array<MultiSelectOption | string>;
    /** What the options are, in the plural: "ministries". Used in "All ministries" and "Search ministries…". */
    noun?: string;
    /** "chips" names the picks; "count" says "3 ministries" and suits a crowded toolbar. */
    summary?: "chips" | "count";
    /** Typing filters the list only when there are more options than this. */
    searchThreshold?: number;
}
/**
 * A filter that takes several values.
 *
 * Nothing picked means everything, and the value is []. There is one order,
 * the order things were picked, for the chips, the Selected rows and
 * Backspace, so they can never disagree. The highlight rests on the best
 * match that isn't picked yet, so typing "nz" then Enter adds New Zealand.
 */
export declare function MultiSelect(props: MultiSelectProps): string | number | bigint | boolean | import("react").JSX.Element | Iterable<import("react").ReactNode> | Promise<string | number | bigint | boolean | import("react").ReactPortal | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | Iterable<import("react").ReactNode> | null | undefined> | null | undefined;
