import "./styles.css";
import "./credits-providers.css";

import { ApplyLineLyrics } from "@spicy/utils/Lyrics/Applyer/Synced/Line.ts";
import { ApplySyllableLyrics } from "@spicy/utils/Lyrics/Applyer/Synced/Syllable.ts";
import { LyricsObject } from "@spicy/utils/Lyrics/lyrics.ts";
import { Spring } from "@spicy/modules/Spring.ts";
import {
	SAMPLE_DURATION_MS,
	SAMPLE_WORD_COUNT,
	sampleLyrics,
} from "./sample.ts";
import { setPageContainer } from "./shims/page-view.ts";
import { setPlaybackPosition } from "./shims/spotify-player.ts";
import {
	$currentLyricsType,
	$lyricsContainerExists,
	$minimalLyricsMode,
	$rendererVisualStyle,
	$syllableMerge,
	$syllablePace,
} from "./shims/stores.ts";

const embed = new URLSearchParams(location.search).get("embed") === "1";
document.documentElement.classList.toggle("poc-embed", embed);
document.body.classList.toggle("poc-embed", embed);

const page = document.getElementById("SpicyLyricsPage");
if (!page) throw new Error("PoC page is missing #SpicyLyricsPage");

const fpsEl = document.getElementById("fps");
const positionEl = document.getElementById("position");
const activeEl = document.getElementById("active-line");
const statsEl = document.getElementById("stats");
const playButton = document.getElementById("play") as HTMLButtonElement | null;
const seek = document.getElementById("seek") as HTMLInputElement | null;
const follow = document.getElementById("follow") as HTMLInputElement | null;
const jumpButton = document.getElementById("jump") as HTMLButtonElement | null;
const scroller = page.querySelector<HTMLElement>(".LyricsContent");

setPageContainer(page);
page.style.setProperty("--SL-LyricsScale", "1");

$rendererVisualStyle.set("spring");
$minimalLyricsMode.set(false);
$syllableMerge.set("off");
$syllablePace.set(false);
$currentLyricsType.set("Syllable");
$lyricsContainerExists.set(true);

let position = 0;
let lyricsType: "Syllable" | "Line" = "Syllable";
let playing = !embed;
let smoothScrolling = true;
let scrollLeadEnabled = false;
let scrollLeadMs = 0;
let lyricsSize = 1;
let fadeClassOn = false;
let portraitFullscreen = false;
let lastFrame = performance.now();
let lastActiveIndex = -2;
let lastScrollTargetIndex = -2;
let instantFollow = false;
let lyricsLoaded = false;
let frames = 0;
let fpsWindowStart = performance.now();
let nextDepthBlurAt = -1;
let manualScrollActive = false;

const ACTIVE_LINE_LIFT = 0.14;
const ACTIVE_LINE_LIFT_MAX_PX = 96;
const DEPTH_BLUR_MAX_PX = 5;
const DEPTH_BLUR_RANGE = 7;
// Aurora's 130% default is calibrated for the stock renderers. Spicy's own
// native size is already larger in this panel, so map 130% to 100% here.
const SPICY_LYRICS_SIZE_BASE = 1.3;
// Spicy's line-follow glide: a retargetable, critically damped spring. The
// browser's native smooth scroll restarts its easing on every new target; this
// keeps its velocity when the next line arrives.
const SMOOTH_SCROLL_FREQUENCY = 1;
const SMOOTH_SCROLL_DAMPING = 1;
const SMOOTH_SCROLL_MAX_STEP = 0.05;
const SMOOTH_SCROLL_MAX_ELAPSED = 0.1;
const SMOOTH_SCROLL_SETTLE_PX = 0.25;
const SMOOTH_SCROLL_SETTLE_SPEED = 0.05;

let smoothSpring: Spring | null = null;
let smoothGoal = 0;
let smoothActive = false;
let smoothLastTs: number | null = null;
let smoothLastPosition: number | null = null;
let smoothLastWhole: number | null = null;
let smoothFraction = 0;
let smoothMax = 0;
let smoothLayer: HTMLElement | null = null;

const setPlaying = (next: boolean) => {
	playing = next;
	lastFrame = performance.now();
	if (playButton) playButton.textContent = playing ? "Pause" : "Play";
};

const setJumpButtonVisible = (visible: boolean) => {
	if (!jumpButton) return;
	jumpButton.classList.toggle("hidden", !visible);
};

const noteManualScroll = (event?: Event) => {
	if (!embed || !scroller) return;
	const target = event && event.target;
	// A pointerdown on a lyric is a click-to-seek, not a scroll. The scrollbar,
	// padding, wheel and keyboard are the paths that actually take the view away
	// from the playing line.
	if (event && event.type === "pointerdown" && target instanceof Element &&
		target.closest(".line, .ym-sl-credits, .poc-jump")) return;
	if (manualScrollActive) return;
	manualScrollActive = true;
	stopSmoothScroll();
	// Cancel a native smooth scroll too: when "smooth scrolling" is off the
	// panel uses scrollTo({behavior:"smooth"}), which the spring stop cannot stop.
	try { scroller.scrollTo({ top: scroller.scrollTop, behavior: "auto" }); } catch (e) {}
	setJumpButtonVisible(true);
};

const jumpToCurrent = () => {
	manualScrollActive = false;
	setJumpButtonVisible(false);
	instantFollow = true;
	lastScrollTargetIndex = -2;
	followActiveLine();
};

const setSmoothScrolling = (next: unknown) => {
	if (typeof next !== "boolean" || next === smoothScrolling) return;
	smoothScrolling = next;
	const goal = smoothGoal;
	const wasSpringing = smoothActive;
	if (!smoothScrolling) {
		// Hand the spring's destination to the fast native scroll instead of
		// snapping there.
		stopSmoothScroll();
		if (wasSpringing && scroller) {
			scroller.scrollTo({ top: goal, behavior: "smooth" });
		}
	} else if (scroller) {
		// A native fast scroll may still be in flight; stop it before the spring
		// takes over, or the two writers fight each other.
		scroller.scrollTo({ top: scroller.scrollTop, behavior: "auto" });
	}
};

const applyHostSettings = (data: any) => {
	const smoothChanged =
		typeof data.smoothScrolling === "boolean" && data.smoothScrolling !== smoothScrolling;
	setSmoothScrolling(data.smoothScrolling);
	let targetConfigChanged = smoothChanged;
	const nextSize = Number(data.size);
	if (Number.isFinite(nextSize) && nextSize > 0) {
		const clamped = Math.max(0.75, Math.min(6, nextSize));
		const scale = clamped / SPICY_LYRICS_SIZE_BASE;
		if (scale !== lyricsSize) {
			lyricsSize = scale;
			page.style.setProperty("--SL-LyricsScale", String(lyricsSize));
			targetConfigChanged = true;
		}
	}
	if (typeof data.fadePreviousLines === "boolean") {
		const nextFade = embed && data.fadePreviousLines;
		if (nextFade !== fadeClassOn) {
			fadeClassOn = nextFade;
			document.body.classList.toggle("poc-fade-previous-lines", nextFade);
		}
	}
	if (typeof data.portraitFullscreen === "boolean" && data.portraitFullscreen !== portraitFullscreen) {
		portraitFullscreen = data.portraitFullscreen;
		document.body.classList.toggle("poc-portrait-fullscreen", portraitFullscreen);
		instantFollow = true;
	}
	if (typeof data.scrollLeadEnabled === "boolean" && data.scrollLeadEnabled !== scrollLeadEnabled) {
		scrollLeadEnabled = data.scrollLeadEnabled;
		targetConfigChanged = true;
	}
	const lead = Number(data.scrollLeadMs);
	if (Number.isFinite(lead)) {
		const next = Math.max(0, lead);
		if (next !== scrollLeadMs) {
			scrollLeadMs = next;
			targetConfigChanged = true;
		}
	}
	if (targetConfigChanged) lastScrollTargetIndex = -2;
};

function smoothMaxScroll(): number {
	return scroller ? Math.max(0, scroller.scrollHeight - scroller.clientHeight) : 0;
}

function setSmoothFraction(fraction: number) {
	if (!smoothLayer) {
		smoothFraction = 0;
		return;
	}
	if (Math.abs(fraction) < 0.01) fraction = 0;
	if (fraction === smoothFraction) return;
	smoothFraction = fraction;
	smoothLayer.style.translate = fraction === 0 ? "" : `0 ${-fraction}px`;
}

function stopSmoothScroll(snap = false) {
	if (snap && smoothActive && scroller) {
		scroller.scrollTop = Math.min(smoothMax, Math.max(0, smoothGoal));
	}
	setSmoothFraction(0);
	smoothSpring = null;
	smoothActive = false;
	smoothGoal = 0;
	smoothLastTs = null;
	smoothLastPosition = null;
	smoothLastWhole = null;
}

function smoothTargetFor(line: HTMLElement): number {
	if (!scroller) return 0;
	const lineRect = line.getBoundingClientRect();
	const scrollRect = scroller.getBoundingClientRect();
	const height = scroller.clientHeight;
	const lift = portraitFullscreen
		? Math.min(64, height * 0.08)
		: Math.min(ACTIVE_LINE_LIFT_MAX_PX, height * ACTIVE_LINE_LIFT);
	return Math.min(
		smoothMax,
		Math.max(
			0,
			scroller.scrollTop +
				(lineRect.top - scrollRect.top) +
				smoothFraction -
				(height - lineRect.height) / 2 +
				lift,
		),
	);
}

function activeLines() {
	return lyricsType === "Line" ? LyricsObject.Types.Line.Lines : LyricsObject.Types.Syllable.Lines;
}

function lineIndexAt(ms: number): number {
	const lines = activeLines();
	for (let i = 0; i < lines.length; i++) {
		if (ms >= lines[i].StartTime && ms < lines[i].EndTime) return i;
	}
	return -1;
}

function scrollTargetIndex(active: number): number {
	if (!scrollLeadEnabled || scrollLeadMs <= 0) return active;
	const ahead = lineIndexAt(position + scrollLeadMs);
	if (ahead >= 0) return ahead;
	// The lead landed in a gap: aim at the next line rather than freezing the
	// scroll until the gap closes.
	const lines = activeLines();
	for (let i = 0; i < lines.length; i++) {
		if (lines[i].StartTime > position + scrollLeadMs) return i;
	}
	return active;
}

function retargetSmoothScroll(index: number, instant: boolean) {
	if (!scroller) return;
	smoothMax = smoothMaxScroll();
	const lines = activeLines();
	const line = index >= 0 ? lines[index]?.HTMLElement : null;
	if (!follow?.checked || !line) {
		stopSmoothScroll();
		return;
	}
	// The instant path covers a seek/structural move; otherwise OFF is the old
	// fast native scroll, and ON is Spicy's spring.
	if (instant || !smoothScrolling) {
		stopSmoothScroll();
		const goal = smoothTargetFor(line);
		if (instant) scroller.scrollTop = goal;
		else scroller.scrollTo({ top: goal, behavior: "smooth" });
		return;
	}
	const goal = smoothTargetFor(line);
	smoothGoal = goal;
	if (!smoothActive || !smoothSpring) {
		smoothSpring = new Spring(
			scroller.scrollTop,
			SMOOTH_SCROLL_FREQUENCY,
			SMOOTH_SCROLL_DAMPING,
		);
		smoothActive = true;
		smoothLastTs = null;
		smoothLastPosition = null;
		smoothLastWhole = Math.round(scroller.scrollTop);
	}
	smoothSpring.SetGoal(goal);
}

function stepSmoothScroll(now: number) {
	if (!smoothActive || !smoothSpring || !scroller) return;
	const goal = smoothGoal;
	smoothSpring.SetGoal(goal);
	const raw = smoothLastTs === null
		? 1 / 60
		: Math.min((now - smoothLastTs) / 1000, SMOOTH_SCROLL_MAX_ELAPSED);
	smoothLastTs = now;
	if (!Number.isFinite(raw) || raw <= 0) return;
	let elapsed = raw;
	let stepped = smoothSpring.Step(Math.min(elapsed, SMOOTH_SCROLL_MAX_STEP));
	elapsed -= SMOOTH_SCROLL_MAX_STEP;
	while (elapsed > 0) {
		stepped = smoothSpring.Step(Math.min(elapsed, SMOOTH_SCROLL_MAX_STEP));
		elapsed -= SMOOTH_SCROLL_MAX_STEP;
	}
	const position = Math.min(smoothMax, Math.max(0, stepped));
	const moved = smoothLastPosition === null ? Infinity : Math.abs(position - smoothLastPosition);
	smoothLastPosition = position;
	const settled =
		Math.abs(position - goal) < SMOOTH_SCROLL_SETTLE_PX &&
		moved < SMOOTH_SCROLL_SETTLE_SPEED;
	const whole = settled ? Math.round(goal) : Math.round(position);
	const fraction = settled ? 0 : position - whole;
	if (smoothLastWhole === null || whole !== smoothLastWhole) {
		scroller.scrollTop = whole;
		smoothLastWhole = whole;
	}
	setSmoothFraction(fraction);
	if (settled) stopSmoothScroll();
}

const applyDepthBlur = (lines, active: number) => {
	let nextBoundary = Infinity;
	let leadIndex = -1;
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		const el = line && line.HTMLElement;
		if (!el) continue;
		if (line.StartTime > position && line.StartTime < nextBoundary) nextBoundary = line.StartTime;
		if (line.EndTime > position && line.EndTime < nextBoundary) nextBoundary = line.EndTime;

		const musical = el.classList.contains("musical-line");
		const isBackground = !!(line.BGLine || el.classList.contains("bg-line"));
		if (!isBackground && !musical) leadIndex = i;
		const screening = position >= line.StartTime && position < line.EndTime;
		// A background row belongs to the lead above it: keep it crisp while that
		// lead is active, and rank its depth by the lead rather than by the extra
		// DOM row it occupies.
		const leadActive = isBackground && leadIndex === active;
		const anchor = isBackground && leadIndex >= 0 ? leadIndex : i;
		const inFocus = i === active || screening || leadActive || musical;
		const distance = Math.abs(anchor - active);
		const blur = inFocus || distance > DEPTH_BLUR_RANGE
			? 0
			: Math.min(DEPTH_BLUR_MAX_PX, 1 + distance);
		const value = blur > 0 ? `blur(${blur}px)` : "none";
		if (el.style.filter !== value) el.style.filter = value;
	}
	nextDepthBlurAt = nextBoundary;
};

const followActiveLine = () => {
	const instant = instantFollow;
	instantFollow = false;
	const lines = activeLines();
	const active = lineIndexAt(position);
	const activeChanged = active !== lastActiveIndex;
	const scrollTarget = scrollTargetIndex(active);
	const scrollTargetChanged = scrollTarget !== lastScrollTargetIndex;
	// A background phrase (or a second overlapping lead) can start while the
	// lead index has not moved, so the blur has to be revisited at its own
	// boundary, not only on active-line changes.
	const blurDue = position >= nextDepthBlurAt;
	if (!follow?.checked && smoothActive) stopSmoothScroll();
	if (!activeChanged && !blurDue && !scrollTargetChanged && !instant) return;
	if (activeChanged) lastActiveIndex = active;
	if (scrollTargetChanged) lastScrollTargetIndex = scrollTarget;
	// The user owns the scroll position until they press Jump to current.
	// Keeping the active-line classes/blur live above means the view still reads
	// correctly while the camera is parked where they left it.
	if (manualScrollActive) {
		if (smoothActive) stopSmoothScroll();
		return;
	}
	// Blur follows the line being sung, never the early-scroll target. In a gap
	// between lines there is no active row; keep the previous depth map instead
	// of clearing every filter, then re-rank when the next line starts.
	if (activeChanged || blurDue) {
		if (active >= 0) applyDepthBlur(lines, active);
		else nextDepthBlurAt = Infinity;
	}
	if (!follow?.checked) {
		stopSmoothScroll();
		return;
	}
	if (scrollTargetChanged || instant) retargetSmoothScroll(scrollTarget, instant);
};

function makeEl(tag: string, className?: string, text?: string): HTMLElement {
	const node = document.createElement(tag);
	if (className) node.className = className;
	if (text != null) node.textContent = text;
	return node;
}

function creditBox(className: string): HTMLElement {
	return makeEl("div", "ym-sl-credit-box " + className);
}

function personRow(label: string, person: any): HTMLElement {
	const row = makeEl("div", "ym-sl-uploader");
	row.appendChild(makeEl("span", "ym-sl-uploader-label", label));
	const link = document.createElement("a");
	link.className = "ym-sl-uploader-link";
	if (person.url) {
		link.href = person.url;
		link.target = "_blank";
		link.rel = "noopener noreferrer";
		link.title = `Open ${person.name}'s profile`;
	} else {
		link.classList.add("no-link");
	}
	if (person.avatar) {
		const img = document.createElement("img");
		img.className = "ym-sl-uploader-avatar";
		img.alt = "";
		img.src = person.avatar;
		img.loading = "lazy";
		img.referrerPolicy = "no-referrer";
		img.addEventListener("error", () => { try { img.remove(); } catch (e) {} });
		link.appendChild(img);
	}
	link.appendChild(makeEl("span", "ym-sl-uploader-name", person.name));
	if (person.url) {
		const NS = "http://www.w3.org/2000/svg";
		const svg = document.createElementNS(NS, "svg");
		svg.setAttribute("viewBox", "0 0 24 24");
		svg.setAttribute("class", "ym-sl-uploader-arrow");
		svg.setAttribute("width", "9");
		svg.setAttribute("height", "9");
		svg.setAttribute("aria-hidden", "true");
		svg.setAttribute("focusable", "false");
		const path = document.createElementNS(NS, "path");
		path.setAttribute("d", "M7 17 17 7M9 7h8v8");
		path.setAttribute("fill", "none");
		path.setAttribute("stroke", "currentColor");
		path.setAttribute("stroke-width", "2.2");
		path.setAttribute("stroke-linecap", "round");
		path.setAttribute("stroke-linejoin", "round");
		svg.appendChild(path);
		link.appendChild(svg);
	}
	row.appendChild(link);
	return row;
}

function buildSpicyCredits(credits: any): HTMLElement | null {
	if (!credits || typeof credits !== "object") return null;
	const writers = Array.isArray(credits.writers) ? credits.writers.filter(Boolean) : [];
	const artist = typeof credits.artist === "string" ? credits.artist.trim() : "";
	const provider = typeof credits.provider === "string" ? credits.provider : "";
	const uploader = credits.uploader || null;
	const maker = credits.maker || null;
	const submitted = typeof credits.submitted === "string" ? credits.submitted : "";
	if (!writers.length && !artist && !provider && !uploader && !maker) return null;

	const footer = makeEl("div", "ym-sl-credits");
	if (credits.alignRight) footer.classList.add("align-right");
	const addBrand = () => {
		if (!credits.providerIcon) return;
		const brand = document.createElement("img");
		brand.className = "ym-sl-provider-icon ym-sl-credit-brand";
		brand.alt = "";
		brand.src = credits.providerIcon;
		brand.loading = "lazy";
		brand.referrerPolicy = "no-referrer";
		brand.addEventListener("error", () => { try { brand.remove(); } catch (e) {} });
		footer.appendChild(brand);
	};
	if (provider === "Unison") {
		footer.classList.add("ym-sl-credits--unison");
		if (!writers.length) footer.classList.add("ym-sl-credits--no-writers");
	} else if (provider === "Spicy Lyrics") {
		footer.classList.add("ym-sl-credits--spicy");
	} else if (provider === "Aurora Community") {
		footer.classList.add("ym-sl-credits--spicy", "ym-sl-credits--aurora");
		addBrand();
	} else if (provider === "Apple Music") {
		footer.classList.add("ym-sl-credits--apple");
		addBrand();
	} else if (provider === "LRCLIB") {
		footer.classList.add("ym-sl-credits--apple", "ym-sl-credits--lrclib");
	}
	if (provider === "Spicy Lyrics" && credits.providerBanner) {
		footer.style.setProperty("--ym-sl-spicy-banner-image", `url("${credits.providerBanner}")`);
	}

	if (artist) {
		const box = creditBox("ym-sl-credit-artist");
		box.appendChild(makeEl("div", "ym-sl-credits-label", "Artist"));
		box.appendChild(makeEl("div", "ym-sl-credits-names", artist));
		footer.appendChild(box);
	}
	if (writers.length) {
		const box = creditBox("ym-sl-credit-writers");
		box.appendChild(makeEl("div", "ym-sl-credits-label", "Written by"));
		box.appendChild(makeEl("div", "ym-sl-credits-names", writers.join(", ")));
		footer.appendChild(box);
	}
	if (provider) {
		const box = creditBox("ym-sl-credit-provider");
		const row = makeEl("div", "ym-sl-provider");
		row.appendChild(makeEl("span", "ym-sl-provider-label", "Provided by"));
		if (credits.providerIcon) {
			const icon = document.createElement("img");
			icon.className = "ym-sl-provider-icon";
			icon.alt = "";
			icon.src = credits.providerIcon;
			icon.width = 17;
			icon.height = 17;
			icon.addEventListener("error", () => { try { icon.remove(); } catch (e) {} });
			row.appendChild(icon);
		}
		let name: HTMLElement;
		if (credits.providerUrl) {
			const link = document.createElement("a");
			link.className = "ym-sl-provider-name";
			link.href = credits.providerUrl;
			link.target = "_blank";
			link.rel = "noopener noreferrer";
			link.textContent = provider;
			name = link;
		} else {
			name = makeEl("span", "ym-sl-provider-name", provider);
		}
		row.appendChild(name);
		box.appendChild(row);
		if (submitted && writers.length) box.appendChild(makeEl("span", "ym-sl-provider-date", submitted));
		footer.appendChild(box);
		if (submitted && !writers.length) {
			footer.appendChild(makeEl("span", "ym-sl-provider-date", submitted));
		}
	} else if (submitted) {
		footer.appendChild(makeEl("span", "ym-sl-provider-date", submitted));
	}

	const samePerson = uploader && maker && (
		uploader.id && maker.id ? uploader.id === maker.id : uploader.name === maker.name
	);
	if (uploader || maker) {
		// Match the host rail: made-by and uploaded-by are one people group
		// sharing a row, not two separate credit boxes.
		const box = creditBox("ym-sl-credit-people");
		if (maker && !samePerson) box.appendChild(personRow("Made by", maker));
		const person = uploader || maker;
		if (person) {
			box.appendChild(personRow(uploader ? "Uploaded by" : "Made by", samePerson
				? Object.assign({}, person, { url: person.url || (maker && maker.url) || "" })
				: person));
		}
		footer.appendChild(box);
	}
	return footer;
}

function appendSpicyFooter(credits: any) {
	const scrollContainer = page.querySelector<HTMLElement>(".SpicyLyricsScrollContainer");
	if (!scrollContainer) return;
	const footer = buildSpicyCredits(credits);
	if (footer) scrollContainer.appendChild(footer);
	// The original virtualizer appends half a viewport of spacer so the last line
	// can reach the centre. The PoC runs a normal-flow list, so it has to add
	// that runway itself, after the credits.
	const tail = document.createElement("div");
	tail.className = "ym-spicy-tail";
	scrollContainer.appendChild(tail);
}

function tagTranslationKeys(lyrics: any) {
	const content = Array.isArray(lyrics && lyrics.Content) ? lyrics.Content : [];
	const lines: any[] = activeLines() as any[];
	if (!content.length || !lines.length) return;
	const setKey = (line: any, key: string) => {
		if (line && line.HTMLElement) line.HTMLElement.dataset.ymTransKey = key;
	};
	if (lyrics.Type === "Line") {
		const entries = lines.filter((line) => line && line.HTMLElement && !line.DotLine);
		content.forEach((line: any, index: number) => {
			const entry = entries[index];
			if (entry) setKey(entry, `${line.__ymIndex != null ? line.__ymIndex : index}:-1`);
		});
		return;
	}
	const used = new Set<any>();
	const findLine = (start: number, end: number, background: boolean) => {
		const startMs = Number(start) * 1000;
		const endMs = Number(end) * 1000;
		let fallback: any = null;
		for (const line of lines) {
			if (!line || !line.HTMLElement || used.has(line) || line.DotLine) continue;
			if (!!line.BGLine !== background) continue;
			if (Math.abs(Number(line.StartTime) - startMs) >= 3) continue;
			if (Math.abs(Number(line.EndTime) - endMs) < 3) return line;
			if (!fallback) fallback = line;
		}
		return fallback;
	};
	content.forEach((line: any, index: number) => {
		const lead = line && line.Lead;
		if (lead) {
			const match = findLine(lead.StartTime, lead.EndTime, false);
			if (match) {
				used.add(match);
				setKey(match, `${line.__ymIndex != null ? line.__ymIndex : index}:-1`);
			}
		}
		(line && Array.isArray(line.Background) ? line.Background : []).forEach((bg: any, bgIndex: number) => {
			if (!bg) return;
			const match = findLine(bg.StartTime, bg.EndTime, true);
			if (!match) return;
			used.add(match);
			setKey(match, `${line.__ymIndex != null ? line.__ymIndex : index}:${bg.__ymBgIndex != null ? bg.__ymBgIndex : bgIndex}`);
		});
	});
}

function applyTranslations(translations: any) {
	const map = translations && typeof translations === "object" ? translations : {};
	const lines = page.querySelectorAll<HTMLElement>(".line");
	lines.forEach((line) => {
		const key = line.dataset.ymTransKey;
		if (!key) return;
		const text = typeof map[key] === "string" ? map[key] : "";
		let node = line.querySelector<HTMLElement>(":scope > .translation");
		if (!text) {
			if (node) {
				node.textContent = "";
				node.classList.remove("ready");
			}
			return;
		}
		if (!node) {
			node = document.createElement("div");
			node.className = "translation";
			node.lang = "en";
			line.appendChild(node);
		}
		if (node.textContent !== text) node.textContent = text;
		node.classList.add("ready");
	});
	// A gloss adds a row under its lyric, so the old scroll ceiling may no longer
	// let the final line reach the centre. Re-measure after the batch lands.
	if (scroller) smoothMax = smoothMaxScroll();
}

const loadIncomingLyrics = (lyrics: any, credits: any, translations: any) => {
	if (lyricsLoaded) return;
	if (!lyrics || !Array.isArray(lyrics.Content) || !lyrics.Content.length) return;
	try {
		lyricsType = lyrics.Type === "Line" ? "Line" : "Syllable";
		$currentLyricsType.set(lyricsType);
		if (lyricsType === "Line") ApplyLineLyrics(lyrics, false);
		else ApplySyllableLyrics(lyrics, false);
		const lineCount = activeLines().length;
		if (!lineCount) throw new Error("Renderer produced no lines");
		lyricsLoaded = true;
		tagTranslationKeys(lyrics);
		smoothLayer = page.querySelector<HTMLElement>(".VirtualLyricsContainer");
		appendSpicyFooter(credits);
		smoothMax = smoothMaxScroll();
		applyTranslations(translations);
		stopSmoothScroll();
		manualScrollActive = false;
		setJumpButtonVisible(false);
		lastActiveIndex = -2;
		lastScrollTargetIndex = -2;
		nextDepthBlurAt = -1;
		instantFollow = true;
		if (statsEl) statsEl.textContent = `${lineCount} lines`;
		window.parent.postMessage({
			type: "aurora-spicy:ready",
			lines: lineCount,
		}, "*");
	} catch (error) {
		window.parent.postMessage({
			type: "aurora-spicy:error",
			message: error instanceof Error ? error.message : String(error),
		}, "*");
	}
};

if (embed) {
	if (follow) follow.checked = true;
	if (statsEl) statsEl.textContent = "waiting for lyrics";
	window.addEventListener("message", (event) => {
		if (event.source !== window.parent) return;
		const data = event.data as any;
		if (!data || typeof data !== "object") return;
		if (data.type === "aurora-spicy:load") {
			applyHostSettings(data);
			loadIncomingLyrics(data.lyrics, data.credits, data.translations);
		} else if (data.type === "aurora-spicy:translations") {
			applyTranslations(data.translations);
		} else if (data.type === "aurora-spicy:settings") {
			applyHostSettings(data);
		} else if (data.type === "aurora-spicy:time") {
			applyHostSettings(data);
			const ms = Number(data.positionMs);
			if (!Number.isFinite(ms)) return;
			const next = Math.max(0, ms);
			if (Math.abs(next - position) > 1000) {
				// A host seek (timeline, fullscreen scrub, keyboard) is a deliberate
				// request to show the playing line again, unlike a wheel scroll.
				instantFollow = true;
				manualScrollActive = false;
				setJumpButtonVisible(false);
			}
			position = next;
		}
	});
	} else {
		ApplySyllableLyrics(sampleLyrics, false);
		smoothLayer = page.querySelector<HTMLElement>(".VirtualLyricsContainer");
		smoothMax = smoothMaxScroll();
		if (statsEl) {
			statsEl.textContent = `${sampleLyrics.Content.length} lines · ${SAMPLE_WORD_COUNT} words`;
		}
	}

playButton?.addEventListener("click", () => setPlaying(!playing));

if (seek) {
	seek.max = String(SAMPLE_DURATION_MS);
	seek.addEventListener("input", () => {
		position = Number(seek.value);
		lastFrame = performance.now();
		lastActiveIndex = -2;
	});
}

function clock(now: number) {
	const elapsed = Math.min(100, now - lastFrame);
	lastFrame = now;
	if (playing) {
		position += elapsed;
		if (position >= SAMPLE_DURATION_MS) position = 0;
	}
	setPlaybackPosition(position);
	if (positionEl) positionEl.textContent = `${(position / 1000).toFixed(2)}s`;
	if (activeEl) {
		const lines = activeLines();
		const active = lineIndexAt(position);
		const text =
			active >= 0
				? (lines[active].HTMLElement.textContent ?? "").trim().slice(0, 56)
				: "—";
		activeEl.textContent = text || "—";
	}
	if (seek && document.activeElement !== seek) seek.value = String(position);
	followActiveLine();
	stepSmoothScroll(now);
	requestAnimationFrame(clock);
}

function meter(now: number) {
	frames++;
	if (now - fpsWindowStart >= 500) {
		const fps = (frames * 1000) / (now - fpsWindowStart);
		if (fpsEl) fpsEl.textContent = fps.toFixed(0);
		frames = 0;
		fpsWindowStart = now;
	}
	requestAnimationFrame(meter);
}

if (embed && scroller) {
	// The user owns the scroll while they browse. Without these listeners the
	// next line retargets the spring back to the playhead mid-scroll, which reads
	// as the panel fighting the wheel.
	scroller.addEventListener("wheel", noteManualScroll, { passive: true });
	scroller.addEventListener("touchstart", noteManualScroll, { passive: true });
	scroller.addEventListener("pointerdown", noteManualScroll);
	window.addEventListener("keydown", (event) => {
		if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) {
			noteManualScroll(event);
		}
	});
	jumpButton?.addEventListener("click", jumpToCurrent);

	// Spicy's own click listener only moves its local shim. Route the click to
	// the real player; the host adds the current sync offset before seeking.
	scroller.addEventListener("click", (event) => {
		if (event.button !== 0) return;
		const target = event.target instanceof Element ? event.target : null;
		const lineEl = target ? target.closest<HTMLElement>(".line") : null;
		if (!lineEl) return;
		const line = activeLines().find(
			(entry: any) => entry && entry.HTMLElement === lineEl,
		);
		if (!line || line.DotLine) return;
		const start = Number(line.StartTime);
		if (!Number.isFinite(start)) return;
		manualScrollActive = false;
		setJumpButtonVisible(false);
		window.parent.postMessage({
			type: "aurora-spicy:seek",
			positionMs: Math.max(0, start),
		}, "*");
	});
}

requestAnimationFrame(clock);
// The FPS readout is a harness-only diagnostic; don't even run its loop in the panel.
if (!embed) requestAnimationFrame(meter);
