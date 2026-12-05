import { Point } from "./types.ts";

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

export const manhattanDistance = (pointA: Point, pointB: Point): number => {
  return Math.abs(pointA.x - pointB.x) + Math.abs(pointA.y - pointB.y);
}