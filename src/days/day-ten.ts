import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example, Point } from '../types.ts';
import { countCharacterOccurance, pointDelta, pointToString, shiftPoint } from '../utils.ts';
import { range } from 'es-toolkit';

type CrystalMaze = {
  robotPositions: number[];
  shelterLocations: number[];
  maze: Uint8Array;
  width: number;
}

type BroadcastMaze = {
  robotPosition: Point;
  shelterLocation: Point;
  maze: boolean[][];
}

type Directions = 'D' | 'R' | 'U' | 'L';


const DirectionOffsets: Record<Directions, Point> = {
  D: { x: 0, y: 1 },
  R: { x: 1, y: 0 },
  U: { x: 0, y: -1 },
  L: { x: -1, y: 0 }
};

export class DayTen extends AbstractDay {

  override partOne(example: Example): Answer {
    const lines = this.readFile<string[]>(10, example);
    const fields = this.processMap(lines);
    let result = 1;
    for (const maze of fields) {
      result *= this.moveToShelter(maze);
    }
    return result;
  }

  override partTwo(example: Example): Answer {
    const lines = this.readFile<string[]>(10, example);
    const fields = this.processSubMaps(lines);
    let result = 1n;
    let mazeNUmber = 1;

    for (const maze of fields) {
      console.info(`Processing Maze ${mazeNUmber++}`)
      const distance = this.broadcastToShelter(maze) as unknown as bigint;
      result = result * distance;
      const used = process.memoryUsage();
      console.info({
        heapUsedMB: Math.round(used.heapUsed / 1024 / 1024),
        heapTotalMB: Math.round(used.heapTotal / 1024 / 1024),
      });
    }
    return result;
  }

  processMap(lines: string[]): CrystalMaze[] {
    const maps: string[][] = [];
    let current: string[] = [];

    for (const line of lines) {
      if (line.trim() === '') {
        maps.push(current);
        current = [];
      }
      else {
        current.push(line);
      }
    }
    if (current.length > 0)
      maps.push(current);

    return maps.map(this.buildMap)
  }

  processSubMaps(lines: string[]): BroadcastMaze[][] {
    const maps: string[][] = [];
    let current: string[] = [];

    for (const line of lines) {
      if (line.trim() === '') {
        maps.push(current);
        current = [];
      }
      else {
        current.push(line);
      }
    }
    if (current.length > 0)
      maps.push(current);

    return maps.map(this.buildSubMaps)
  }

  buildMap(map: string[]): CrystalMaze {
    const width = map[0].length;
    const height = map.length;
    const size = width * height;
    const robotPositions: number[] = [];
    const shelterLocations: number[] = [];
    const maze = new Uint8Array(size);

    for (let y = 0; y < map.length; y++)
      for (let x = 0; x < map[0].length; x++) {
        const index = width * y + x;
        switch (map[y][x]) {
          case '@':
            robotPositions.push(index);
            maze[index] = 1;
            break;
          case '.':
            maze[index] = 1;
            break;
          case 'S':
            shelterLocations.push(index);
            maze[index] = 1;
            break;
          default:
            break;
        }
      }
    return { robotPositions, shelterLocations, maze, width };
  }

  buildSubMaps(map: string[]): BroadcastMaze[] {
    const mazeGroup: BroadcastMaze[] = [];
    const robotCount = countCharacterOccurance(map[1], '@');
    const subMapWidth = map[map.length - 2].indexOf('S') + 2;

    for (let index = 0; index < robotCount; index++) {
      const offset = index * subMapWidth - index;
      const maze: boolean[][] = Array.from({ length: map.length },
        () => Array<boolean>(subMapWidth).fill(false));

      let robotPosition = { x: 1, y: 1 };
      let shelterLocation = { x: -1, y: -1 };

      for (let y = 0; y < map.length; y++)
        for (let x = 0; x < subMapWidth; x++) {
          switch (map[y][x + offset]) {
            case '@':
              robotPosition = { x, y };
              maze[y][x] = true;
              break;
            case '.':
              maze[y][x] = true;
              break;
            case 'S':
              shelterLocation = { x, y };
              maze[y][x] = true;
              break;
            default:
              break;
          }
        }
      mazeGroup.push({ robotPosition, shelterLocation, maze });
    }
    return mazeGroup;
  }

  moveToShelter(maze: CrystalMaze): number {
    let distance = 0;
    for (let index = 0; index < maze.robotPositions.length; index++) {
      distance += this.checkPath(maze, maze.robotPositions[index], maze.shelterLocations[index]);
    }
    return distance;
  }

  broadcastToShelter(mazeGroup: BroadcastMaze[]): bigint {
    const dimensions = mazeGroup[0].maze.getDimensions();

    const encodePosition = (point: Point, index: number) => {
      return BigInt(point.y * dimensions.x + point.x) * places[index];
    }
    const decode = (value: bigint, index: number): Point => {
      const X = BigInt(dimensions.x);
      const c = BigInt(value / places[index]) % K;
      const y = c / X;
      const x = c % X
      return { x: Number(x), y: Number(y) };
    }

    const K = BigInt(dimensions.x * dimensions.y);
    const places = mazeGroup.map<bigint>((_, c) => (K ** BigInt(c)) as unknown as bigint);
    const startKey = mazeGroup.reduce((value, group, i) => value + encodePosition(group.robotPosition, i), 0n);
    const goals = mazeGroup.reduce((value, group, i) => value + encodePosition(group.shelterLocation, i), 0n);

    const queue: bigint[] = [startKey];
    const distances = new Map<bigint, bigint>([[startKey, 0n]]);
    let queueIndex = 0;

    while (queueIndex < queue.length) {
      const key = queue[queueIndex];
      queueIndex++;

      if (key === goals)
        return distances.get(key)!;

      const decodedPoints = range(mazeGroup.length).map((_, i) => decode(key, i))
      for (const dir of ['D', 'R', 'U', 'L'] as const) {
        const delta = DirectionOffsets[dir];
        const nextPositions = decodedPoints.map((point, i) => {
          const newPos = { x: point.x + delta.x, y: point.y + delta.y };
          return mazeGroup[i].maze[newPos.y][newPos.x] ? newPos : point;
        });

        const nextKey = nextPositions.reduce((value, group, i) => value + encodePosition(group, i), 0n);
        if (nextKey === key)
          continue;
        if (!distances.has(nextKey)) {
          distances.set(nextKey, distances.get(key)! + 1n);
          queue.push(nextKey);
        }
      }
    }
    return -1n;
  }

  checkPath(maze: CrystalMaze, robotStart: number, shelter: number): number {
    const delta = { x: 1, y: 1 };
    const cx = robotStart % maze.width;
    const cy = (robotStart - cx) / maze.width;
    const sx = shelter % maze.width;
    const sy = (shelter - sx) / maze.width;

    const frameCorners = { start: pointDelta({ x: cx, y: cy }, delta), end: shiftPoint({ x: sx, y: sy }, delta) };
    const walkable: Point[] = [];
    for (let y = frameCorners.start.y; y < frameCorners.end.y; y++)
      for (let x = frameCorners.start.x; x < frameCorners.end.x; x++) {
        const index = y * maze.width + x;
        if (maze.maze[index])
          walkable.push({ x, y });
      }

    return this.shortestPath({ x: cx, y: cy }, { x: sx, y: sy }, walkable);
  }

  dijkstra(node: Point, pathNodes: Point[]): { curr: Point, distance: number, previous: Point | null }[] {
    const uniqueNodes = new Map<string, Point>();
    for (const point of [...pathNodes, node])
      uniqueNodes.set(pointToString(point), point);

    const distances = new Map<string, number>();
    const previous = new Map<string, Point | null>();
    const unvisited = new Set(uniqueNodes.keys());
    for (const key of uniqueNodes.keys()) {
      distances.set(key, Infinity);
      previous.set(key, null);
    }

    const startKey = pointToString(node);
    distances.set(startKey, 0);

    while (unvisited.size > 0) {
      let currentKey: string | undefined;
      let currentDistance = Infinity;
      for (const key of unvisited) {
        const distance = distances.get(key) ?? Infinity;
        if (distance < currentDistance) {
          currentKey = key;
          currentDistance = distance;
        }
      }

      if (currentKey === undefined)
        break;

      unvisited.delete(currentKey);
      if (currentDistance === Infinity)
        break;

      const current = uniqueNodes.get(currentKey);
      if (!current)
        continue;

      for (const [neighborKey, neighbor] of uniqueNodes) {
        if (!unvisited.has(neighborKey))
          continue;
        if (Math.abs(current.x - neighbor.x) + Math.abs(current.y - neighbor.y) !== 1)
          continue;

        const candidateDistance = currentDistance + 1;
        if (candidateDistance < (distances.get(neighborKey) ?? Infinity)) {
          distances.set(neighborKey, candidateDistance);
          previous.set(neighborKey, current);
        }
      }
    }

    return [...uniqueNodes.keys()].map((key) => ({
      curr: uniqueNodes.get(key)!,
      distance: distances.get(key) ?? Infinity,
      previous: previous.get(key) ?? null
    }));
  }

  shortestPath(start: Point, end: Point, walkable: Point[]): number {
    const nodes = this.dijkstra(start, walkable);
    const endKey = pointToString(end);
    const endResult = nodes.find(({ curr }) => pointToString(curr) === endKey);
    if (!endResult || endResult.distance === -1)
      return -1;

    const path: Point[] = [];
    let current: Point | null = endResult.curr;
    const visited = new Set<string>();
    while (current) {
      const key = pointToString(current);
      if (visited.has(key))
        return -1;
      visited.add(key);
      path.unshift(current);
      if (key === pointToString(start))
        break;
      current = nodes.find(({ curr }) => pointToString(curr) === key)?.previous ?? null;
    }

    if (pointToString(path[0]) !== pointToString(start))
      return -1;

    return endResult.distance;
  }
}