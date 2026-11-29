import { atom } from "./stores.ts";

export const $romanization = atom(false);
export const $forceCompactMode = atom(false);
export const $fromVersion = atom("");
export const $previousVersion = atom("");
export const $lastFetchedUri = atom<string | null>(null);
