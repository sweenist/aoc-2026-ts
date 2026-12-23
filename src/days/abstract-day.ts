import { readFileSync } from "node:fs"
import path from "node:path"
import { log } from "../utils.ts";
import type { Answer, Example } from "../types.ts";

export abstract class AbstractDay {

  constructor() { }

  abstract partOne(example: Example): Answer

  abstract partTwo(example: Example): Answer

  get inputFilePath(): string {
    const rootPath = path.resolve(import.meta.dirname, '../..');
    return path.join(rootPath, 'inputs');
  }

  printAnswer(day: number, part: 1 | 2, example: Example): void {
    const answer = part === 1
      ? this.partOne(example)
      : this.partTwo(example);
    if (typeof answer === "number" || typeof answer === 'bigint' || typeof answer === "string")
      log.warn(`The answer to Day ${day} Part ${part} ${example ? '(example) ' : ''}is ${answer}`);
    else
      log.warn(`The answer to Day ${day} Part ${part} ${example ? '(example) ' : ''}is ${answer.x},${answer.y}`);
  }

  readFile<T>(day: number, example: Example): T {
    let exampleSlug = example ? '.example' : '';
    exampleSlug = Number.isInteger(example) ? `${exampleSlug}.${example}` : exampleSlug;
    const filePath = path.join(this.inputFilePath, `day${day}${exampleSlug}`);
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
