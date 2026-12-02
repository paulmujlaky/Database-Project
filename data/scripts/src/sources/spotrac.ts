import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { SPOTRAC_RAW_DIR } from "../config";

const PAGE_FILE = /^(\d{4})_(.+)\.md$/;
const SEPARATOR = /^:?-+:?$/;
const COUNT_SUFFIX = /\s*\(\d+\)$/;

const RANK = /^\d+\s+/;
// A note starts at the first no-trade, injured-list or all-caps status token ("M-NTC:", "60-DAY IL", "TRADED").
const NOTE = /\s+((?:(?:[A-Z]-)?NTC\b|\d+-DAY\b|(?!(?:III|IV)\b)[A-Z][A-Z:-]{2,}(?=\s|$)).*)$/;

export const LEAGUE_SLUG = "league";

export interface SpotracTable {

    section: string;
    headers: string[];
    rows: Record<string, string>[];

}

export interface SpotracPage {

    season: number;
    slug: string;
    tables: SpotracTable[];

}

export interface PlayerCell {

    name: string;
    note: string | null;

}

function splitRow(line: string): string[] {

    return line.replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());

}

function parseTables(markdown: string): SpotracTable[] {

    const tables: SpotracTable[] = [];

    let section = "";
    let current: SpotracTable | null = null;

    for (const raw of markdown.split("\n")) {

        const line = raw.trim();

        if (line.startsWith("#")) {

            section = line.replace(/^#+\s*/, "");
            current = null;
            continue;

        }

        if (!line.startsWith("|")) {

            current = null;
            continue;

        }

        const cells = splitRow(line);

        if (cells.every((cell) => SEPARATOR.test(cell))) {

            continue;

        }

        if (!current) {

            const headers = cells.map((cell) => cell.toLowerCase().replaceAll(" ", " ").replace(COUNT_SUFFIX, ""));

            current = { section, headers, rows: [] };
            tables.push(current);
            continue;

        }

        const headers = current.headers;

        current.rows.push(Object.fromEntries(cells.map((cell, index) => [headers[index] ?? `column_${index}`, cell])));

    }

    return tables;

}

export async function loadSpotracPages(): Promise<SpotracPage[]> {

    const files = (await readdir(SPOTRAC_RAW_DIR)).filter((file) => PAGE_FILE.test(file)).sort();

    return Promise.all(files.map(async (file) => {

        const [, season, slug] = file.match(PAGE_FILE) ?? [];
        const markdown = await Bun.file(join(SPOTRAC_RAW_DIR, file)).text();

        return { season: Number(season), slug: slug ?? "", tables: parseTables(markdown) };

    }));

}

// Spotrac prints a sort key before the display name ("De La Cruz Elly De La Cruz") and status notes after it.
export function parsePlayerCell(cell: string): PlayerCell {

    const trimmed = cell.trim().replace(RANK, "");
    const match = trimmed.match(NOTE);
    const base = match ? trimmed.slice(0, match.index).trim() : trimmed;
    const tokens = base.split(/\s+/);

    for (let size = Math.floor(tokens.length / 2); size >= 1; size--) {

        if (tokens.slice(0, size).join(" ") === tokens.slice(-size).join(" ")) {

            return { name: tokens.slice(size).join(" "), note: match?.[1]?.trim() ?? null };

        }

    }

    return { name: base, note: match?.[1]?.trim() ?? null };

}
