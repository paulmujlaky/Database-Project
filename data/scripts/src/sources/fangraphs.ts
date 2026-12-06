import { rawPath } from "../config";
import { cachedJson } from "../lib/http";

const LEADERS_URL = "https://www.fangraphs.com/api/leaders/major-league/data";

export type LeaderboardStats = "bat" | "pit";

export const LEADERBOARD_STATS: LeaderboardStats[] = ["bat", "pit"];

export interface LeaderboardEntry {

    fangraphsId: number;
    name: string;
    war: number;

}

interface LeaderboardResponse {

    data: { playerid: number; PlayerName: string; WAR: number | null }[];
    totalCount: number;

}

function leaderboardUrl(season: number, stats: LeaderboardStats): string {

    const params = new URLSearchParams({

        stats,
        season: String(season),
        season1: String(season),

        // qual=0 includes unqualified players; ind=0 with team=0 gives one season-total row per traded player.
        qual: "0",
        ind: "0",
        team: "0",

        // An empty postseason flag selects regular-season stats only.
        postseason: "",

        pos: "all",
        lg: "all",
        month: "0",
        rost: "0",
        type: "8",

        pagenum: "1",
        pageitems: "2000000000",

    });

    return `${LEADERS_URL}?${params}`;

}

export async function loadLeaderboard(season: number, stats: LeaderboardStats): Promise<LeaderboardEntry[]> {

    const path = rawPath("fangraphs", `${season}_${stats}.json`);
    const response = await cachedJson<LeaderboardResponse>(path, leaderboardUrl(season, stats));

    if (response.data.length !== response.totalCount) {

        throw new Error(`FanGraphs ${season} ${stats} leaderboard returned ${response.data.length} of ${response.totalCount} rows`);

    }

    return response.data.map((row) => ({

        fangraphsId: row.playerid,
        name: row.PlayerName,
        war: row.WAR ?? 0,

    }));

}
