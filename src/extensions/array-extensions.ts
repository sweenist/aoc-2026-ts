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

export class StackSet<T> implements Iterable<T> {
  private items: T[] = [];
  private seen = new Set<T>();

  constructor(items?: T | T[]) {
    if (items) {
      this.items = Array.isArray(items) ? items : [items];
      this.seen = new Set(this.items);
    }
  }

  push(item: T): boolean {
    if (this.seen.has(item))
      return false;
    this.seen.add(item);
    this.items.push(item);
    return true;
  }

  pop(): T | undefined {
    const item = this.items.pop();
    if (item)
      this.seen.delete(item);
    return item;
  }

  peek(): T | undefined {
    return this.items[this.items.length - 1];
  }

  has(item: T): boolean {
    return this.seen.has(item);
  }

  get size(): number {
    return this.items.length;
  }

  remove(item: T) {
    if (this.seen.delete(item)) {
      const index = this.items.indexOf(item);
      if (index !== -1) {
        this.items.splice(index, 1);
      }
    }
  }

  indexOf(item: T) {
    return this.items.indexOf(item);
  }

  *[Symbol.iterator](): Iterator<T> {
    for (let curr of this.items)
      yield curr;
  }

  rollback(item: T) {
    const index = this.items.indexOf(item);
    if (index !== -1) {
      this.items.splice(index + 1);
      this.seen = new Set(this.items);
    }
  }
}