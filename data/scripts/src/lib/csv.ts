import type { FileSink } from "bun";
import { mkdir, rm } from "node:fs/promises";
import { dirname } from "node:path";

export type Cell = string | number | boolean | null | undefined;

export type Row = Record<string, Cell>;

export type SourceRecord = Record<string, string>;

export type CleanRecord = Record<string, string | null>;

// MySQL LOAD DATA reads an unquoted \N as NULL and treats backslash as its escape character.
const MYSQL_NULL = "\\N";

const NEEDS_QUOTES = /[",\n\r]/;
const DELIMITERS = /[,\r\n]/g;

export function parseCsv(text: string): string[][] {

    const rows: string[][] = [];
    const length = text.length;

    let row: string[] = [];
    let index = text.charCodeAt(0) === 0xfeff ? 1 : 0;

    while (index < length) {

        const [value, next] = readField(text, index);

        row.push(value);
        index = next;

        if (text[index] === ",") {

            index++;

            if (index === length) {

                row.push("");

            }

            continue;

        }

        if (row.length > 1 || row[0] !== "") {

            rows.push(row);

        }

        row = [];
        index += text[index] === "\r" && text[index + 1] === "\n" ? 2 : 1;

    }

    if (row.length > 0) {

        rows.push(row);

    }

    return rows;

}

function readField(text: string, start: number): [string, number] {

    if (text[start] !== '"') {

        DELIMITERS.lastIndex = start;

        const match = DELIMITERS.exec(text);
        const end = match ? match.index : text.length;

        return [text.slice(start, end), end];

    }

    let value = "";
    let index = start + 1;

    while (true) {

        const close = text.indexOf('"', index);

        if (close === -1) {

            return [value + text.slice(index), text.length];

        }

        value += text.slice(index, close);

        if (text[close + 1] !== '"') {

            return [value, close + 1];

        }

        value += '"';
        index = close + 2;

    }

}

export function toRecords(rows: string[][]): SourceRecord[] {

    const [header, ...body] = rows;

    if (!header) {

        return [];

    }

    return body.map((values) => {

        const record: SourceRecord = {};

        header.forEach((column, index) => {

            record[column] = values[index] ?? "";

        });

        return record;

    });

}

export function parseCsvRecords(text: string): SourceRecord[] {

    return toRecords(parseCsv(text));

}

export async function readCleanCsv(path: string): Promise<CleanRecord[]> {

    const records = parseCsvRecords(await Bun.file(path).text());

    return records.map((record) => {

        const clean: CleanRecord = {};

        for (const [column, value] of Object.entries(record)) {

            clean[column] = value === MYSQL_NULL ? null : value.replaceAll("\\\\", "\\");

        }

        return clean;

    });

}

export function formatCell(value: Cell): string {

    if (value === null || value === undefined || value === "") {

        return MYSQL_NULL;

    }

    if (typeof value === "boolean") {

        return value ? "1" : "0";

    }

    if (typeof value === "number") {

        return Number.isFinite(value) ? String(value) : MYSQL_NULL;

    }

    const escaped = value.replaceAll("\\", "\\\\");

    return NEEDS_QUOTES.test(escaped) ? `"${escaped.replaceAll('"', '""')}"` : escaped;

}

export class CsvWriter {

    private readonly sink: FileSink;
    private readonly columns: string[];

    count = 0;

    private constructor(path: string, columns: string[]) {

        this.columns = columns;
        this.sink = Bun.file(path).writer();
        this.sink.write(`${columns.join(",")}\n`);

    }

    static async open(path: string, columns: string[]): Promise<CsvWriter> {

        await mkdir(dirname(path), { recursive: true });

        // Bun's FileSink writes over an existing file without truncating it.
        await rm(path, { force: true });

        return new CsvWriter(path, columns);

    }

    write(row: Row): void {

        this.sink.write(`${this.columns.map((column) => formatCell(row[column])).join(",")}\n`);
        this.count++;

    }

    async close(): Promise<number> {

        await this.sink.end();

        return this.count;

    }

}

export async function writeCsv(path: string, columns: string[], rows: Iterable<Row>): Promise<number> {

    const writer = await CsvWriter.open(path, columns);

    for (const row of rows) {

        writer.write(row);

    }

    return writer.close();

}
