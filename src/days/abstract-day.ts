import { readFileSync } from "node:fs"
import path from "node:path"

export abstract class AbstractDay {
  inputFilePath = path.join(import.meta.dirname, 'inputs');

  constructor() { }

  abstract partOne(example: boolean): number

  abstract partTwo(example: boolean): number

  readFile<T>(filePath: string): T[] {
    const contents = readFileSync(filePath, "utf8")
    if (contents.length === 0) return []

    const lines = contents.split(/\r\n|\n|\r/)
    if (lines.at(-1) === "") lines.pop()
    return lines as Array<T>;
  }
}
