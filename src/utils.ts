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