import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example } from '../types.ts';

interface DomainParams {
  recursive: string[];
  mundane: string[];
}

class Domain {
  constructor(params: DomainParams) {
    this.recursive = params.recursive.map((line) => line.split('')
      .map((char) => char));
    this.mundane = params.mundane.map((line) => line.split('')
      .map((char) => char === '.'));
  }

  recursive: string[][];
  mundane: boolean[][];

}

export class DayTwelve extends AbstractDay {

  override partOne(example: Example): Answer {
    const lines = this.readFile<string[]>(12, example);
    const domains = this.loadMaps(lines);
    return 0;
  }

  override partTwo(example: Example): Answer {
    return 0;
  }

  loadMaps(input: string[]): Map<string, Domain> {
    const roomGex = new RegExp(/Room "(.)":/);
    const returnDomains = new Map<string, Domain>();
    let readPointer = 0;
    let id: string = '';
    let recursive: string[] = [];
    let mundane: string[] = [];


    for (const line of input) {
      const trimmed = line.trim();
      if (trimmed === '') {
        readPointer++;
        if (readPointer % 4 === 3) {
          returnDomains.set(id, new Domain({ recursive, mundane }));
          recursive = [];
          mundane = [];
        }
        continue;
      }

      if (readPointer % 4 === 0) {
        const match = trimmed.match(roomGex);
        if (match) id = match[1];
      }
      else if (readPointer % 4 === 1) {
        recursive.push(trimmed);
      }
      else if (readPointer % 4 === 2) {
        mundane.push(trimmed);
      }
    }
    return returnDomains;
  }
}