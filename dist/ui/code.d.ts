import "ui-baseline/css/code.css";
import "ui-baseline/css/button.css";
export interface CodeBlockProps {
    code: string;
    /** A file name, or what it does. */
    title?: string;
    /** Written at the right of the bar: "SQL", "CSV". */
    lang?: string;
    /** Wrap long lines instead of scrolling. */
    wrap?: boolean;
    className?: string;
}
/** Code with a title and a copy button. */
export declare function CodeBlock({ code, title, lang, wrap, className }: CodeBlockProps): import("react").JSX.Element;
