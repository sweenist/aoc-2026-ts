//Add extensions methods to Array.prototype to enable the chaining I love so much

import type { Point } from "../types.ts";

declare global {
  interface Array<T> {
    pointsFromField(this: string[], fieldChars: string): Point[];
    getDimensions(this: T[], offset?: number): Point;
  }
}

Array.prototype.pointsFromField = function (this: string[], fieldChars: string): Point[] {
  const points: Point[] = [];
  for (let y = 0; y < this.length; y++) {
    for (let x = 0; x < this[y].length; x++) {
      if (fieldChars.includes(this[y][x])) {
        points.push({ x, y });
      }
    }
  }
  return points;
};

Array.prototype.getDimensions = function (this: any[], offset: number = 0): Point {
  return { x: this[0].length + offset, y: this.length + offset };
}