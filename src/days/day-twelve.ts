import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example, Point } from '../types.ts';
import { range } from 'es-toolkit';
import { mkdirSync, writeFileSync } from 'node:fs';
import { log } from '../utils.ts';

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

    this.midStream = params.recursive[(params.recursive.length - 1) / 2]
    this.width = this.template[0].length;
    this.height = this.template.length;
  }

  recursive: string[][];
  template: boolean[][];
  width: number;
  height: number;
  midStream: string;

  expandedPathLength: number = -1

  //these positions will always have one opening on an edge so this brittle implementation is fine
  get left() {
    const row = this.template.findIndex((cells) => cells[0]);
    return row * this.width;
  }
  get right() {
    const row = this.template.findIndex((cells) => cells[this.width - 1]);
    return row * this.width + this.width - 1;
  }
  get top() {
    const column = this.template[0]?.indexOf(true) ?? -1;
    return column;
  }
  get bottom() {
    const row = this.template[this.height - 1];
    const column = row?.indexOf(true) ?? -1;
    return this.width * (this.height - 1) + column;
  }
}

export class DayTwelve extends AbstractDay {

  override partOne(example: Example): Answer {
    const lines = this.readFile<string[]>(12, example);
    this.domains = this.loadMaps(lines);
    for (const id of this.domains.keys())
      this.domainExpansion(id);
    // this.draw(room, path);
    const megaline = this.expansionJutsu('T', 8);
    console.info(megaline.length);

    return 0;
  }

  override partTwo(example: Example): Answer {
    return 0;
  }

  baseWidth: number = 0;
  baseHeight: number = 0;
  domains: Map<string, Domain> = new Map();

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

  expansionJutsu(seed: string, maxDepth: number, currentDepth = 0): string {
    const expander = this.domains.get(seed)!.midStream;
    if (currentDepth === maxDepth)
      return expander;
    let builder: string = '';
    for (const char of expander) {
      builder += this.expansionJutsu(char, maxDepth, currentDepth + 1);
    }
    return builder;
  }

  domainExpansion(id: string): { room: Int8Array, path: Point[] } {
    const domain = this.domains.get(id)!;
    const expandedWidth = domain.width ** 2
    const expandedHeight = domain.height ** 2;
    const expandedLength = expandedWidth * expandedHeight;
    const portY = Math.floor(expandedHeight / 2);

    const expandoPatronem = new Int8Array(expandedLength).fill(0);
    for (let y = 0; y < domain.height; y++)
      for (let x = 0; x < domain.width; x++) {
        const template = this.domains.get(domain.recursive[y][x])!.template;
        const xRange = range(x * domain.width, (x + 1) * domain.width);
        const yRange = range(y * domain.height, (y + 1) * domain.height);
        for (const y2 of yRange)
          for (const x2 of xRange)
            expandoPatronem[y2 * expandedWidth + x2] = Number(template[y2 % domain.height][x2 % domain.width]);
      }


    const start = portY * expandedWidth;
    const target = portY * expandedWidth + expandedWidth - 1;
    if (expandoPatronem[start] !== 1)
      throw new Error(`Room "${id}" left port at (0,${portY}) is not traversable`);
    if (expandoPatronem[target] !== 1)
      throw new Error(`Room "${id}" right port at (${expandedWidth - 1},${portY}) is not traversable`);

    const distances = new Int32Array(expandedLength).fill(-1);
    const previous = new Int32Array(expandedLength).fill(-1);
    const queue = [start];
    distances[start] = 0;

    for (const position of queue) {
      const y = Math.floor(position / expandedWidth);
      const x = position % expandedWidth;
      const neighbors = [
        y > 0 ? position - expandedWidth : -1,
        y < expandedHeight - 1 ? position + expandedWidth : -1,
        x > 0 ? position - 1 : -1,
        x < expandedWidth - 1 ? position + 1 : -1,
      ];

      for (const neighbor of neighbors) {
        if (neighbor === -1 || expandoPatronem[neighbor] !== 1 || distances[neighbor] !== -1)
          continue;
        distances[neighbor] = distances[position] + 1;
        previous[neighbor] = position;
        queue.push(neighbor);
      }
    }

    if (distances[target] === -1) {
      log.warn(`Room "${id}" has no traversable path from left to right`);
      return { room: expandoPatronem, path: [] }
    }

    const path: number[] = [];
    for (let position = target; position !== -1; position = previous[position])
      path.push(position);
    path.reverse();

    console.info(`Room "${id}" shortest path: ${distances[target]} steps`);
    domain.expandedPathLength = distances[target];
    const coordinates = path.map<Point>((position) => { return { x: position % expandedWidth, y: Math.floor(position / expandedWidth) } });

    return { room: expandoPatronem, path: coordinates };
  }

  private draw(room: Int8Array, path: Point[]) {
    const width = Math.sqrt(room.length);
    if (!Number.isInteger(width))
      throw new Error(`Cannot draw room: length ${room.length} is not a perfect square`);

    const height = width;
    const lines: string[] = [];
    for (let y = 0; y < height; y++) {
      let line = '';
      for (let x = 0; x < width; x++) {
        const foundPath = path.find((point) => point.x === x && point.y === y)
        if (foundPath)
          line += 'O';
        else
          line += room[y * width + x] === 0 ? '#' : '.';
      }
      lines.push(line);
    }

    mkdirSync('./scrap', { recursive: true });
    writeFileSync('./scrap/day12-room.txt', `${lines.join('\n')}\n`);
  }
}