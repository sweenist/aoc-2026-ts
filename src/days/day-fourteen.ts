import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example } from '../types.ts';

type ElfDateTime =
  `${number}*${number}*${number}@${number}|${number}|${number} NP`

const parseElfSeconds = (elfDateTime: ElfDateTime): number => {
  const elfGex = /^(?<year>\d{4})\*(?<month>\d{2})\*(?<day>\d{2})@(?<hour>\d{2})\|(?<minute>\d{2})\|(?<second>\d{2})/;
  const milliseconds = 1000;
  let fromMatch = elfGex.exec(elfDateTime);
  if (fromMatch?.groups) {
    let { year, month, day, hour, minute, second } = fromMatch.groups;
    return Date.UTC(
      Number(year),
      Number(month) - 1,
      Number(day),
      Number(hour),
      Number(minute),
      Number(second)
    ) / milliseconds;
  }
  throw new Error(`Unable to parse ${elfDateTime}`)
}

export class DayFourteen extends AbstractDay {

  override partOne(example: Example): Answer {
    console.info(this.advent('[1++][2-][3+][<]'));
    // "3144"

    console.info(this.advent('[9+][0-][4][<]'));
    // "0944"

    console.info(this.advent('[1+][2-]'));
    // null
    return 0;
  }

  override partTwo(example: Example): Answer {
    return 0;
  }

  advent(code: string) {
    const regex = /\[(<?|(\d)([+-]*))\]/;
    const codeOutput: number[] = [];
    let match;
    while ((match = regex.exec(code)) !== null) {
      code = code.substring(match[0].length);
      if (match[1] === '<') {
        const next = codeOutput.length > 0 ? codeOutput[codeOutput.length - 1] : 0;
        codeOutput.push(next);
      }
      else {
        let next = Number(match[2]);
        const increment = match[3].split('').reduce((prev, curr) => {
          if (curr === '+')
            prev++;
          else if (curr === '-')
            prev--;
          return prev;
        }, 0);
        next += increment;
        next = ((next % 10) + 10) % 10;
        codeOutput.push(next);
      }
    }
    return codeOutput.length < 4 ? null : codeOutput.join('');
  }
}