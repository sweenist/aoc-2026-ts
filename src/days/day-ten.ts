import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example, Point } from '../types.ts';
import { countCharacterOccurance, pointDelta, pointToString, shiftPoint } from '../utils.ts';

type CrystalMaze = {
  robotPositions: Point[];
  shelterLocations: Point[];
  maze: boolean[][];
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

type Path = { path: Point[], distance: number };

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
    const robotPositions: Point[] = [];
    const shelterLocations: Point[] = [];
    const maze: boolean[][] = Array.from({ length: map.length },
      () => Array<boolean>(map[0].length).fill(false));

    for (let y = 0; y < map.length; y++)
      for (let x = 0; x < map[0].length; x++) {
        switch (map[y][x]) {
          case '@':
            robotPositions.push({ x, y });
            maze[y][x] = true;
            break;
          case '.':
            maze[y][x] = true;
            break;
          case 'S':
            shelterLocations.push({ x, y });
            maze[y][x] = true;
            break;
          default:
            break;
        }
      }
    return { robotPositions, shelterLocations, maze };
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
      distance += this.checkPath(maze, maze.robotPositions[index], maze.shelterLocations[index]).distance;
    }
    return distance;
  }

  broadcastToShelter(mazeGroup: BroadcastMaze[]): number {
    const dimensions = mazeGroup[0].maze.getDimensions();
    const K = BigInt(dimensions.x * dimensions.y);
    const places = mazeGroup.map<bigint>((_, c) => (K ** BigInt(c)) as unknown as bigint);
    const encodePosition = (point: Point, index: number) => {
      return BigInt(point.y * dimensions.x + point.x) * places[index];
    }
    // const decode = (value: bigint, index: number): Point => {
    //   //return rowMajor Order. bigint naturally rounds toward zero
    //   const c = (value / places[index]) as unknown as number % K;
    //   const y = Math.floor(c / dimensions.x);
    //   const x = c % dimensions.x;
    //   return { x, y };
    // }
    const rowMajorOrder = mazeGroup.reduce((value, group, i) => value + encodePosition(group.robotPosition, i), 0n);
    const goals = mazeGroup.reduce((value, group, i) => value + encodePosition(group.shelterLocation, i), 0n);
    console.info(`We have encoded robots ${rowMajorOrder} and goals ${goals}`);
    const startKey = rowMajorOrder;
    const queue: bigint[] = [rowMajorOrder];
    const distances = new Map<bigint, number>([[startKey, 0]]);
    let queueIndex = 0;

    while (queueIndex < queue.length) {
      console.info(`\tNow we work it`)
      const encodedPositions = queue[queueIndex];
      queueIndex++;
      const key = encodedPositions;

      if (encodedPositions === goals)
        return distances.get(key)!;

      for (const dir of ['D', 'R', 'U', 'L'] as const) {
        const delta = DirectionOffsets[dir];
        const nextPositions = mazeGroup.map((group) => {
          const newPos = shiftPoint(group.robotPosition, delta);
          if (group.maze[newPos.y][newPos.x])
            group.robotPosition = newPos;
          return group.robotPosition;
        });

        const nextKey = nextPositions.reduce((value, group, i) => value + encodePosition(group, i), 0n);
        console.info(`Next key: ${nextKey}`)
        if (!distances.has(nextKey)) {
          distances.set(nextKey, distances.get(key)! + 1);
          queue.push(nextKey);
        }
      }
    }
    return Infinity;
  }

  checkPath(maze: CrystalMaze, robotStart: Point, shelter: Point): Path {
    const delta = { x: 1, y: 1 };
    const frameCorners = { start: pointDelta(robotStart, delta), end: shiftPoint(shelter, delta) };
    const walkable: Point[] = [];
    for (let y = frameCorners.start.y; y < frameCorners.end.y; y++)
      for (let x = frameCorners.start.x; x < frameCorners.end.x; x++) {
        if (maze.maze[y][x])
          walkable.push({ x, y });
      }

    return (this.shortestPath(robotStart, shelter, walkable))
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

  shortestPath(start: Point, end: Point, walkable: Point[]): Path {
    const nodes = this.dijkstra(start, walkable);
    const endKey = pointToString(end);
    const endResult = nodes.find(({ curr }) => pointToString(curr) === endKey);
    if (!endResult || endResult.distance === Infinity)
      return { path: [], distance: Infinity };

    const path: Point[] = [];
    let current: Point | null = endResult.curr;
    const visited = new Set<string>();
    while (current) {
      const key = pointToString(current);
      if (visited.has(key))
        return { path: [], distance: Infinity };
      visited.add(key);
      path.unshift(current);
      if (key === pointToString(start))
        break;
      current = nodes.find(({ curr }) => pointToString(curr) === key)?.previous ?? null;
    }

    if (pointToString(path[0]) !== pointToString(start))
      return { path: [], distance: Infinity };

    return { path, distance: endResult.distance };
  }
}