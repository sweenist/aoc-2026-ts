//Add extensions methods to Array.prototype to enable the chaining I love so much

import { vec, Vector } from "excalibur";
import type { Point } from "../types.ts";

declare global {
  interface Array<T> {
    pointsFromField(this: string[], fieldChars: string): Point[];
    vectorsFromField(this: string[], fieldChars: string): Vector[];
    getDimensions(this: string[]): Point;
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

Array.prototype.vectorsFromField = function (this: string[], fieldChars: string): Vector[] {
  const vectors: Vector[] = [];
  for (let y = 0; y < this.length; y++) {
    for (let x = 0; x < this[y].length; x++) {
      if (fieldChars.includes(this[y][x])) {
        vectors.push(vec(x, y));
      }
    }
  }
  return vectors;
};

Array.prototype.getDimensions = function (this: string[]): Point {
  return { x: this[0].length, y: this.length };
}