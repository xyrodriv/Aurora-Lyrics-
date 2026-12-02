type Listener<T> = (value: T, previous: T) => void;

export interface Atom<T> {
	get(): T;
	set(value: T): void;
	listen(listener: Listener<T>): () => void;
	subscribe(listener: (value: T) => void): () => void;
}

export function atom<T>(initial: T): Atom<T> {
	let value = initial;
	const listeners = new Set<Listener<T>>();
	// Deliberately naive: set() notifies even when the value is unchanged. The
	// upstream renderer relies on that notification for a few "poke" writes, so
	// this mirrors the real store rather than de-duplicating.
	return {
		get: () => value,
		set(next) {
			const previous = value;
			value = next;
			for (const listener of [...listeners]) listener(value, previous);
		},
		listen(listener) {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		subscribe(listener) {
			const wrapped: Listener<T> = (next) => listener(next);
			listeners.add(wrapped);
			return () => listeners.delete(wrapped);
		},
	};
}

// Signature-compatible with the upstream persistence API, but nothing is
// written: the key is ignored and the renderer never restores state across
// reloads. Intentional — the Aurora host owns persistence.
export function persistAtom<T>(_key: string, initial: T): Atom<T> {
	return atom(initial);
}

export type RendererVisualStyle = "spring" | "bloom";
export const RENDERER_VISUAL_STYLES: readonly RendererVisualStyle[] = [
	"spring",
	"bloom",
];
export const RENDERER_VISUAL_STYLE_LABELS: Record<RendererVisualStyle, string> =
	{ spring: "Spring", bloom: "Bloom" };
export const SETTINGS_KEY = "SL:settings";
export const PersistedSettings = new Map<string, unknown>();

export const $backgroundStyle = atom("none");
export const $backgroundBlur = atom(0);
export const $lyricsSize = atom(100);
export const $rendererVisualStyle = atom<RendererVisualStyle>("spring");
export const isBloomRenderer = () => $rendererVisualStyle.get() === "bloom";
export const $minimalLyricsMode = atom(false);
export type SyllableMerge = "off" | "full" | "steady" | "held";
export const $syllableMerge = atom<SyllableMerge>("off");
export const $syllablePace = atom(false);
export type RomanizationDisplay = "replace" | "underLine";
export const $romanizationDisplay = atom<RomanizationDisplay>("underLine");
export const $lineHoverBackground = atom(true);
export const $duetLinePadding = atom(true);
export const $creditsFollowLastLine = atom(false);
export const $pinnedCredits = atom("off");
export const $skipSpicyFont = atom(false);
export const $showNpvDynamicBg = atom(false);
export const $disableNpvLyrics = atom(true);
export const $hideNpvLyricsWhenUnavailable = atom(true);
export const $showNoLyricsNotice = atom(false);
export const $showQueueWhenNoLyrics = atom(false);
export const $removeSpotifyLyricsButton = atom(false);
export const $lockedMediaBox = atom(false);
export const $popupLyricsAllowed = atom(false);
export const $viewControlsPosition = atom("Top");
export const $ttmlMakerMode = atom(false);
export const $ttmlUploadMode = atom("persistent");
export const $developerMode = atom(false);
export const $timelineOutsideMediaContent = atom(false);
export const $motionArtwork = atom(false);
export const $motionArtworkPriority = atom("motion");
export const $motionArtworkOnStage = atom(false);
export const $showVolumeSlider = atom(false);
export const $staticAutoScroll = atom("off");
export const $releaseYearPosition = atom("off");
export const $playbackOffset = atom(0);
export const $seekFadeCompensation = atom(false);
export const $scrollLeadEnabled = atom(false);
export const $scrollLeadMs = atom(250);
export const $smoothScrolling = atom(false);
export const $showScrollToActive = atom(false);
export const $animationFpsCapEnabled = atom(false);
export const $animationFpsCap = atom(60);
export const $spicyLyricsVersion = atom("6.5.10");
export const $currentLyricsType = atom("None");
export const $lyricsContainerExists = atom(false);
export const $currentlyFetching = atom(false);
export const $currentLyricsData = atom("");
export const $forceCompactMode = atom(false);
export const $lyricsGap = atom(0);

export function migrateRendererStyle(): boolean {
	return false;
}
