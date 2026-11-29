/**
 * The applyer only calls initLyricsVirtualizer when ScrollSimplebar exists.
 * This stand-in gives it the real lyrics scroller; this renderer's virtualizer shim
 * then appends every line in normal flow.
 */
export const ScrollSimplebar = {
	getScrollElement: () =>
		document.querySelector<HTMLElement>("#SpicyLyricsPage .LyricsContent"),
	recalculate() {},
	getContentElement: () =>
		document.querySelector<HTMLElement>("#SpicyLyricsPage .LyricsContent"),
};

export function MountScrollSimplebar() {}
export function RecalculateScrollSimplebar() {}
export function ClearScrollSimplebar() {}
export function QueueForceScroll() {}
