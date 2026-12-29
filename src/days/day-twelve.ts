import { AbstractDay } from './abstract-day.ts';
import type { Answer, Direction, Example, Point } from '../types.ts';
import { range } from 'es-toolkit';
import { mkdirSync, writeFileSync } from 'node:fs';
import { log } from '../utils.ts';

interface DomainParams {
  recursive: string[];
  mundane: string[];
}

type paths = {
  source: Direction;
  target: Direction;
  length: number;
  depth: number;
}

const pathways: Record<Direction, (width: number, height: number) => number> = {
  'LEFT': (width, height) => Math.floor(height! / 2) * width,
  'UP': (width) => Math.floor(width / 2),
  'DOWN': (width, height) => ((width * height) - Math.ceil(width / 2)),
  'RIGHT': (width, height) => (Math.floor(height! / 2) * width) + width - 1,
};

class Domain {
  constructor(params: DomainParams) {
    this.recursive = params.recursive.map((line) => line.split('')
      .map((char) => char));
    this.template = params.mundane.map((line) => line.split('')
      .map((char) => char === '.'));

    this.midStream = params.recursive[(params.recursive.length - 1) / 2]
    this.width = this.template[0].length;
    this.height = this.template.length;
    this.shortestDistance();
  }

  recursive: string[][];
  template: boolean[][];
  width: number;
  height: number;
  midStream: string;

  paths: paths[] = []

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

  shortestDistance() {
    const dirs: Direction[] = ['LEFT', 'UP', 'DOWN', 'RIGHT'];

    const distancesFrom = (from: Direction) => {
      const start = pathways[from](this.width, this.height);
      const distances = new Int8Array(this.width * this.height).fill(-1);
      const queue = [start];
      distances[start] = 0;

      for (const position of queue) {
        const column = position % this.width;
        const row = (position - column) / this.width;
        const neighbors = [
          row > 0 ? position - this.width : -1,
          row < this.height - 1 ? position + this.width : -1,
          column > 0 ? position - 1 : -1,
          column < this.width - 1 ? position + 1 : -1,
        ];

        for (const neighbor of neighbors) {
          if (neighbor === -1 || distances[neighbor] !== -1)
            continue;
          const neighborColumn = neighbor % this.width;
          const neighborRow = (neighbor - neighborColumn) / this.width;
          if (!this.template[neighborRow][neighborColumn])
            continue;
          distances[neighbor] = distances[position] + 1;
          queue.push(neighbor);
        }
      }
      for (const dir of dirs) {
        if (dir === from)
          continue;
        const length = distances[pathways[dir](this.width, this.height)];
        if (length !== -1)
          this.paths.push({ source: from, target: dir, length, depth: 0 })
      }
    };
    for (const d of dirs)
      distancesFrom(d);
  }
}

export class DayTwelve extends AbstractDay {

  override partOne(example: Example): Answer {
    const lines = this.readFile<string[]>(12, example);
    this.domains = this.loadMaps(lines);
    for (const id of this.domains.keys())
      this.quantify(id);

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

  quantify(id: string) {
    //find and memoize distances at depth as needed
    const domain = this.domains.get(id)!;
    this.domainExpansion(id, domain, 'LEFT', 'UP');
    this.domainExpansion(id, domain, 'LEFT', 'RIGHT');
    this.domainExpansion(id, domain, 'LEFT', 'DOWN');
    this.domainExpansion(id, domain, 'UP', 'DOWN');
    this.domainExpansion(id, domain, 'UP', 'RIGHT');
    this.domainExpansion(id, domain, 'DOWN', 'RIGHT');
    if (domain.paths.length === 0) log.warn(`${id} has no traversable paths`)
  }

  domainExpansion(id: string, domain: Domain, from: Direction, to: Direction): { room: Int8Array, path: Point[] } {
    const expandedWidth = domain.width ** 2
    const expandedHeight = domain.height ** 2;
    const expandedLength = expandedWidth * expandedHeight;

    //repurpose. get distances at depth -1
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


    const start = pathways[from](expandedWidth, expandedHeight);
    const target = pathways[to](expandedWidth, expandedHeight)
    if (expandoPatronem[start] !== 1)
      throw new Error(`Room "${id}" left port is not traversable`);
    if (expandoPatronem[target] !== 1)
      throw new Error(`Room "${id}" right port is not traversable`);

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

    if (distances[target] === -1)
      return { room: expandoPatronem, path: [] }

    const path: number[] = [];
    for (let position = target; position !== -1; position = previous[position])
      path.push(position);
    path.reverse();

    //TODO: implement depth
    domain.paths.push({ source: from, target: to, length: distances[target], depth: 1 });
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