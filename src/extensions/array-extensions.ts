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

export class BinaryHeap<T extends { f: number }> {
  private items: T[] = [];
  private readonly compare: (a: T, b: T) => number;

  constructor(compare: (a: T, b: T) => number = (a, b) => a.f - b.f) {
    this.compare = compare;
  }

  get size() {
    return this.items.length;
  }

  push(item: T) {
    const items = this.items;
    items.push(item);
    let i = items.length - 1;
    while (i > 0) {
      const median = (i - 1) >> 1;
      if (this.compare(items[median], items[i]) <= 0)
        break;
      [items[median], items[i]] = [items[i], items[median]];
      i = median;
    }
  }

  pop(): T | undefined {
    const items = this.items;
    if (items.length === 0)
      return;

    const top = items[0];
    const bottom = items.pop()!;
    if (items.length > 0) {
      items[0] = bottom;
      let index = 0;
      const n = items.length;

      while (true) {
        const left = (index << 1) + 1;
        const right = left + 1;
        let smallest = index;

        if (left < n && this.compare(items[left], items[smallest]) < 0)
          smallest = left;
        if (right < n && this.compare(items[right], items[smallest]) < 0)
          smallest = right;
        if (smallest === index)
          break;

        [items[index], items[smallest]] = [items[smallest], items[index]];
        index = smallest;
      }
    }
    return top;
  }
}