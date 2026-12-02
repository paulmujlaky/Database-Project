import { SEASONS, cleanPath } from "../config";
import { column, columnNames, int, project, type Column, type Parser } from "../lib/columns";
import { writeCsv, type Row, type SourceRecord } from "../lib/csv";
import { loadGames, type Game } from "../lib/tables";
import { loadRegister } from "../sources/chadwick";
import { loadRetrosheetSeason, retroTeamId } from "../sources/retrosheet";
import { logRows, type Step } from "./step";

const INNINGS = 28;

const flag: Parser = (value) => value.trim() === "1";

const KEY_COLUMNS = ["game_pk", "player_id", "team_id"];

const BATTING_COLUMNS: Column[] = [

    column("batting_order", int, "b_lp"),
    column("batting_sequence", int, "b_seq"),

    column("pa", int, "b_pa"),
    column("ab", int, "b_ab"),
    column("r", int, "b_r"),
    column("h", int, "b_h"),
    column("doubles", int, "b_d"),
    column("triples", int, "b_t"),
    column("hr", int, "b_hr"),
    column("rbi", int, "b_rbi"),
    column("sh", int, "b_sh"),
    column("sf", int, "b_sf"),
    column("hbp", int, "b_hbp"),
    column("bb", int, "b_w"),
    column("ibb", int, "b_iw"),
    column("so", int, "b_k"),
    column("sb", int, "b_sb"),
    column("cs", int, "b_cs"),
    column("gdp", int, "b_gdp"),

];

const PITCHING_COLUMNS: Column[] = [

    column("pitching_sequence", int, "p_seq"),

    column("outs_recorded", int, "p_ipouts"),
    column("batters_faced", int, "p_bfp"),
    column("h", int, "p_h"),
    column("doubles", int, "p_d"),
    column("triples", int, "p_t"),
    column("hr", int, "p_hr"),
    column("r", int, "p_r"),
    column("er", int, "p_er"),
    column("bb", int, "p_w"),
    column("ibb", int, "p_iw"),
    column("so", int, "p_k"),
    column("hbp", int, "p_hbp"),
    column("wild_pitches", int, "p_wp"),
    column("balks", int, "p_bk"),

    column("started", flag, "p_gs"),
    column("finished", flag, "p_gf"),
    column("complete_game", flag, "p_cg"),
    column("win", flag, "wp"),
    column("loss", flag, "lp"),
    column("save", flag, "save"),

];

const TEAM_TOTAL_COLUMNS: Column[] = [

    column("runs", int, "b_r"),
    column("hits", int, "b_h"),
    column("errors", int, "d_e"),
    column("left_on_base", int, "lob"),

];

class GameMatcher {

    private readonly exact = new Map<string, number>();
    private readonly byDay = new Map<string, number[]>();

    constructor(games: Game[]) {

        for (const game of games) {

            const day = `${game.date}|${game.homeTeamId}`;

            this.exact.set(`${day}|${game.doubleheaderGame}`, game.gamePk);
            this.byDay.set(day, [...(this.byDay.get(day) ?? []), game.gamePk]);

        }

    }

    // Retrosheet game ids are home team code + yyyymmdd + doubleheader number, e.g. NYA202404010.
    match(gid: string): number | undefined {

        const day = `${gid.slice(3, 7)}-${gid.slice(7, 9)}-${gid.slice(9, 11)}|${retroTeamId(gid.slice(0, 3))}`;
        const candidates = this.byDay.get(day) ?? [];

        return this.exact.get(`${day}|${Number(gid.slice(11))}`) ?? (candidates.length === 1 ? candidates[0] : undefined);

    }

}

class Misses {

    private readonly counts = new Map<string, Set<string>>();

    add(kind: string, value: string): void {

        this.counts.set(kind, (this.counts.get(kind) ?? new Set()).add(value));

    }

    report(): void {

        for (const [kind, values] of this.counts) {

            console.warn(`  WARN ${values.size} unmatched ${kind}: ${[...values].slice(0, 10).join(", ")}`);

        }

    }

}

export const retrosheetStep: Step = {

    name: "retrosheet",
    description: "Player-game batting/pitching lines, line scores, team game totals and rosters from Retrosheet",

    run: async () => {

        const games = await loadGames();
        const seasons = new Map(games.map((game) => [game.gamePk, game.season]));
        const matcher = new GameMatcher(games);

        const register = await loadRegister();
        const retroToMlb = new Map(register.filter((person) => person.retroId).map((person) => [person.retroId, person.mlbamId]));

        const misses = new Misses();

        const batting: Row[] = [];
        const pitching: Row[] = [];
        const lineScores: Row[] = [];
        const teamTotals: Row[] = [];
        const rosters = new Map<string, Row>();

        const resolve = (record: SourceRecord) => {

            const gamePk = matcher.match(record.gid ?? "");
            const teamId = retroTeamId(record.team ?? "");

            if (gamePk === undefined || teamId === undefined) {

                // All-Star and exhibition games are expected to fall out here.
                misses.add("games", record.gid ?? "");
                return undefined;

            }

            return { game_pk: gamePk, team_id: teamId };

        };

        const playerLine = (record: SourceRecord, columns: Column[]): Row | undefined => {

            const keys = resolve(record);
            const playerId = retroToMlb.get(record.id ?? "");

            if (!keys) {

                return undefined;

            }

            if (playerId === undefined) {

                misses.add("players", record.id ?? "");
                return undefined;

            }

            const season = seasons.get(keys.game_pk);

            rosters.set(`${playerId}|${keys.team_id}|${season}`, { player_id: playerId, team_id: keys.team_id, season });

            return { ...keys, player_id: playerId, ...project(record, columns) };

        };

        for (const season of SEASONS) {

            const data = await loadRetrosheetSeason(season);

            for (const record of data.batting) {

                const row = playerLine(record, BATTING_COLUMNS);

                if (row) {

                    batting.push(row);

                }

            }

            for (const record of data.pitching) {

                const row = playerLine(record, PITCHING_COLUMNS);

                if (row) {

                    pitching.push(row);

                }

            }

            for (const record of data.teamstats) {

                const keys = resolve(record);

                if (!keys) {

                    continue;

                }

                teamTotals.push({ ...keys, ...project(record, TEAM_TOTAL_COLUMNS) });

                for (let inning = 1; inning <= INNINGS; inning++) {

                    const runs = int(record[`inn${inning}`] ?? "");

                    if (runs !== null) {

                        lineScores.push({ ...keys, inning, runs });

                    }

                }

            }

            console.log(`  ${season}: ${data.batting.length} batting, ${data.pitching.length} pitching, ${data.teamstats.length} team lines read`);

        }

        misses.report();

        const rosterRows = [...rosters.values()].sort((a, b) => {

            return Number(a.season) - Number(b.season) || Number(a.team_id) - Number(b.team_id) || Number(a.player_id) - Number(b.player_id);

        });

        logRows("batting_game.csv", await writeCsv(cleanPath("batting_game.csv"), [...KEY_COLUMNS, ...columnNames(BATTING_COLUMNS)], batting));
        logRows("pitching_game.csv", await writeCsv(cleanPath("pitching_game.csv"), [...KEY_COLUMNS, ...columnNames(PITCHING_COLUMNS)], pitching));
        logRows("line_scores.csv", await writeCsv(cleanPath("line_scores.csv"), ["game_pk", "team_id", "inning", "runs"], lineScores));
        logRows("team_game_totals.csv", await writeCsv(cleanPath("team_game_totals.csv"), ["game_pk", "team_id", ...columnNames(TEAM_TOTAL_COLUMNS)], teamTotals));
        logRows("rosters.csv", await writeCsv(cleanPath("rosters.csv"), ["player_id", "team_id", "season"], rosterRows));

    },

};
