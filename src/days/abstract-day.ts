import { readFileSync } from "node:fs"
import path from "node:path"
import { log } from "../utils.ts";

export abstract class AbstractDay {

  constructor() { }

  abstract partOne(example: boolean): number

  abstract partTwo(example: boolean): number

  get inputFilePath(): string {
    const rootPath = path.resolve(import.meta.dirname, '../..');
    return path.join(rootPath, 'inputs');
  }

  printAnswer(part: 1 | 2, example: boolean): void {
    const answer = part === 1
      ? this.partOne(example)
      : this.partTwo(example);
    log.warn(`The answer to Day 1 Part ${part} ${example ? '(example)' : ''} is ${answer}`);
  }

  readFile<T>(day: number, example: boolean): T {
    const filePath = path.join(this.inputFilePath, `day${day}${example ? '.example' : ''}`);
    const contents = readFileSync(filePath, "utf8");
    if (contents.length === 0)
      throw new Error('File should not be empty');

    const lines = contents.split(/\r\n|\n|\r/);
    if (lines.at(-1) === "")
      lines.pop();
    return lines.length === 1
      ? lines[0] as T
      : lines as T;
  }
}
