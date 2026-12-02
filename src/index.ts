import { DayOne } from "./days/day-one.js";

function parseArgs() {
    let day: number | undefined;
    let part: 1 | 2;
    const errors: Error[] = []

    const args = process.argv.slice(2);
    if (Number.isNaN(args[0]) || Number(args[0]) < 1 || Number(args[0]) > 12) {
        errors.push(new Error('Day: argument must be a number from 1-12'))
    } else {
        day = Number(args[0]);
    }

    if (args[1] === "1") {
        part = 1;
    } else if (args[1] === "2") {
        part = 2
    } else {
        errors.push(new Error('Part: argument must be either "1" or "2".'));
    }

    if (errors.length) {
        throw new Error(errors.map((err) => `\n\t${err.message}`).join());
    }
}

async function main() {
    parseArgs()
}

main().catch((err) => {
    console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
})