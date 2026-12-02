import { rawPath } from "../config";
import { parseCsvRecords } from "../lib/csv";
import { cachedText } from "../lib/http";

const REGISTER_URL = "https://raw.githubusercontent.com/chadwickbureau/register/master/data";
const SHARDS = "0123456789abcdef".split("");

export interface RegisterPerson {

    mlbamId: number;
    retroId: string | null;
    bbrefId: string | null;
    fangraphsId: string | null;

    firstName: string;
    lastName: string;
    lastPlayed: number | null;

}

function optional(value: string | undefined): string | null {

    return value && value.trim() !== "" ? value.trim() : null;

}

export async function loadRegister(): Promise<RegisterPerson[]> {

    const people: RegisterPerson[] = [];

    for (const shard of SHARDS) {

        const file = `people-${shard}.csv`;
        const records = parseCsvRecords(await cachedText(rawPath("chadwick", file), `${REGISTER_URL}/${file}`));

        for (const record of records) {

            const mlbamId = Number(record.key_mlbam);

            if (!record.key_mlbam || !Number.isInteger(mlbamId)) {

                continue;

            }

            people.push({

                mlbamId,
                retroId: optional(record.key_retro),
                bbrefId: optional(record.key_bbref),
                fangraphsId: optional(record.key_fangraphs),

                firstName: record.name_first ?? "",
                lastName: record.name_last ?? "",
                lastPlayed: Number(record.pro_played_last) || null,

            });

        }

    }

    return people;

}
