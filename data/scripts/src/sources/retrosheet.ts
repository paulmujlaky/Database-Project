import { unzipSync } from "fflate";
import { rawPath } from "../config";
import { parseCsvRecords, type SourceRecord } from "../lib/csv";
import { cachedBytes } from "../lib/http";

// Retrosheet's franchise codes mapped to MLB Stats API team ids; the Athletics changed code in 2025.
const TEAM_IDS: Record<string, number> = {

    ANA: 108, ARI: 109, BAL: 110, BOS: 111, CHN: 112, CIN: 113, CLE: 114, COL: 115,
    DET: 116, HOU: 117, KCA: 118, LAN: 119, WAS: 120, NYN: 121, OAK: 133, ATH: 133,
    PIT: 134, SDN: 135, SEA: 136, SFN: 137, SLN: 138, TBA: 139, TEX: 140, TOR: 141,
    MIN: 142, PHI: 143, ATL: 144, CHA: 145, MIA: 146, NYA: 147, MIL: 158,

};

export interface RetrosheetSeason {

    batting: SourceRecord[];
    pitching: SourceRecord[];
    teamstats: SourceRecord[];

}

export function retroTeamId(code: string): number | undefined {

    return TEAM_IDS[code];

}

export async function loadRetrosheetSeason(season: number): Promise<RetrosheetSeason> {

    const url = `https://www.retrosheet.org/downloads/${season}/${season}csvs.zip`;
    const archive = await cachedBytes(rawPath("retrosheet", `${season}csvs.zip`), url);

    const wanted = new Set(["batting", "pitching", "teamstats"].map((name) => `${season}${name}.csv`));
    const files = unzipSync(archive, { filter: (file) => wanted.has(file.name) });

    const read = (name: string): SourceRecord[] => {

        const bytes = files[`${season}${name}.csv`];

        if (!bytes) {

            throw new Error(`${season}${name}.csv missing from ${url}`);

        }

        return parseCsvRecords(new TextDecoder().decode(bytes)).filter((record) => record.stattype === "value");

    };

    return { batting: read("batting"), pitching: read("pitching"), teamstats: read("teamstats") };

}
