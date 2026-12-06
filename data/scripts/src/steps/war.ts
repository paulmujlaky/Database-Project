import { SEASONS, cleanPath } from "../config";
import { column, columnNames, float, int, project, type Column } from "../lib/columns";
import { readCleanCsv, writeCsv, type Row } from "../lib/csv";
import { LEADERBOARD_STATS, loadLeaderboard } from "../sources/fangraphs";
import { logRows, type Step } from "./step";

const WAR_COLUMNS: Column[] = [

    column("player_id", int),
    column("season", int),
    column("war", float(1)),

];

async function loadFangraphsIds(): Promise<Map<number, number>> {

    const path = cleanPath("player_id_map.csv");

    if (!(await Bun.file(path).exists())) {

        throw new Error("player_id_map.csv not found; run the players step first");

    }

    const ids = new Map<number, number>();

    for (const record of await readCleanCsv(path)) {

        if (record.fangraphs_id && record.player_id) {

            ids.set(Number(record.fangraphs_id), Number(record.player_id));

        }

    }

    return ids;

}

export const warStep: Step = {

    name: "war",
    description: "Regular-season FanGraphs WAR per player and season, batting and pitching combined",

    run: async () => {

        const playerIds = await loadFangraphsIds();
        const rows: Row[] = [];
        const unresolved: string[] = [];

        for (const season of SEASONS) {

            const totals = new Map<number, number>();

            for (const stats of LEADERBOARD_STATS) {

                for (const entry of await loadLeaderboard(season, stats)) {

                    const playerId = playerIds.get(entry.fangraphsId);

                    if (playerId === undefined) {

                        unresolved.push(`${season} ${stats} ${entry.name} (${entry.fangraphsId})`);
                        continue;

                    }

                    // Raw values are summed before rounding so two-way totals are not off by a rounding step.
                    totals.set(playerId, (totals.get(playerId) ?? 0) + entry.war);

                }

            }

            for (const [playerId, war] of totals) {

                rows.push(project({ player_id: String(playerId), season: String(season), war: String(war) }, WAR_COLUMNS));

            }

        }

        if (unresolved.length > 0) {

            console.warn(`  WARN ${unresolved.length} FanGraphs rows without an MLB player id, e.g. ${unresolved.slice(0, 8).join("; ")}`);

        }

        logRows("player_war.csv", await writeCsv(cleanPath("player_war.csv"), columnNames(WAR_COLUMNS), rows));

    },

};
