import { intersectionWith } from 'es-toolkit';
import type { Example, Point } from '../types.ts';
import { AbstractDay } from './abstract-day.ts';
import { log } from '../utils.ts';

type corners = 'topRight' | 'bottomRight' | 'bottomLeft';

export class DayThree extends AbstractDay {

  override partOne(example: Example): number {
    const lines = this.readFile<string[]>(3, example);
    const dimension = lines.getDimensions();
    const points = lines.pointsFromField('#');
    return this.identifyArtificialForest(dimension, points);
  }

  override partTwo(example: Example): number {
    const lines = this.readFile<string[]>(3, example);
    const dimension = lines.getDimensions(-1);
    const trees = lines.pointsFromField('#');
    return this.rotationalArtificialForest(trees, dimension);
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

  rotationalArtificialForest(trees: Point[], fieldSize: Point): number {
    let squareCount = 0;
    const indexExtrema: Point = { x: fieldSize.x, y: fieldSize.y };
    for (const tree of trees) {
      if (tree.x === indexExtrema.x || tree.y === indexExtrema.y)
        continue;

      const beamRange = Math.max((indexExtrema.x - tree.x), (indexExtrema.y - tree.y));
      for (let i = 1; i <= beamRange; i++) {
        let locationsToCheck = this.treeLocations(tree, i);
        let j = i;
        // if (tree.x + i > beamRange) {
        //   const degree = tree.x + i - beamRange;
        //   j -= degree;
        //   console.info(`tree: (${tree.x}, ${tree.y}), i: ${i}, j: ${j}, beam: ${beamRange}, degree: ${degree}`);
        //   locationsToCheck = this.rotateCorners(locationsToCheck, degree);
        // }

        while (j > 0) {
          if (locationsToCheck.topRight.x <= indexExtrema.x && intersectionWith(
            trees,
            Object.values(locationsToCheck),
            (left: Point, right: Point) => left.x === right.x && left.y === right.y
          ).length === 3) {
            squareCount++;
          }

          locationsToCheck = this.rotateCorners(locationsToCheck);
          if (locationsToCheck.bottomLeft.x < 0)
            break;
          j--;
        }
      }
    }

    return squareCount;
  }
  checkOutOfBounds(corners: Point[]): boolean {
    return corners.some((point) => point.x < 0);
  }

  treeLocations(ulTree: Point, distance: number): Record<corners, Point> {
    return {
      'topRight': { x: ulTree.x + distance, y: ulTree.y },
      'bottomRight': { x: ulTree.x + distance, y: ulTree.y + distance },
      'bottomLeft': { x: ulTree.x, y: ulTree.y + distance }
    };
  }

  rotateCorners(corners: Record<corners, Point>, degree: number = 1): Record<corners, Point> {
    return {
      topRight: { x: corners.topRight.x - degree, y: corners.topRight.y + degree },
      bottomRight: { x: corners.bottomRight.x - (degree * 2), y: corners.bottomRight.y },
      bottomLeft: { x: corners.bottomLeft.x - degree, y: corners.bottomLeft.y - degree }
    };
  }

  printCorners(tree: Point, corners: Record<corners, Point>): void {
    console.info(`topLeft: (${tree.x}, ${tree.y}) topRight: (${corners.topRight.x}, ${corners.topRight.y})
      bottomLeft: (${corners.bottomLeft.x}, ${corners.bottomLeft.y}) bottomRight: (${corners.bottomRight.x}, ${corners.bottomRight.y})
      `)
  }
}