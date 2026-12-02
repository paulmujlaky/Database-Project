import { cleanPath } from "../config";
import { readCleanCsv } from "./csv";

export interface Game {

    gamePk: number;
    date: string;
    season: number;
    doubleheaderGame: number;

    homeTeamId: number;
    awayTeamId: number;

}

export interface Team {

    id: number;
    abbreviation: string;
    name: string;

}

export interface RosterEntry {

    playerId: number;
    teamId: number;
    season: number;

}

export async function loadTeams(): Promise<Team[]> {

    const records = await readCleanCsv(cleanPath("teams.csv"));

    return records.map((record) => ({

        id: Number(record.team_id),
        abbreviation: record.abbreviation ?? "",
        name: record.name ?? "",

    }));

}

export async function loadGames(): Promise<Game[]> {

    const records = await readCleanCsv(cleanPath("games.csv"));

    return records.map((record) => ({

        gamePk: Number(record.game_pk),
        date: record.game_date ?? "",
        season: Number(record.season),
        doubleheaderGame: Number(record.doubleheader_game),

        homeTeamId: Number(record.home_team_id),
        awayTeamId: Number(record.away_team_id),

    }));

}

export async function loadRosters(): Promise<RosterEntry[]> {

    const records = await readCleanCsv(cleanPath("rosters.csv"));

    return records.map((record) => ({

        playerId: Number(record.player_id),
        teamId: Number(record.team_id),
        season: Number(record.season),

    }));

}
