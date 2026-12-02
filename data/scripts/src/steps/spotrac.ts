import { SEASONS, cleanPath } from "../config";
import { int, text, type Parser } from "../lib/columns";
import { writeCsv, type Row } from "../lib/csv";
import { nameVariants, normalizeName, surnameKey } from "../lib/names";
import { loadRosters, loadTeams, type RosterEntry, type Team } from "../lib/tables";
import { loadRegister, type RegisterPerson } from "../sources/chadwick";
import { LEAGUE_SLUG, loadSpotracPages, parsePlayerCell, type SpotracPage } from "../sources/spotrac";
import { logRows, type Step } from "./step";

const CONTRACT_COLUMNS = [

    "season",
    "team_id",
    "player_id",
    "spotrac_name",
    "entry",

    "roster_status",
    "note",
    "position",
    "service_years",
    "service_days",
    "minor_options",
    "contract_status",

    "payroll_salary",
    "payroll_salary_adjusted",
    "base_salary",
    "signing_bonus",

];

const PAYROLL_COLUMNS = [

    "season",
    "team_id",
    "avg_age",

    "total_payroll",
    "active_payroll",
    "injured_payroll",
    "retained_payroll",
    "buried_payroll",

];

const SECTIONS: [RegExp, string][] = [

    [/active roster/i, "active"],
    [/injured list/i, "injured"],
    [/personal leave/i, "personal_leave"],
    [/suspended|reserve/i, "suspended"],
    [/dead money/i, "dead_money"],
    [/retained/i, "retained"],
    [/minor$/i, "minor"],

];

// Spotrac's team codes and URL slugs where they differ from the MLB Stats API.
const CODE_ALIASES: Record<string, string> = { ARI: "AZ", CHW: "CWS", OAK: "ATH" };
const SLUG_ALIASES: Record<string, string> = { "oakland-athletics": "athletics" };

const money: Parser = (value) => {

    const trimmed = value.trim();
    const digits = trimmed.replace(/[^0-9]/g, "");

    if (digits === "") {

        return null;

    }

    return trimmed.includes("-") ? -Number(digits) : Number(digits);

};

const optionalText: Parser = (value) => {

    return ["-", "n/a"].includes(value.trim().toLowerCase()) ? null : text(value);

};

function serviceTime(value: string | undefined): [number | null, number | null] {

    const match = (value ?? "").trim().match(/^(\d+)\.(\d+)$/);

    return match ? [Number(match[1]), Number(match[2])] : [null, null];

}

function addTo<K, V>(map: Map<K, Set<V>>, key: K, value: V): void {

    map.set(key, (map.get(key) ?? new Set()).add(value));

}

function slugify(name: string): string {

    return name.toLowerCase().replaceAll(".", "").replace(/\s+/g, "-");

}

class TeamResolver {

    private readonly bySlug: Map<string, number>;
    private readonly byCode: Map<string, number>;

    readonly unknown = new Set<string>();

    constructor(teams: Team[]) {

        this.bySlug = new Map(teams.map((team) => [slugify(team.name), team.id]));
        this.byCode = new Map(teams.map((team) => [team.abbreviation, team.id]));

    }

    fromSlug(slug: string): number | undefined {

        return this.remember(slug, this.bySlug.get(SLUG_ALIASES[slug] ?? slug));

    }

    fromCode(code: string): number | undefined {

        return this.remember(code, this.byCode.get(CODE_ALIASES[code] ?? code));

    }

    private remember(key: string, id: number | undefined): number | undefined {

        if (id === undefined) {

            this.unknown.add(key);

        }

        return id;

    }

}

class PlayerResolver {

    private readonly onTeam = new Map<string, Set<number>>();
    private readonly onTeamBySurname = new Map<string, Set<number>>();
    private readonly byName = new Map<string, RegisterPerson[]>();

    readonly unresolved: string[] = [];

    constructor(register: RegisterPerson[], rosters: RosterEntry[]) {

        const people = new Map(register.map((person) => [person.mlbamId, person]));

        for (const person of register) {

            const name = normalizeName(`${person.firstName} ${person.lastName}`);

            this.byName.set(name, [...(this.byName.get(name) ?? []), person]);

        }

        for (const entry of rosters) {

            const person = people.get(entry.playerId);

            if (!person) {

                continue;

            }

            const fullName = `${person.firstName} ${person.lastName}`;
            const team = `${entry.season}|${entry.teamId}`;

            addTo(this.onTeam, `${team}|${normalizeName(fullName)}`, entry.playerId);
            addTo(this.onTeamBySurname, `${team}|${surnameKey(fullName)}`, entry.playerId);

        }

    }

    // Prefer players who appeared for that team that season; otherwise fall back to a unique name among recently active players.
    resolve(name: string, season: number, teamId: number): number | null {

        const variants = nameVariants(name);

        for (const variant of variants) {

            const ids = this.onTeam.get(`${season}|${teamId}|${variant}`);

            if (ids?.size === 1) {

                return [...ids][0] ?? null;

            }

        }

        // Catches nicknames on the team roster, e.g. Spotrac's "Matthew Boyd" for the register's "Matt Boyd".
        const sameSurname = this.onTeamBySurname.get(`${season}|${teamId}|${surnameKey(name)}`);

        if (sameSurname?.size === 1) {

            return [...sameSurname][0] ?? null;

        }

        for (const variant of variants) {

            const candidates = this.byName.get(variant) ?? [];
            const recent = candidates.filter((person) => (person.lastPlayed ?? 0) >= season - 1);
            const pick = candidates.length === 1 ? candidates : recent;

            if (pick.length === 1) {

                return pick[0]?.mlbamId ?? null;

            }

        }

        this.unresolved.push(`${season} ${teamId} ${name}`);

        return null;

    }

}

function contractRows(page: SpotracPage, teamId: number, players: PlayerResolver): Row[] {

    const rows: Row[] = [];
    const entries = new Map<string, number>();

    for (const table of page.tables) {

        const status = SECTIONS.find(([pattern]) => pattern.test(table.section))?.[1];

        if (!status || table.headers[0] !== "player") {

            continue;

        }

        for (const record of table.rows) {

            const { name, note } = parsePlayerCell(record.player ?? "");

            if (name === "") {

                continue;

            }

            const entry = (entries.get(name) ?? 0) + 1;
            const [serviceYears, serviceDays] = serviceTime(record.exp);

            entries.set(name, entry);

            rows.push({

                season: page.season,
                team_id: teamId,
                player_id: players.resolve(name, page.season, teamId),
                spotrac_name: name,
                entry,

                roster_status: status,
                note,
                position: optionalText(record.pos ?? ""),
                service_years: serviceYears,
                service_days: serviceDays,
                minor_options: int(record["options minor"] ?? ""),
                contract_status: optionalText(record.status ?? ""),

                payroll_salary: money(record["payroll salary"] ?? ""),
                payroll_salary_adjusted: money(record["payroll salary adjusted"] ?? ""),
                base_salary: money(record["base salary"] ?? ""),
                signing_bonus: money(record["signing bonus"] ?? ""),

            });

        }

    }

    return rows;

}

function payrollRows(page: SpotracPage, teams: TeamResolver): Row[] {

    const table = page.tables.find((candidate) => candidate.headers.includes("rank") && candidate.headers.includes("team"));
    const rows: Row[] = [];

    for (const record of table?.rows ?? []) {

        if (!/^\d+$/.test(record.rank ?? "")) {

            continue;

        }

        const teamId = teams.fromCode((record.team ?? "").split(/\s+/)[0] ?? "");

        if (teamId === undefined) {

            continue;

        }

        rows.push({

            season: page.season,
            team_id: teamId,
            avg_age: Number(record["avg age team"]) || null,

            total_payroll: money(record["total payroll allocations"] ?? ""),
            active_payroll: money(record["active 26-man"] ?? ""),
            injured_payroll: money(record.injured ?? ""),
            retained_payroll: money(record.retained ?? ""),
            buried_payroll: money(record.buried ?? ""),

        });

    }

    return rows;

}

export const spotracStep: Step = {

    name: "spotrac",
    description: "Player contracts and team payrolls from hand-saved Spotrac pages in data/spotrac/raw",

    run: async () => {

        const pages = (await loadSpotracPages()).filter((page) => SEASONS.includes(page.season));
        const teams = new TeamResolver(await loadTeams());
        const players = new PlayerResolver(await loadRegister(), await loadRosters());

        const contracts: Row[] = [];
        const payrolls: Row[] = [];

        for (const page of pages) {

            if (page.slug === LEAGUE_SLUG) {

                payrolls.push(...payrollRows(page, teams));
                continue;

            }

            const teamId = teams.fromSlug(page.slug);

            if (teamId !== undefined) {

                contracts.push(...contractRows(page, teamId, players));

            }

        }

        const missingSeasons = SEASONS.filter((season) => !pages.some((page) => page.season === season));

        if (missingSeasons.length > 0) {

            console.warn(`  WARN no Spotrac pages for ${missingSeasons.join(", ")}`);

        }

        if (teams.unknown.size > 0) {

            console.warn(`  WARN unknown Spotrac teams: ${[...teams.unknown].join(", ")}`);

        }

        if (players.unresolved.length > 0) {

            console.warn(`  WARN ${players.unresolved.length} contract rows without an MLB player id, e.g. ${players.unresolved.slice(0, 8).join("; ")}`);

        }

        logRows("contracts.csv", await writeCsv(cleanPath("contracts.csv"), CONTRACT_COLUMNS, contracts));
        logRows("team_payrolls.csv", await writeCsv(cleanPath("team_payrolls.csv"), PAYROLL_COLUMNS, payrolls));

    },

};
