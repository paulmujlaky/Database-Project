import { SEASONS, cleanPath } from "../config";
import { column, columnNames, float, int, project, text, type Column, type Parser } from "../lib/columns";
import { CsvWriter, writeCsv, type SourceRecord } from "../lib/csv";
import { mapPool } from "../lib/pool";
import { loadGames, type Game } from "../lib/tables";
import { downloadDay, readDay, type DayStatus } from "../sources/savant";
import { logRows, type Step } from "./step";

const CONCURRENCY = 4;
const DAY_MS = 86_400_000;

const inningHalf: Parser = (value) => {

    return value === "Top" ? "top" : value === "Bot" ? "bottom" : null;

};

const PITCH_COLUMNS: Column[] = [

    column("game_pk", int),
    column("at_bat_number", int),
    column("pitch_number", int),
    column("pitch_type", text),
    column("release_speed", float(1)),
    column("spin_rate", int, "release_spin_rate"),
    column("zone", int),
    column("balls", int),
    column("strikes", int),
    column("description", text),
    column("launch_speed", float(1)),
    column("launch_angle", float(1)),
    column("hit_distance", int, "hit_distance_sc"),
    column("batted_ball_type", text, "bb_type"),
    column("xba", float(3), "estimated_ba_using_speedangle"),
    column("xwoba", float(3), "estimated_woba_using_speedangle"),

    column("plate_x", float(3)),
    column("plate_z", float(3)),
    column("pfx_x", float(3)),
    column("pfx_z", float(3)),

    column("woba_value", float(3)),
    column("woba_denom", int),
    column("delta_run_exp", float(3)),

    column("bat_speed", float(1)),
    column("swing_length", float(1)),

];

const PLATE_APPEARANCE_COLUMNS: Column[] = [

    column("game_pk", int),
    column("at_bat_number", int),
    column("batter_id", int, "batter"),
    column("pitcher_id", int, "pitcher"),
    column("inning", int),
    column("inning_half", inningHalf, "inning_topbot"),
    column("outs", int, "outs_when_up"),
    column("event", text, "events"),
    column("batter_side", text, "stand"),
    column("pitcher_hand", text, "p_throws"),

];

function datesBetween(first: string, last: string): string[] {

    const dates: string[] = [];

    for (let time = Date.parse(first); time <= Date.parse(last); time += DAY_MS) {

        dates.push(new Date(time).toISOString().slice(0, 10));

    }

    return dates;

}

function comparePitches(a: SourceRecord, b: SourceRecord): number {

    return Number(a.game_pk) - Number(b.game_pk)
        || Number(a.at_bat_number) - Number(b.at_bat_number)
        || Number(a.pitch_number) - Number(b.pitch_number);

}

async function download(dates: string[], gameDates: Set<string>): Promise<void> {

    const tally = new Map<DayStatus | "failed", number>();
    const failures: string[] = [];

    let done = 0;

    await mapPool(dates, CONCURRENCY, async (date) => {

        let status: DayStatus | "failed";

        try {

            status = await downloadDay(date, gameDates.has(date));

        } catch (error) {

            status = "failed";
            failures.push(`${date}: ${(error as Error).message}`);

        }

        if (status === "missing") {

            failures.push(`${date}: no pitches returned although games were played`);

        }

        tally.set(status, (tally.get(status) ?? 0) + 1);
        done++;

        if (done % 25 === 0 || done === dates.length) {

            console.log(`  downloaded ${done}/${dates.length} days`);

        }

    });

    console.log(`  days: ${JSON.stringify(Object.fromEntries(tally))}`);

    for (const failure of failures) {

        console.warn(`  WARN ${failure} (rerun the step to retry)`);

    }

}

async function transform(season: number, dates: string[], games: Game[], pitchTypes: Map<string, string>): Promise<void> {

    const gamePks = new Set(games.map((game) => game.gamePk));
    const covered = new Set<number>();
    const pitchKeys = new Set<string>();
    const atBatKeys = new Set<string>();

    const pitches = await CsvWriter.open(cleanPath(`pitches_${season}.csv`), columnNames(PITCH_COLUMNS));
    const plateAppearances = await CsvWriter.open(cleanPath(`plate_appearances_${season}.csv`), columnNames(PLATE_APPEARANCE_COLUMNS));

    for (const date of dates) {

        const records = (await readDay(date)).filter((record) => gamePks.has(Number(record.game_pk))).sort(comparePitches);

        records.forEach((record, index) => {

            const key = `${record.game_pk}|${record.at_bat_number}|${record.pitch_number}`;

            if (pitchKeys.has(key)) {

                return;

            }

            pitchKeys.add(key);
            covered.add(Number(record.game_pk));
            pitches.write(project(record, PITCH_COLUMNS));

            if (record.pitch_type && record.pitch_name) {

                pitchTypes.set(record.pitch_type, record.pitch_name);

            }

            const next = records[index + 1];
            const lastOfAtBat = !next || next.game_pk !== record.game_pk || next.at_bat_number !== record.at_bat_number;

            const atBatKey = `${record.game_pk}|${record.at_bat_number}`;

            // A suspended game can split one plate appearance across two days of data.
            if (lastOfAtBat && !atBatKeys.has(atBatKey)) {

                atBatKeys.add(atBatKey);
                plateAppearances.write(project(record, PLATE_APPEARANCE_COLUMNS));

            }

        });

    }

    logRows(`pitches_${season}.csv`, await pitches.close());
    logRows(`plate_appearances_${season}.csv`, await plateAppearances.close());

    const uncovered = games.filter((game) => !covered.has(game.gamePk));

    if (uncovered.length > 0) {

        console.warn(`  WARN ${uncovered.length} ${season} games have no Statcast pitches: ${uncovered.slice(0, 10).map((game) => game.gamePk).join(", ")}`);

    }

}

export const statcastStep: Step = {

    name: "statcast",
    description: "Pitch-by-pitch Statcast data from Baseball Savant, plus plate appearances and pitch types",

    run: async () => {

        const allGames = await loadGames();
        const pitchTypes = new Map<string, string>();

        for (const season of SEASONS) {

            const games = allGames.filter((game) => game.season === season);
            const gameDates = new Set(games.map((game) => game.date));
            const sorted = [...gameDates].sort();
            const dates = datesBetween(sorted[0] ?? `${season}-03-01`, sorted.at(-1) ?? `${season}-11-30`);

            console.log(`  ${season}: ${dates.length} days, ${games.length} games`);

            await download(dates, gameDates);
            await transform(season, dates, games, pitchTypes);

        }

        const rows = [...pitchTypes].sort(([a], [b]) => a.localeCompare(b)).map(([code, name]) => ({ pitch_type: code, name }));

        logRows("pitch_types.csv", await writeCsv(cleanPath("pitch_types.csv"), ["pitch_type", "name"], rows));

    },

};
