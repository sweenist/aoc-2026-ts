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
    const takeoff = '2025*12*25@00|00|00 NP'

    // from December 24, 2025, 23:59:30, 30 seconds before takeoff
    console.info(this.advent('2025*12*24@23|59|30 NP', takeoff));
    // 30

    // exactly at takeoff time
    console.info(this.advent('2025*12*25@00|00|00 NP', takeoff));
    // 0

    // 12 seconds after takeoff
    console.info(this.advent('2025*12*25@00|00|12 NP', takeoff));
    // -12
    return 0;
  }

  override partTwo(example: Example): Answer {
    return 0;
  }

  advent(fromTime: ElfDateTime, takeOffTime: ElfDateTime) {
    const fromSeconds = parseElfSeconds(fromTime);
    const takeOffSeconds = parseElfSeconds(takeOffTime);

    return (Math.floor(takeOffSeconds) - Math.floor(fromSeconds))
  }


}