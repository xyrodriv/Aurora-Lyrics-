import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const esbuild = require("../../../aurora ttml editor/node_modules/esbuild");

const here = path.dirname(fileURLToPath(import.meta.url));
const spicyRoot =
	"C:/Users/ajsigma/Documents/Clutter/spice lyrics source/spicy-lyrics-6.5.10/src";
const shim = (name) => path.join(here, "shims", name);

const shims = [
	["utils/stores.ts", "stores.ts"],
	["utils/uiState.ts", "ui-state.ts"],
	["components/Pages/PageView.ts", "page-view.ts"],
	["components/Global/Global.ts", "global.ts"],
	["components/Global/SpotifyPlayer.ts", "spotify-player.ts"],
	["utils/Lyrics/LyricsVirtualizer.ts", "virtualizer.ts"],
	["utils/Scrolling/Simplebar/ScrollSimplebar.ts", "simplebar.ts"],
	["utils/Scrolling/ScrollToActiveLine.ts", "scroll-to-active.ts"],
	["utils/Lyrics/Applyer/Credits/ApplyLyricsCredits.ts", "credits.ts"],
	["utils/Lyrics/Applyer/Utils/RomanizedRow.ts", "romanized-row.ts"],
	["utils/Lyrics/fetchLyrics.ts", "fetch-lyrics.ts"],
	["utils/Lyrics/LyricsSkeleton.ts", "lyrics-skeleton.ts"],
	["utils/experiments.ts", "experiments.ts"],
	["utils/Logger.ts", "logger.ts"],
	["modules/Maid.ts", "maid.ts"],
].map(([source, target]) => [
	path.join(spicyRoot, source).replaceAll("\\", "/"),
	target,
]);

await esbuild.build({
	entryPoints: [path.join(here, "entry.ts")],
	bundle: true,
	format: "iife",
	platform: "browser",
	target: "chrome120",
	outdir: here,
	entryNames: "spicy-lyrics-renderer",
	assetNames: "assets/[name]-[hash]",
	sourcemap: false,
	minify: false,
	legalComments: "none",
	loader: {
		".woff": "file",
		".woff2": "file",
		".ttf": "file",
		".otf": "file",
	},
	plugins: [
		{
			name: "spicy-source-and-shims",
			setup(build) {
				build.onResolve({ filter: /^@spicy\// }, (args) => ({
					path: path.join(spicyRoot, args.path.slice("@spicy/".length)),
				}));

				build.onResolve({ filter: /^cubic-spline$/ }, () => ({
					path: shim("cubic-spline.ts"),
				}));
				build.onResolve({ filter: /^d3-ease$/ }, () => ({
					path: shim("d3-ease.ts"),
				}));

				build.onResolve({ filter: /.*/ }, (args) => {
					if (args.path.startsWith("@spicy/")) return null;
					const normalized = path
						.resolve(args.resolveDir, args.path)
						.replaceAll("\\", "/");
					for (const [source, target] of shims) {
						if (normalized === source) return { path: shim(target) };
					}
					return null;
				});
			},
		},
	],
});

console.log("Built spicy-lyrics-renderer.js / spicy-lyrics-renderer.css");
