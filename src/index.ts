import { DayOne } from "./days/day-one.ts";

function parseArgs(): { day: number, part: 1 | 2, example: boolean } {
  let day: number | undefined;
  let part: 1 | 2 | undefined;
  let exmaple: boolean = false;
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

  if (args.length > 2 && args[2] === "true") {
    exmaple = true;
  }

  if (errors.length) {
    throw new Error(errors.map((err) => `\n\t${err.message}`).join());
  }

  return { day: day!, part: part!, example: exmaple };
}

async function main() {
  const { day, part, example } = parseArgs();

  switch (day) {
    case 1: {
      const d = new DayOne();
      console.warn(`The answer to day ${day} part ${part} is ${part === 1 ? d.partOne(example) : d.partTwo(example)}`);
    }
  }
}

main().catch((err) => {
  console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
})