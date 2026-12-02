import { SEASONS, cleanPath } from "../config";
import { writeCsv } from "../lib/csv";
import { getTeams } from "../sources/mlb";
import { logRows, type Step } from "./step";

const COLUMNS = ["team_id", "abbreviation", "name", "league", "division"];

function initials(name: string): string {

    return name.split(" ").map((word) => word[0]).join("");

}

export const teamsStep: Step = {

    name: "teams",
    description: "MLB teams from the Stats API, as of the latest configured season",

    run: async () => {

        const teams = await getTeams(Math.max(...SEASONS));

        const rows = teams.map((team) => ({

            team_id: team.id,
            abbreviation: team.abbreviation,
            name: team.name,

            league: initials(team.league.name),
            division: team.division.name.split(" ").at(-1),

        }));

        logRows("teams.csv", await writeCsv(cleanPath("teams.csv"), COLUMNS, rows));

    },

};
