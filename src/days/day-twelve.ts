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
    this.template = params.mundane.map((line) => line.split('')
      .map((char) => char === '.'));

    this.width = this.template[0].length;
    this.height = this.template.length;
  }

  recursive: string[][];
  template: boolean[][];
  width: number;
  height: number;

  //these positions will always have one opening on an edge so this brittle implementation is fine
  get left() {
    const row = this.template.findIndex((cells) => cells[0]);
    return row === -1 ? undefined : row * this.width;
  }
  get right() {
    const row = this.template.findIndex((cells) => cells[this.width - 1]);
    return row === -1 ? undefined : row * this.width + this.width - 1;
  }
  get top() {
    const column = this.template[0]?.indexOf(true) ?? -1;
    return column === -1 ? undefined : column;
  }
  get bottom() {
    const row = this.template[this.height - 1];
    const column = row?.indexOf(true) ?? -1;
    return column === -1 ? undefined : this.width * (this.height - 1) + column;
  }
}

export class DayTwelve extends AbstractDay {

  override partOne(example: Example): Answer {
    const lines = this.readFile<string[]>(12, example);
    const domains = this.loadMaps(lines);
    for (const [id, domain] of domains)
      this.shortestDistance(id, domain);
    return 0;
  }

  override partTwo(example: Example): Answer {
    return 0;
  }

  baseWidth: number = 0;
  baseHeight: number = 0;

  loadMaps(input: string[]): Map<string, Domain> {
    const roomGex = new RegExp(/Room "(.)":/);
    const returnDomains = new Map<string, Domain>();
    this.baseWidth = input[0].length;
    this.baseHeight = input.length;

    let index = 0;
    while (index < input.length) {
      while (index < input.length && input[index].trim() === '')
        index++;
      if (index >= input.length)
        break;

      const line = input[index].trim();
      const match = line.match(roomGex);
      if (!match) {
        index++;
        continue;
      }

      const id = match[1];
      index++;
      while (index < input.length && input[index].trim() === '')
        index++;

      const recursive: string[] = [];
      while (index < input.length && input[index].trim() !== '')
        recursive.push(input[index++].trim());

      while (index < input.length && input[index].trim() === '')
        index++;

      const mundane: string[] = [];
      while (index < input.length && input[index].trim() !== '')
        mundane.push(input[index++].trim());

      if (recursive.length > 0 && mundane.length > 0)
        returnDomains.set(id, new Domain({ recursive, mundane }));
    }
    return returnDomains;
  }

  shortestDistance(id: string, domain: Domain) {
    const start = domain.left;
    const targets = [
      { name: 'right', position: domain.right },
      { name: 'bottom', position: domain.bottom },
      { name: 'top', position: domain.top },
    ];

    if (start === undefined) {
      for (const target of targets)
        console.info(`Room "${id}" ${target.name}: blocked (left edge has no opening)`);
      return;
    }

    const distances = new Uint8Array(domain.width * domain.height).fill(-1);
    const queue = [start];
    distances[start] = 0;

    for (const position of queue) {
      const row = Math.floor(position / domain.width);
      const column = position % domain.width;
      const neighbors = [
        row > 0 ? position - domain.width : -1,
        row < domain.height - 1 ? position + domain.width : -1,
        column > 0 ? position - 1 : -1,
        column < domain.width - 1 ? position + 1 : -1,
      ];

      for (const neighbor of neighbors) {
        if (neighbor === -1 || distances[neighbor] !== -1)
          continue;
        const neighborRow = Math.floor(neighbor / domain.width);
        const neighborColumn = neighbor % domain.width;
        if (!domain.template[neighborRow][neighborColumn])
          continue;
        distances[neighbor] = distances[position] + 1;
        queue.push(neighbor);
      }
    }

    for (const target of targets) {
      if (target.position === undefined || distances[target.position] === -1) {
        console.info(`Room "${id}" ${target.name}: blocked`);
      } else {
        console.info(`Room "${id}" ${target.name}: ${distances[target.position]} steps`);
      }
    }
  }
}