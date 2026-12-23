import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example, Point } from '../types.ts';

type CrystalMaze = {
  robotPositions: Point[];
  shelterLocations: Point[];
  maze: boolean[][];
}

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

  moveToShelter(maze: CrystalMaze) {
    //find shortest path
  }

  chekPath(maze: CrystalMaze, currentLocation: Point) {

  }
}