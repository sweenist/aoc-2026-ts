import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example, Point } from '../types.ts';
import { pointToString } from '../utils.ts';

type CrystalMaze = {
  robotPositions: Point[];
  shelterLocations: Point[];
  maze: boolean[][];
}

type Directions = 'D' | 'R' | 'U' | 'L';

const neighbors: Record<Directions, Point> = {
  D: { x: 0, y: 1 },
  R: { x: 1, y: 0 },
  L: { x: -1, y: 0 },
  U: { x: 0, y: -1 }
};

export class DayTen extends AbstractDay {

  override partOne(example: Example): Answer {
    const lines = this.readFile<string[]>(10, example);
    const fields = this.processMap(lines);
    let result = 1;
    for (const maze of fields) {
      result *= moveToShelter(maze);
    }
    return result;
  }

  override partTwo(example: Example): Answer {
    return 0;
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

  moveToShelter(maze: CrystalMaze): number {
    //find shortest path djikstra
    for (let index = 0; index < maze.robotPositions.length; index++) {
      this.checkPath(maze, maze.robotPositions[index], new Set<string>());
      const target = maze.shelterLocations[index];
    }

  }

  checkPath(maze: CrystalMaze, currentLocation: Point, visited: Set<string>) {
    if (visited.has(pointToString(currentLocation)))
      return;
    visited.add(pointToString(currentLocation));
    for (const [dirPad, neighbor] of Object.entries(neighbors)) {
      const x = currentLocation.x + neighbor.x;
      const y = currentLocation.y + neighbor.y;
      if (maze.maze[y][x])
        return dirPad + this.checkPath(maze, { x, y }, visited);
    }
  }
}