import "ui-baseline/css/combobox.css";
import "ui-baseline/css/command.css";
import "ui-baseline/css/scroll.css";
import { type Option } from "../lib/match.js";
import { type ValueProps } from "../state/index.js";
import { type IconName } from "./icon.js";
export interface Command extends Option {
    icon?: IconName;
    /** A second, quieter line. */
    description?: string;
    /** Goes to this page. */
    href?: string;
    /** Sets a shared value, so another island acts on it: { bind: "budget.sectors", value: ["social"] }. */
    set?: {
        bind: string;
        value: unknown;
    };
}
export interface CommandPaletteProps extends Pick<ValueProps<string>, "bind" | "onValueChange"> {
    commands: Command[];
    /** Names the button, the box and the dialog. */
    label?: string;
    /** With Ctrl or Cmd, opens it from anywhere. "" for none. */
    shortcut?: string;
    /** Draws the button that opens it. Without one, use the shortcut or `openBind`. */
    trigger?: boolean;
    /** The name of a shared true or false that opens it from another island. */
    openBind?: string;
    /** Rows drawn at most. */
    limit?: number;
    onSelect?: (command: Command) => void;
    className?: string;
}
/**
 * Every page and action behind one box, opened with Ctrl or Cmd + K. `bind`
 * holds the value of the last command picked; it is emptied each time the
 * palette opens, so picking the same one twice is still heard.
 */
export declare function CommandPalette(props: CommandPaletteProps): import("react").JSX.Element;
