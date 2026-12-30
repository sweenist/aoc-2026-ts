import "./extensions/array-extensions.ts";
import {
  DayOne,
  DayTwo,
  DayThree,
  DayFour,
  DayFive,
  DaySix,
  DaySeven,
  DayEight,
  DayNine,
  DayTen,
  DayEleven,
  DayFourteen
} from "./days/index.ts";
import type { Example } from "./types.ts";
import { log } from "./utils.ts";
import { DayTwelve } from "./days/day-twelve.ts";

const solutions = [
  { day: 1, solver: () => new DayOne() },
  { day: 2, solver: () => new DayTwo() },
  { day: 3, solver: () => new DayThree() },
  { day: 4, solver: () => new DayFour() },
  { day: 5, solver: () => new DayFive() },
  { day: 6, solver: () => new DaySix() },
  { day: 7, solver: () => new DaySeven() },
  { day: 8, solver: () => new DayEight() },
  { day: 9, solver: () => new DayNine() },
  { day: 10, solver: () => new DayTen() },
  { day: 11, solver: () => new DayEleven() },
  { day: 12, solver: () => new DayTwelve() },
  { day: 14, solver: () => new DayFourteen() },
];

function parseArgs(): { day: number, part: 1 | 2, example: Example } {
  let day: number | undefined;
  let part: 1 | 2 | undefined;
  let example: Example = false;
  const errors: Error[] = []

  const args = process.argv.slice(2);
  if (Number.isNaN(args[0]) || Number(args[0]) < 1 || Number(args[0]) > 14) {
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

  if (args.length > 2) {
    if (args[2] === "true") {
      example = true;
    } else if (Number.isInteger(Number(args[2]))) {
      example = Number(args[2]);
    }
  }

  if (errors.length) {
    throw new Error(errors.map((err) => `\n\t${err.message}`).join());
  }

  return { day: day!, part: part!, example: example };
}

async function main() {
  const { day, part, example } = parseArgs();

  const daySolver = solutions.find((s) => s.day === day)?.solver();

  if (!daySolver) {
    log.error(`Day ${day} solver not implemented or imported...`)
    return;
  }
  return daySolver.printAnswer(day, part, example);
}

main().catch((err) => {
  log.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
})