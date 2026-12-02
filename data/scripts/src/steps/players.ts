import { SEASONS, cleanPath } from "../config";
import { readCleanCsv, writeCsv } from "../lib/csv";
import { loadRegister } from "../sources/chadwick";
import { getPeople } from "../sources/mlb";
import { logRows, type Step } from "./step";

const PLAYER_COLUMNS = ["player_id", "first_name", "last_name", "bats", "throws", "primary_position", "birth_date"];
const ID_MAP_COLUMNS = ["player_id", "retro_id", "bbref_id", "fangraphs_id"];

// Every file that references a player; the Player table must cover all of them.
const REFERENCES: [string, string[]][] = [

    ...SEASONS.map((season): [string, string[]] => [`plate_appearances_${season}.csv`, ["batter_id", "pitcher_id"]]),
    ["batting_game.csv", ["player_id"]],
    ["pitching_game.csv", ["player_id"]],
    ["rosters.csv", ["player_id"]],
    ["contracts.csv", ["player_id"]],

];

async function referencedIds(): Promise<number[]> {

    const ids = new Set<number>();

    for (const [file, columns] of REFERENCES) {

        const path = cleanPath(file);

        if (!(await Bun.file(path).exists())) {

            console.warn(`  WARN ${file} not found; run its step first`);
            continue;

        }

        for (const record of await readCleanCsv(path)) {

            for (const column of columns) {

                const value = record[column];

                if (value) {

                    ids.add(Number(value));

                }

            }

        }

    }

    return [...ids].sort((a, b) => a - b);

}

export const playersStep: Step = {

    name: "players",
    description: "Bio data for every referenced player from the MLB Stats API, plus a cross-source id map",

    run: async () => {

        const ids = await referencedIds();
        const people = await getPeople(ids);
        const found = new Set(people.map((person) => person.id));
        const missing = ids.filter((id) => !found.has(id));

        if (missing.length > 0) {

            console.warn(`  WARN ${missing.length} player ids not returned by the API: ${missing.slice(0, 10).join(", ")}`);

        }

        const players = people.sort((a, b) => a.id - b.id).map((person) => ({

            player_id: person.id,
            first_name: person.useName ?? person.firstName,
            last_name: person.useLastName ?? person.lastName,

            bats: person.batSide?.code,
            throws: person.pitchHand?.code,
            primary_position: person.primaryPosition?.abbreviation,
            birth_date: person.birthDate,

        }));

        const idMap = (await loadRegister()).filter((person) => found.has(person.mlbamId)).sort((a, b) => a.mlbamId - b.mlbamId).map((person) => ({

            player_id: person.mlbamId,
            retro_id: person.retroId,
            bbref_id: person.bbrefId,
            fangraphs_id: person.fangraphsId,

        }));

        logRows("players.csv", await writeCsv(cleanPath("players.csv"), PLAYER_COLUMNS, players));
        logRows("player_id_map.csv", await writeCsv(cleanPath("player_id_map.csv"), ID_MAP_COLUMNS, idMap));

    },

};
