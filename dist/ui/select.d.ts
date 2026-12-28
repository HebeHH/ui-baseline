import "ui-baseline/css/form.css";
import "ui-baseline/css/card.css";
import "ui-baseline/css/combobox.css";
import "ui-baseline/css/scroll.css";
import type { Option } from "../lib/match.js";
import { type IconName } from "./icon.js";
import type { SelectShared } from "./native-select.js";
export { NativeSelect, type NativeSelectProps } from "./native-select.js";
export interface SelectOption extends Option {
    /** A second, quieter line: what choosing it means. */
    description?: string;
    icon?: IconName;
    /** A chart series number, to show that series' colour. */
    swatch?: number;
}
export interface SelectProps extends SelectShared {
    options: Array<SelectOption | string>;
}
/** A select whose options carry more than a word: a second line, an icon, a colour, a figure. Otherwise use NativeSelect, from ui/native-select. */
export declare function Select(props: SelectProps): string | number | bigint | boolean | import("react").JSX.Element | Iterable<import("react").ReactNode> | Promise<string | number | bigint | boolean | import("react").ReactPortal | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | Iterable<import("react").ReactNode> | null | undefined> | null | undefined;
