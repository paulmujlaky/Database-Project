import { GAME_TYPES, rawPath } from "../config";
import { cachedJson, fetchJson } from "../lib/http";

const API = "https://statsapi.mlb.com/api/v1";
const PEOPLE_BATCH = 150;

export interface ApiTeam {

    id: number;
    abbreviation: string;
    name: string;

    league: { name: string };
    division: { name: string };

}

interface ScheduleSide {

    team: { id: number };
    score?: number;

}

export interface ScheduleGame {

    gamePk: number;
    gameType: string;
    season: string;
    officialDate: string;

    gameNumber: number;
    doubleHeader: string;

    status: { codedGameState: string };
    teams: { home: ScheduleSide; away: ScheduleSide };

}

export interface ApiPerson {

    id: number;
    firstName: string;
    lastName: string;
    useName?: string;
    useLastName?: string;
    birthDate?: string;

    batSide?: { code: string };
    pitchHand?: { code: string };
    primaryPosition?: { abbreviation: string };

}

export async function getTeams(season: number): Promise<ApiTeam[]> {

    const url = `${API}/teams?sportId=1&season=${season}`;
    const body = await cachedJson<{ teams: ApiTeam[] }>(rawPath("mlb", `teams_${season}.json`), url);

    return body.teams;

}

export async function getSchedule(season: number): Promise<ScheduleGame[]> {

    const url = `${API}/schedule?sportId=1&season=${season}&gameType=${GAME_TYPES.join(",")}`;
    const body = await cachedJson<{ dates: { games: ScheduleGame[] }[] }>(rawPath("mlb", `schedule_${season}.json`), url);

    return body.dates.flatMap((date) => date.games);

}

export async function getPeople(ids: number[]): Promise<ApiPerson[]> {

    const people: ApiPerson[] = [];

    for (let start = 0; start < ids.length; start += PEOPLE_BATCH) {

        const batch = ids.slice(start, start + PEOPLE_BATCH);
        const body = await fetchJson<{ people: ApiPerson[] }>(`${API}/people?personIds=${batch.join(",")}`);

        people.push(...body.people);

    }

    return people;

}
