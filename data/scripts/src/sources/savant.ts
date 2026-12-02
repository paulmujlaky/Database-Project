import { GAME_TYPES, rawPath } from "../config";
import { parseCsvRecords, type SourceRecord } from "../lib/csv";
import { fetchBytes, writeBytes } from "../lib/http";

const SEARCH_URL = "https://baseballsavant.mlb.com/statcast_search/csv";
const HEADER_START = '"pitch_type"';

// Savant silently truncates any search result at this many rows.
const ROW_LIMIT = 25_000;

export type DayStatus = "cached" | "downloaded" | "empty" | "missing";

function dayUrl(date: string): string {

    const params = new URLSearchParams({

        all: "true",
        type: "details",
        player_type: "pitcher",

        hfGT: GAME_TYPES.map((type) => `${type}|`).join(""),
        hfSea: `${date.slice(0, 4)}|`,
        game_date_gt: date,
        game_date_lt: date,

    });

    return `${SEARCH_URL}?${params}`;

}

function dayPath(date: string): string {

    return rawPath("statcast", date.slice(0, 4), `${date}.csv.gz`);

}

export async function downloadDay(date: string, expectGames: boolean): Promise<DayStatus> {

    if (await Bun.file(dayPath(date)).exists()) {

        return "cached";

    }

    const bytes = await fetchBytes(dayUrl(date));
    const text = new TextDecoder().decode(bytes);

    if (!text.replace(/^﻿/, "").startsWith(HEADER_START)) {

        throw new Error(`unexpected Savant response for ${date}: ${text.slice(0, 120)}`);

    }

    const rows = parseCsvRecords(text).length;

    if (rows === 0 && expectGames) {

        return "missing";

    }

    if (rows >= ROW_LIMIT) {

        throw new Error(`Savant result for ${date} hit the ${ROW_LIMIT} row limit`);

    }

    await writeBytes(dayPath(date), Bun.gzipSync(bytes));

    return rows === 0 ? "empty" : "downloaded";

}

export async function readDay(date: string): Promise<SourceRecord[]> {

    const file = Bun.file(dayPath(date));

    if (!(await file.exists())) {

        return [];

    }

    const bytes = Bun.gunzipSync(new Uint8Array(await file.arrayBuffer()));

    return parseCsvRecords(new TextDecoder().decode(bytes));

}
