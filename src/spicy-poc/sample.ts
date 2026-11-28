/**
 * A synthetic 80-line, word-timed song. The point is the DOM/animation load,
 * not the words: long words split into letter groups and every fourth line
 * carries a background vocal, matching the expensive paths in the renderer.
 */

const PHRASES = [
	"Aurora lights the night again",
	"We are running through the static",
	"Every constellation pulls me under",
	"Hold the electricity between us",
	"I can hear the echo in the dark",
	"Phosphorescent colours on the ceiling",
	"Tell me that the silence isn't final",
	"Unbelievable how fast the hours go",
	"Nothing left to prove beside the motion",
	"Carry every little reverberation home",
];

const LINE_START = 2;
const LINE_LENGTH = 3;
const LINE_GAP = 0.45;
const LINE_COUNT = 80;

export interface PocSyllable {
	Text: string;
	StartTime: number;
	EndTime: number;
	IsPartOfWord?: boolean;
}

export interface PocLine {
	Lead: {
		StartTime: number;
		EndTime: number;
		Syllables: PocSyllable[];
	};
	Background?: Array<{
		StartTime: number;
		EndTime: number;
		Syllables: PocSyllable[];
	}>;
	OppositeAligned?: boolean;
}

const timeWords = (
	words: string[],
	start: number,
	end: number,
	prefix = "",
	suffix = "",
): PocSyllable[] => {
	const weights = words.map((word) => Math.max(1, word.length));
	const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
	let cursor = start;
	return words.map((word, index) => {
		const duration = ((end - start) * weights[index]) / totalWeight;
		const next = index === words.length - 1 ? end : cursor + duration;
		const text = `${index === 0 ? prefix : ""}${word}${index === words.length - 1 ? suffix : " "}`;
		const syllable = { Text: text, StartTime: cursor, EndTime: next };
		cursor = next;
		return syllable;
	});
};

const content: PocLine[] = [];

for (let index = 0; index < LINE_COUNT; index++) {
	const start = LINE_START + index * (LINE_LENGTH + LINE_GAP);
	const end = start + LINE_LENGTH;
	const phrase = PHRASES[index % PHRASES.length];
	const line: PocLine = {
		Lead: {
			StartTime: start,
			EndTime: end,
			Syllables: timeWords(phrase.split(" "), start, end),
		},
	};

	if (index % 4 === 3) {
		const bgStart = start + 0.3;
		const bgEnd = end - 0.25;
		line.Background = [
			{
				StartTime: bgStart,
				EndTime: bgEnd,
				Syllables: timeWords(["(oh", "oh)"], bgStart, bgEnd),
			},
		];
	}

	if (index % 7 === 3) line.OppositeAligned = true;

	content.push(line);
}

const last = content[content.length - 1];

export const sampleLyrics = {
	Type: "Syllable",
	StartTime: LINE_START,
	SongWriters: ["Spicy Lyrics PoC"],
	source: "spl",
	Content: content,
};

export const SAMPLE_DURATION_MS = (last.Lead.EndTime + 2) * 1000;
export const SAMPLE_WORD_COUNT = content.reduce(
	(sum, line) =>
		sum +
		line.Lead.Syllables.length +
		(line.Background?.reduce((bgSum, bg) => bgSum + bg.Syllables.length, 0) ?? 0),
	0,
);
