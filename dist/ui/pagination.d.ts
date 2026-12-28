import "ui-baseline/css/table.css";
import { type ValueProps } from "../state/index.js";
/** Which numbers to show: always the same count, so Next doesn't move as you click through. null is a gap. */
export declare function pageItems(page: number, count: number): Array<number | null>;
export interface PaginationProps extends ValueProps<number> {
    /** How many pages there are. */
    count: number;
    /** Real links instead of buttons: "/budget/page/{value}/". */
    href?: string;
    /** What is being paged, for screen readers. */
    label?: string;
    className?: string;
}
/** Page numbers with Previous and Next. For pages built ahead of time, use astro/Pagination.astro. */
export declare function Pagination(props: PaginationProps): import("react").JSX.Element | null;
