import { SEASONS, cleanPath } from "../config";
import { readCleanCsv, type CleanRecord } from "../lib/csv";
import type { Step } from "./step";

type Key = (record: CleanRecord) => string;

const SAMPLES = 5;

const STAT_COLUMNS = {

    batting: ["pa", "ab", "r", "h", "doubles", "triples", "hr", "rbi", "sh", "sf", "hbp", "bb", "ibb", "so", "sb", "cs", "gdp"],
    pitching: ["outs_recorded", "batters_faced", "h", "doubles", "triples", "hr", "r", "er", "bb", "ibb", "so", "hbp", "wild_pitches", "balks"],

};

class Report {

    failures = 0;

    check(label: string, bad: string[]): void {

        if (bad.length === 0) {

            console.log(`  ok    ${label}`);
            return;

        }

        this.failures++;
        console.log(`  FAIL  ${label}: ${bad.length.toLocaleString()} rows, e.g. ${bad.slice(0, SAMPLES).join(" ; ")}`);

    }

    unique(table: string, records: CleanRecord[], columns: string[]): void {

        const seen = new Set<string>();
        const duplicates: string[] = [];

        for (const record of records) {

            const key = columns.map((column) => record[column]).join("|");

            if (seen.has(key)) {

                duplicates.push(key);

            }

            seen.add(key);

        }

        this.check(`${table} unique (${columns.join(", ")})`, duplicates);

    }

    foreign(table: string, records: CleanRecord[], column: string, target: string, keys: Set<string>): void {

        const bad = records.map((record) => record[column]).filter((value): value is string => value !== null && value !== undefined && !keys.has(value));

        this.check(`${table}.${column} -> ${target}`, bad);

    }

    rule(label: string, records: CleanRecord[], valid: (record: CleanRecord) => boolean, describe: Key): void {

        this.check(label, records.filter((record) => !valid(record)).map(describe));

    }

}

function keySet(records: CleanRecord[], column: string): Set<string> {

    return new Set(records.map((record) => record[column] ?? ""));

}

function num(value: string | null | undefined): number {

    return value === null || value === undefined ? 0 : Number(value);

}

async function load(file: string): Promise<CleanRecord[]> {

    const path = cleanPath(file);

    return (await Bun.file(path).exists()) ? readCleanCsv(path) : [];

}

export const validateStep: Step = {

    name: "validate",
    description: "Checks keys, foreign keys and business rules across every generated CSV",

    run: async () => {

        const report = new Report();

        const teams = await load("teams.csv");
        const games = await load("games.csv");
        const players = await load("players.csv");
        const idMap = await load("player_id_map.csv");
        const rosters = await load("rosters.csv");
        const pitchTypes = await load("pitch_types.csv");
        const batting = await load("batting_game.csv");
        const pitching = await load("pitching_game.csv");
        const lineScores = await load("line_scores.csv");
        const teamTotals = await load("team_game_totals.csv");
        const contracts = await load("contracts.csv");
        const payrolls = await load("team_payrolls.csv");
        const war = await load("player_war.csv");

        const teamIds = keySet(teams, "team_id");
        const gamePks = keySet(games, "game_pk");
        const playerIds = keySet(players, "player_id");
        const pitchTypeCodes = keySet(pitchTypes, "pitch_type");

        report.unique("teams", teams, ["team_id"]);
        report.unique("games", games, ["game_pk"]);
        report.foreign("games", games, "home_team_id", "teams", teamIds);
        report.foreign("games", games, "away_team_id", "teams", teamIds);
        report.rule("games involve two different teams", games, (game) => game.home_team_id !== game.away_team_id, (game) => game.game_pk ?? "");
        report.rule("games have non-negative scores", games, (game) => num(game.home_score) >= 0 && num(game.away_score) >= 0, (game) => game.game_pk ?? "");

        report.unique("players", players, ["player_id"]);
        report.rule("players have valid bats/throws", players, (player) => ["L", "R", "S"].includes(player.bats ?? "") && ["L", "R", "S"].includes(player.throws ?? ""), (player) => player.player_id ?? "");
        report.unique("player_id_map", idMap, ["player_id"]);
        report.unique("player_id_map", idMap.filter((entry) => entry.retro_id), ["retro_id"]);
        report.foreign("player_id_map", idMap, "player_id", "players", playerIds);

        report.unique("rosters", rosters, ["player_id", "team_id", "season"]);
        report.foreign("rosters", rosters, "player_id", "players", playerIds);
        report.foreign("rosters", rosters, "team_id", "teams", teamIds);

        report.unique("pitch_types", pitchTypes, ["pitch_type"]);

        for (const season of SEASONS) {

            const plateAppearances = await load(`plate_appearances_${season}.csv`);
            const atBats = new Set(plateAppearances.map((record) => `${record.game_pk}|${record.at_bat_number}`));

            report.unique(`plate_appearances_${season}`, plateAppearances, ["game_pk", "at_bat_number"]);
            report.foreign(`plate_appearances_${season}`, plateAppearances, "game_pk", "games", gamePks);
            report.foreign(`plate_appearances_${season}`, plateAppearances, "batter_id", "players", playerIds);
            report.foreign(`plate_appearances_${season}`, plateAppearances, "pitcher_id", "players", playerIds);

            const pitches = await load(`pitches_${season}.csv`);

            report.unique(`pitches_${season}`, pitches, ["game_pk", "at_bat_number", "pitch_number"]);
            report.rule(`pitches_${season} belong to a plate appearance`, pitches, (pitch) => atBats.has(`${pitch.game_pk}|${pitch.at_bat_number}`), (pitch) => `${pitch.game_pk}|${pitch.at_bat_number}`);
            report.foreign(`pitches_${season}`, pitches, "pitch_type", "pitch_types", pitchTypeCodes);
            report.rule(`pitches_${season} have a valid count`, pitches, (pitch) => num(pitch.balls) <= 3 && num(pitch.strikes) <= 2 && num(pitch.balls) >= 0 && num(pitch.strikes) >= 0, (pitch) => `${pitch.game_pk}|${pitch.at_bat_number}|${pitch.pitch_number}`);

        }

        for (const [table, records, stats] of [["batting_game", batting, STAT_COLUMNS.batting], ["pitching_game", pitching, STAT_COLUMNS.pitching]] as const) {

            // A player traded during a suspended game can appear for both teams (Danny Jansen, game 746942).
            report.unique(table, records, ["game_pk", "player_id", "team_id"]);
            report.foreign(table, records, "game_pk", "games", gamePks);
            report.foreign(table, records, "player_id", "players", playerIds);
            report.foreign(table, records, "team_id", "teams", teamIds);
            report.rule(`${table} stats are non-negative`, records, (record) => stats.every((column) => num(record[column]) >= 0), (record) => `${record.game_pk}|${record.player_id}`);

        }

        report.rule("batting_game hits do not exceed at-bats", batting, (record) => num(record.h) <= num(record.ab), (record) => `${record.game_pk}|${record.player_id}`);

        const scores = new Map<string, number>();

        for (const game of games) {

            scores.set(`${game.game_pk}|${game.home_team_id}`, num(game.home_score));
            scores.set(`${game.game_pk}|${game.away_team_id}`, num(game.away_score));

        }

        const inningRuns = new Map<string, number>();

        for (const line of lineScores) {

            const key = `${line.game_pk}|${line.team_id}`;

            inningRuns.set(key, (inningRuns.get(key) ?? 0) + num(line.runs));

        }

        report.unique("line_scores", lineScores, ["game_pk", "team_id", "inning"]);
        report.unique("team_game_totals", teamTotals, ["game_pk", "team_id"]);
        report.rule("team_game_totals runs match the MLB final score", teamTotals, (total) => scores.get(`${total.game_pk}|${total.team_id}`) === num(total.runs), (total) => `${total.game_pk}|${total.team_id}`);
        report.rule("line_scores add up to team_game_totals runs", teamTotals, (total) => inningRuns.get(`${total.game_pk}|${total.team_id}`) === num(total.runs), (total) => `${total.game_pk}|${total.team_id}`);
        const totalled = keySet(teamTotals, "game_pk");

        report.rule("every game has Retrosheet team totals", games, (game) => totalled.has(game.game_pk ?? ""), (game) => game.game_pk ?? "");

        report.unique("contracts", contracts, ["season", "team_id", "spotrac_name", "entry"]);
        report.foreign("contracts", contracts, "team_id", "teams", teamIds);
        report.foreign("contracts", contracts, "player_id", "players", playerIds);
        report.unique("team_payrolls", payrolls, ["season", "team_id"]);
        report.foreign("team_payrolls", payrolls, "team_id", "teams", teamIds);

        report.unique("player_war", war, ["player_id", "season"]);
        report.foreign("player_war", war, "player_id", "players", playerIds);

        console.log(report.failures === 0 ? "\n  all checks passed" : `\n  ${report.failures} checks failed`);

        if (report.failures > 0) {

            process.exitCode = 1;

        }

    },

};
