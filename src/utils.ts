import type { Point } from "./types";

export const toolkitPipe = (value: any, ...funcs: Function[]) => {
  return funcs.reduce((prev, func) => func(prev), value);
}

class Log {
  public warn = (message: string): void => {
    console.warn('\x1b[33m%s\x1b[0m', message);
  }

  public error = (message: string): void => {
    console.error('\x1b[31m%s\x1b[0m', message);
  }
}

const log = new Log();
export { log };

export const pointDelta = (og: Point, prime: Point): Point => {
  return { x: og.x - prime.x, y: og.y - prime.y };
};

export const shiftPoint = (point: Point, vector: Point): Point => {
  return { x: point.x + vector.x, y: point.y + vector.y };
}

export const halfDistance = (pointA: Point, pointB: Point): Point => {
  const x = pointB.x + (pointA.x - pointB.x) / 2;
  const y = pointB.y + (pointA.y - pointB.y) / 2;
  return { x, y };
}

export const pointToString = (point: Point): string => {
  return `${point.x},${point.y}`;
}

export const countCharacterOccurance = (str: string, char: string): number => {
  let count = 0;
  for (const c of str) {
    if (c === char)
      count++;
  }
  return count;
}

export const encodePosition = (point: Point, width: number) => {
  return point.y * width + point.x;
}

export const decode = (curr: number, width: number): Point => {
  const x = curr % width
  const y = (curr - x) / width;
  return { x: Number(x), y: Number(y) };
}