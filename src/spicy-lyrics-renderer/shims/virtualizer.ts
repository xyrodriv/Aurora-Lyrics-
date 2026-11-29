/**
 * This renderer does not virtualize: all lines are appended once, in normal flow,
 * so the renderer can be measured without TanStack Virtual in the picture.
 * This is also the one place where the renderer intentionally differs from Spicy's
 * scrolling behavior.
 */
export function initLyricsVirtualizer(
	_scrollElement: HTMLElement | undefined,
	container: HTMLElement,
	lines: HTMLElement[],
) {
	container.style.height = "auto";
	for (const line of lines) container.appendChild(line);
}

export function destroyLyricsVirtualizer() {}
export function triggerRemeasureLV() {}
export function lyricsSizeChanged() {}
export function romanizedRowsToggled(callback?: () => void) {
	callback?.();
}
export function isBgPopActive() {
	return false;
}
export function isLyricsListMoving() {
	return false;
}
export function setOnNewElementMounted(_callback?: unknown) {}
export function syncDetachedBackgroundLines() {}
export function UpdateRomanizedRow() {}
