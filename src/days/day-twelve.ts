import { AbstractDay } from './abstract-day.ts';
import { DIRECTION_OFFSETS, type Answer, type Direction, type Example, type Point } from '../types.ts';

interface DomainParams {
  recursive: string[];
  mundane: string[];
}

type paths = {
  source: Direction;
  target: Direction;
  length: number;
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

  paths: Map<number, paths[]> = new Map();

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
    const paths: paths[] = [];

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
          paths.push({ source: from, target: dir, length });
      }
    };
    for (const d of dirs)
      distancesFrom(d);
    this.paths.set(0, paths);
  }
}

export class DayTwelve extends AbstractDay {

  override partOne(example: Example): Answer {
    const lines = this.readFile<string[]>(12, example);
    this.domains = this.loadMaps(lines);
    let total = 0;
    for (const id of this.domains.keys()) {
      const distance = this.domainExpansion(id, 'LEFT', 'RIGHT', 1);
      if (distance !== -1)
        total += distance;
    }
    return total;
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

  domainExpansion(id: string, from: Direction, to: Direction, depth = 1) {
    const domain = this.domains.get(id)!;
    this.ensureDepth(id, depth);
    return domain.paths.get(depth)?.find((path) => path.source === from && path.target === to)?.length ?? -1;
  }

  ensureDepth(id: string, depth: number): void {
    if (depth < 1)
      return;

    const domain = this.domains.get(id);
    if (!domain || domain.paths.has(depth))
      return;

    for (const row of domain.recursive)
      for (const letter of row)
        if (letter !== '.')
          this.ensureDepth(letter, depth - 1);

    const dirs: Direction[] = ['LEFT', 'UP', 'DOWN', 'RIGHT'];
    const opposite: Record<Direction, Direction> = {
      LEFT: 'RIGHT',
      RIGHT: 'LEFT',
      UP: 'DOWN',
      DOWN: 'UP',
    };
    const offset: Record<Direction, Point> = DIRECTION_OFFSETS;
    const expandedPaths: paths[] = [];

    for (const from of dirs) {
      for (const to of dirs) {
        if (from === to)
          continue;

        const startColumn = from === 'LEFT'
          ? 0
          : from === 'RIGHT'
            ? domain.width - 1
            : Math.floor(domain.width / 2);
        const startRow = from === 'UP'
          ? 0
          : from === 'DOWN'
            ? domain.height - 1
            : Math.floor(domain.height / 2);
        const startPosition = startRow * domain.width + startColumn;
        const targetColumn = to === 'LEFT'
          ? 0
          : to === 'RIGHT'
            ? domain.width - 1
            : Math.floor(domain.width / 2);
        const targetRow = to === 'UP'
          ? 0
          : to === 'DOWN'
            ? domain.height - 1
            : Math.floor(domain.height / 2);
        const targetPosition = targetRow * domain.width + targetColumn;

        const distances = new Map<string, number>();
        const queue: Array<{ position: number, entry: Direction }> = [{ position: startPosition, entry: from }];
        distances.set(`${startPosition}:${from}`, 0);

        let shortest = -1;
        for (let index = 0; index < queue.length; index++) {
          const state = queue[index];
          const currentDistance = distances.get(`${state.position}:${state.entry}`)!;
          const column: number = state.position % domain.width;
          const row: number = (state.position - column) / domain.width;
          const letter = domain.recursive[row]?.[column];
          const letterDomain = letter ? this.domains.get(letter) : undefined;
          const roomPaths = letterDomain?.paths.get(depth - 1) ?? [];

          for (const roomPath of roomPaths) {
            if (roomPath.source !== state.entry)
              continue;

            if (state.position === targetPosition && roomPath.target === to) {
              if (shortest === -1 || currentDistance + roomPath.length < shortest)
                shortest = currentDistance + roomPath.length;
            }

            const directionOffset = offset[roomPath.target];
            const neighborColumn = column + directionOffset.x;
            const neighborRow = row + directionOffset.y;
            if (neighborColumn < 0 || neighborColumn >= domain.width ||
                neighborRow < 0 || neighborRow >= domain.height)
              continue;

            const neighborPosition = neighborRow * domain.width + neighborColumn;
            const neighborEntry = opposite[roomPath.target];
            const neighborKey = `${neighborPosition}:${neighborEntry}`;
            const neighborDistance = currentDistance + roomPath.length + 1;
            if ((distances.get(neighborKey) ?? Number.POSITIVE_INFINITY) <= neighborDistance)
              continue;

            distances.set(neighborKey, neighborDistance);
            queue.push({ position: neighborPosition, entry: neighborEntry });
          }
        }

        if (shortest !== -1)
          expandedPaths.push({ source: from, target: to, length: shortest });
      }
    }

    domain.paths.set(depth, expandedPaths);
  }
}