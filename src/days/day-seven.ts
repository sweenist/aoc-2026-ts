import { AbstractDay } from './abstract-day.ts';
import type { Example, Point } from '../types.ts';
import { halfDistance, log, shiftPoint } from '../utils.ts';

interface LocationParams {
  id: string,
  location?: Point,
  offset?: Point,
  betweenA?: string,
  betweenB?: string,
  offsetTarget?: string,
}

class LocationInstructions {
  constructor(params: LocationParams) {
    this.id = params.id;
    this.location = params.location;
    this.offset = params.offset;
    this.betweenA = params.betweenA;
    this.betweenB = params.betweenB;
    this.offsetTarget = params.offsetTarget;
  }

  id: string;
  offset?: Point;
  betweenA?: string;
  betweenB?: string;
  location?: Point;
  offsetTarget?: string
}

export class DaySeven extends AbstractDay {

  override partOne(example: Example): Point {
    const lines = this.readFile<string[]>(7, example);
    const instructions = this.processLines(lines);

    return this.dig('SHOVEL', instructions);
  }

  override partTwo(example: Example): Point {
    const lines = this.readFile<string[]>(7, example);
    const instructions = this.processLines(lines);

    return this.dig2('X', instructions);
  }

  processLines(input: string[]): LocationInstructions[] {
    const knownPointRegex = new RegExp(/^([A-Z]+) is at (\d+),(\d+)$/);
    const betweenPointRegex = new RegExp(/^([A-Z]+) is between ([A-Z]+) and ([A-Z]+)$/);
    const offsetPointRegex = new RegExp(/^([A-Z]+) is ([+-]\d+),([+-]\d+) from ([A-Z]+)$/);
    const instructions: LocationInstructions[] = [];

    for (const line of input) {
      const isKnown = line.match(knownPointRegex);
      if (isKnown)
        instructions.push(new LocationInstructions({
          id: isKnown[1],
          location: { x: Number(isKnown[2]), y: Number(isKnown[3]) }
        }));

      const isBetween = line.match(betweenPointRegex);
      if (isBetween)
        instructions.push(new LocationInstructions({
          id: isBetween[1],
          betweenA: isBetween[2],
          betweenB: isBetween[3],
        }));

      const isOffset = line.match(offsetPointRegex);
      if (isOffset)
        instructions.push(new LocationInstructions({
          id: isOffset[1],
          offset: { x: Number(isOffset[2]), y: Number(isOffset[3]) },
          offsetTarget: isOffset[4],
        }));
    }
    return instructions;
  }

  dig(id: string, instructions: LocationInstructions[]): Point {
    const instruction = instructions.find((x) => x.id === id)!;
    try {
      if (instruction.location)
        return instruction.location;
      else if (instruction.offset && instruction.offsetTarget) {
        const targetValue = this.dig(instruction.offsetTarget, instructions);
        instruction.location = shiftPoint(targetValue, instruction.offset);
        return instruction.location;
      }
      else if (instruction.betweenA && instruction.betweenB) {
        const aValue = this.dig(instruction.betweenA, instructions);
        const bValue = this.dig(instruction.betweenB, instructions);
        instruction.location = halfDistance(aValue, bValue);
        return instruction.location;
      }
      else {
        throw new Error(`Instruction ${instruction.id} was jank`);
      }
    }
    catch (err) {
      log.error(`Problem with instruction at id: ${instruction.id}`);
      console.error(instruction.offset, instruction.offsetTarget);
      throw err;
    }
  }

  dig2(id: string, instructions: LocationInstructions[]): Point {
    const instruction = instructions.find((x) => x.id === id)!;
    if (instruction.location)
      return instruction.location;
    else if (instruction.offset && instruction.offsetTarget) {
      const targetValue = this.dig(instruction.id, instructions);
      instruction.location = shiftPoint(targetValue, instruction.offset);
      return instruction.location;
    }
    else if (instruction.betweenA && instruction.betweenB) {
      const aValue = this.dig(instruction.betweenA, instructions);
      const bValue = this.dig(instruction.betweenB, instructions);
      instruction.location = halfDistance(aValue, bValue);
      return instruction.location;
    }
    else {
      throw new Error(`Instruction ${instruction.id} was jank`);
    }
  }
}