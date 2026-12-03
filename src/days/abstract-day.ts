import { readFileSync } from "node:fs"
import path from "node:path"

export abstract class AbstractDay {

  constructor() { }

  abstract partOne(example: boolean): number

  abstract partTwo(example: boolean): number

  get inputFilePath(): string {
    const rootPath = path.resolve(import.meta.dirname, '../..');
    return path.join(rootPath, 'inputs');
  }

  readFile<T>(filePath: string): T[] {
    const contents = readFileSync(filePath, "utf8");
    if (contents.length === 0)
      throw new Error('File should not be empty');

    const lines = contents.split(/\r\n|\n|\r/);
    if (lines.at(-1) === "")
      lines.pop();
    return lines as Array<T>;
  }
}
