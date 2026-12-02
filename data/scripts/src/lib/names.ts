const ACCENTS = /[̀-ͯ]/g;
const PUNCTUATION = /[.'’]/g;
const SUFFIXES = /\b(jr|sr|ii|iii|iv)\b/g;

// Merges initials so "A. J.", "A.J." and "AJ" all compare equal.
function joinInitials(tokens: string[]): string[] {

    const firstWord = tokens.findIndex((token) => token.length > 1);
    const initials = firstWord === -1 ? tokens.length : firstWord;

    return initials > 1 ? [tokens.slice(0, initials).join(""), ...tokens.slice(initials)] : tokens;

}

export function normalizeName(name: string): string {

    const cleaned = name
        .normalize("NFD")
        .replace(ACCENTS, "")
        .toLowerCase()
        .replace(PUNCTUATION, " ")
        .replaceAll("-", " ")
        .replace(SUFFIXES, " ")
        .trim();

    return joinInitials(cleaned.split(/\s+/)).join(" ");

}

export function nameVariants(name: string): string[] {

    const tokens = normalizeName(name).split(" ");
    const [first, ...rest] = tokens;
    const withoutMiddleInitials = tokens.filter((token, index) => index === 0 || index === tokens.length - 1 || token.length > 1);

    return [...new Set([tokens.join(" "), withoutMiddleInitials.join(" "), [...rest, first].join(" ")])];

}

export function surnameKey(name: string): string {

    const tokens = normalizeName(name).split(" ");

    return `${tokens.at(-1)}|${tokens[0]?.[0] ?? ""}`;

}
