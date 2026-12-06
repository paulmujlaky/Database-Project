import { gamesStep } from "./steps/games";
import { playersStep } from "./steps/players";
import { retrosheetStep } from "./steps/retrosheet";
import { spotracStep } from "./steps/spotrac";
import { statcastStep } from "./steps/statcast";
import type { Step } from "./steps/step";
import { teamsStep } from "./steps/teams";
import { validateStep } from "./steps/validate";
import { warStep } from "./steps/war";

// Order matters: each step reads the CSVs written by the steps before it.
const STEPS: Step[] = [teamsStep, gamesStep, statcastStep, retrosheetStep, spotracStep, playersStep, warStep, validateStep];

function selectSteps(names: string[]): Step[] {

    if (names.length === 0) {

        return STEPS;

    }

    return names.map((name) => {

        const step = STEPS.find((candidate) => candidate.name === name);

        if (!step) {

            const known = STEPS.map((candidate) => `  ${candidate.name.padEnd(12)}${candidate.description}`).join("\n");

            throw new Error(`unknown step "${name}"; available steps:\n${known}`);

        }

        return step;

    });

}

for (const step of selectSteps(Bun.argv.slice(2))) {

    const started = performance.now();

    console.log(`\n== ${step.name}`);

    await step.run();

    console.log(`== ${step.name} finished in ${((performance.now() - started) / 1000).toFixed(1)}s`);

}
