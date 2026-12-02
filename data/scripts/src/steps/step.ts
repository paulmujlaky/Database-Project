export interface Step {

    name: string;
    description: string;
    run: () => Promise<void>;

}

export function logRows(file: string, count: number): void {

    console.log(`  ${file}: ${count.toLocaleString()} rows`);

}
