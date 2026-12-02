import { GAME_TYPES, SEASONS, cleanPath } from "../config";
import { writeCsv, type Row } from "../lib/csv";
import { loadTeams } from "../lib/tables";
import { getSchedule } from "../sources/mlb";
import { logRows, type Step } from "./step";

const COLUMNS = [

    "game_pk",
    "game_date",
    "season",
    "game_type",
    "doubleheader_game",
    "home_team_id",
    "away_team_id",
    "home_score",
    "away_score",

];

const FINAL = "F";

export const gamesStep: Step = {

    name: "games",
    description: "Completed regular season and postseason games from the MLB schedule",

    run: async () => {

        const teamIds = new Set((await loadTeams()).map((team) => team.id));
        const games = new Map<number, Row>();

        for (const season of SEASONS) {

            for (const game of await getSchedule(season)) {

                const home = game.teams.home;
                const away = game.teams.away;

                const playable = game.status.codedGameState === FINAL && GAME_TYPES.includes(game.gameType);

                if (!playable || !teamIds.has(home.team.id) || !teamIds.has(away.team.id) || games.has(game.gamePk)) {

                    continue;

                }

                games.set(game.gamePk, {

                    game_pk: game.gamePk,
                    game_date: game.officialDate,
                    season: Number(game.season),
                    game_type: game.gameType,
                    doubleheader_game: game.doubleHeader === "N" ? 0 : game.gameNumber,

                    home_team_id: home.team.id,
                    away_team_id: away.team.id,
                    home_score: home.score,
                    away_score: away.score,

                });

            }

        }

        const rows = [...games.values()].sort((a, b) => {

            return String(a.game_date).localeCompare(String(b.game_date)) || Number(a.game_pk) - Number(b.game_pk);

        });

        logRows("games.csv", await writeCsv(cleanPath("games.csv"), COLUMNS, rows));

    },

};
