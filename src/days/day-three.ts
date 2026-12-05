import { intersectionWith } from 'es-toolkit';
import type { Example, Point } from '../types.ts';
import { AbstractDay } from './abstract-day.ts';

export class DayThree extends AbstractDay {

  override partOne(example: Example): number {
    const lines = this.readFile<string[]>(3, example);
    const dimension = lines.getDimensions();
    const points = lines.pointsFromField('#');
    return this.identifyArtificialForest(dimension, points);
  }

  override partTwo(example: Example): number {
    return 0;
  }

  identifyArtificialForest(dimension: Point, trees: Point[]): number {
    let squareCount = 0;
    const indexExtrema: Point = { x: dimension.x - 1, y: dimension.y - 1 };
    for (const tree of trees) {
      if (tree.x === indexExtrema.x || tree.y === indexExtrema.y)
        continue;

      const beamRange = Math.min(indexExtrema.x - tree.x, indexExtrema.y - tree.y);
      for (let i = 1; i <= beamRange; i++) {
        const locationsToCheck = [...this.spread(tree, i)];
        if (intersectionWith(
          trees,
          locationsToCheck,
          (left: Point, right: Point) => left.x === right.x && left.y === right.y
        ).length === 3)
          squareCount++;
      }
    }

    return squareCount;
  }

  *spread(ulTree: Point, distance: number): Generator<Point> {
    yield { x: ulTree.x + distance, y: ulTree.y };
    yield { x: ulTree.x + distance, y: ulTree.y + distance };
    yield { x: ulTree.x, y: ulTree.y + distance };

  }
}