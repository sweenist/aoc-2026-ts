import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example } from '../types.ts';

type ElfDateTime =
  `${number}*${number}*${number}@${number}|${number}|${number} NP`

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
    const elfGex = /(?<year>)\*(?<month>)\*(?<day>)@(?<hour>)\|(?<minute>)\|(?<second>)/

    let fromSeconds = 0;
    let takeOffSeconds = 0;
    let fromMatch = elfGex.exec(fromTime);
    if (fromMatch?.groups) {
      let { year, month, day, hour, minute, second } = fromMatch.groups;
      const d = new Date(
        Number(year),
        Number(month) - 1,
        Number(day),
        Number(hour),
        Number(minute),
        Number(second)
      );
      fromSeconds = d.getTime();
    }
    let takeOffMatch = elfGex.exec(takeOffTime);
    if (takeOffMatch?.groups) {
      let { year, month, day, hour, minute, second } = takeOffMatch.groups;
      const d = new Date(
        Number(year),
        Number(month) - 1,
        Number(day),
        Number(hour),
        Number(minute),
        Number(second)
      );
      takeOffSeconds = d.getTime();
    }
    const milliseconds = 1000;
    return (Math.floor(fromSeconds) - Math.floor(takeOffSeconds)) % milliseconds;
  }
}