import { join, resolve } from "node:path";

export const SEASONS = [2023, 2024, 2025];

// Regular season plus every postseason round; excludes spring training, exhibitions and All-Star games.
export const GAME_TYPES = ["R", "F", "D", "L", "W"];

export const USER_AGENT = "dbms-class-project-data-collector/1.0";

const DATA_DIR = resolve(import.meta.dir, "../..");

export const RAW_DIR = join(DATA_DIR, "raw");
export const CLEAN_DIR = join(DATA_DIR, "clean");

// Spotrac blocks automated requests, so its pages are saved by hand into this folder.
export const SPOTRAC_RAW_DIR = join(DATA_DIR, "spotrac", "raw");

export function rawPath(...parts: string[]): string {

    return join(RAW_DIR, ...parts);

}

export function cleanPath(...parts: string[]): string {

    return join(CLEAN_DIR, ...parts);

}
