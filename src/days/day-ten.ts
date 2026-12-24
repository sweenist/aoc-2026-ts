import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example, Point } from '../types.ts';
import { pointDelta, pointToString, shiftPoint } from '../utils.ts';
import { zip } from 'es-toolkit';
import { BinaryHeap } from '../extensions/array-extensions.ts';

type CrystalMaze = {
  robotPositions: number[];
  shelterLocations: number[];
  maze: Uint8Array;
  width: number;
  height: number;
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
    const fields = this.processMap(lines);
    let result = 1;
    let mazeNUmber = 1;

    for (const maze of fields) {
      console.info(`Processing Maze ${mazeNUmber++}`)
      const distance = this.broadcastToShelter(maze);
      result = result * distance;
      const used = process.memoryUsage();
      console.info({
        distance,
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
    return { robotPositions, shelterLocations, maze, width, height };
  }

  moveToShelter(maze: CrystalMaze): number {
    let distance = 0;
    for (let index = 0; index < maze.robotPositions.length; index++) {
      distance += this.checkPath(maze, maze.robotPositions[index], maze.shelterLocations[index]);
    }
    return distance;
  }

  broadcastToShelter(maze: CrystalMaze): number {
    const start = Int32Array.from(maze.robotPositions);
    const seedDistances = zip(maze.robotPositions, maze.shelterLocations).map((zipped) => this.checkPath(maze, zipped[0], zipped[1]));
    console.info(`Distances: ${seedDistances.join(',')}`);

    const makeKey = (arr: Int32Array): bigint => {
      return BigInt(arr.join(''));
    }

    const heuristic = (source: Int32Array): number => {
      let maxDistance = 0;
      for (const s of source) {
        const distance = seedDistances[s];
        if (distance > maxDistance)
          maxDistance = distance;
      }
      return maxDistance;
    }

    const bestG = new Map<bigint, number>();
    const priorityQ = new BinaryHeap<{ f: number, g: number, state: Int32Array }>();
    const startKey = makeKey(start)

    bestG.set(startKey, 0);
    priorityQ.push({ f: heuristic(start), g: 0, state: start });
    const goalkey = makeKey(Int32Array.from(maze.shelterLocations));

    while (priorityQ.size > 0) {
      const current = priorityQ.pop()!;
      const currentKey = makeKey(current.state);

      if (current.g !== bestG.get(currentKey))
        continue;

      if (goalkey === currentKey)
        return current.g;

      const nextG = current.g + 1;

      for (const dir of ['D', 'R', 'U', 'L'] as const) {
        const delta = DirectionOffsets[dir];
        const nextState = this.nextStep(current.state, delta.x, delta.y, maze);
        const nextKey = makeKey(nextState);
        const previous = bestG.get(nextKey);

        if (previous === undefined || nextG < previous) {
          bestG.set(nextKey, nextG);
          priorityQ.push({ f: nextG + heuristic(nextState), g: nextG, state: nextState });
        }
      }
    }
    throw new Error("No broadcast solution found");
  }

  nextStep(state: Int32Array, dx: number, dy: number, mazeDef: CrystalMaze): Int32Array {
    const { width, height, maze } = mazeDef;
    const size = state.length;
    const order = Array.from({ length: size }, (_, i) => i);

    order.sort((a, b) => {
      const ax = state[a] % width;
      const ay = (state[a] - ax) / width;
      const bx = state[b] % width;
      const by = (state[b] - bx) / width;
      return bx * dx + by * dy - (ax * dx + ay * dy);
    });

    const next = new Int32Array(size);
    const occupied = new Set<number>();

    for (const index of order) {
      const pos = state[index];
      const x = pos % width;
      const y = (pos - x) / width;
      const nextX = x + dx;
      const nextY = y + dy;
      const target = nextX >= 0 && nextX < width && nextY >= 0 && nextY < height
        ? nextY * width + nextX : pos;

      if (maze[target] && !occupied.has(target)) {
        next[index] = target;
        occupied.add(target);
      }
      else {
        next[index] = pos;
        occupied.add(pos);
      }
    }
    return next;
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