import type { Cell, Row, SourceRecord } from "./csv";

export type Parser = (value: string) => Cell;

export interface Column {

    name: string;
    source: string;
    parse: Parser;

}

export const int: Parser = (value) => {

    const trimmed = value.trim();

    if (trimmed === "") {

        return null;

    }

    const number = Number(trimmed);

    return Number.isInteger(number) ? number : null;

};

export function float(digits: number): Parser {

    return (value) => {

        const trimmed = value.trim();

        if (trimmed === "") {

            return null;

        }

        const number = Number(trimmed);

        return Number.isFinite(number) ? Number(number.toFixed(digits)) : null;

    };

}

export const text: Parser = (value) => {

    const trimmed = value.trim();

    return trimmed === "" ? null : trimmed;

};

export function column(name: string, parse: Parser, source = name): Column {

    return { name, source, parse };

}

export function columnNames(columns: Column[]): string[] {

    return columns.map((entry) => entry.name);

}

export function project(record: SourceRecord, columns: Column[]): Row {

    const row: Row = {};

    for (const entry of columns) {

        row[entry.name] = entry.parse(record[entry.source] ?? "");

    }

    return row;

}
