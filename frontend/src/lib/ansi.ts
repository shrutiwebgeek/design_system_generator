// ANSI colors for the terminal panels: the code block colors these like a terminal.
const color = (code: number) => (text: string) => `\x1b[${code}m${text}\x1b[0m`;

export const yellow = color(33);
export const green = color(32);
/** Bright red: plain red is under 4.5:1 on the editor background. */
export const red = color(91);
// Bright black: about 3:1 on the editor, so only for decoration, never for text that matters.
export const gray = color(90);

// eslint-disable-next-line no-control-regex -- matching ANSI escape sequences is the point
const ANSI = /\x1b\[[0-9;]*m/g;

export const stripAnsi = (line: string): string => line.replace(ANSI, "");
