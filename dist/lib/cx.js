/** Joins class names and drops the empty ones. */
export const cx = (...parts) => parts.filter(Boolean).join(" ");
