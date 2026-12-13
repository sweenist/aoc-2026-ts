import { AbstractDay } from './abstract-day.ts';
import type { Example, Point } from '../types.ts';
import { halfDistance, log, pointDelta, shiftPoint } from '../utils.ts';

interface LocationParams {
  id: string,
  location?: Point,
  offset?: Point,
  betweenA?: string,
  betweenB?: string,
  offsetTarget?: string,
}

type AlgebraPart = 'Offset' | 'A' | 'B' | 'ID';

class LocationInstructions {
  constructor(source: string, params: LocationParams) {
    this.id = params.id;
    this.source = source;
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

  source: string;

  hasComponent(id: string): boolean {
    return this.offsetTarget === id || this.betweenA === id || this.betweenB === id;
  }

  getComponent(id: string): AlgebraPart {
    if (this.offsetTarget === id)
      return 'Offset';
    else if (this.betweenA === id)
      return 'A';
    else if (this.betweenB === id)
      return 'B';
    return 'ID' //should never happen given implementation
  }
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

    return this.algebra('X', instructions, []);
  }

  processLines(input: string[]): LocationInstructions[] {
    const knownPointRegex = new RegExp(/^([A-Z]+) is at (\d+),(\d+)$/);
    const betweenPointRegex = new RegExp(/^([A-Z]+) is between ([A-Z]+) and ([A-Z]+)$/);
    const offsetPointRegex = new RegExp(/^([A-Z]+) is ([+-]\d+),([+-]\d+) from ([A-Z]+)$/);
    const instructions: LocationInstructions[] = [];

    for (const line of input) {
      const isKnown = line.match(knownPointRegex);
      if (isKnown)
        instructions.push(new LocationInstructions(line, {
          id: isKnown[1],
          location: { x: Number(isKnown[2]), y: Number(isKnown[3]) }
        }));

      const isBetween = line.match(betweenPointRegex);
      if (isBetween)
        instructions.push(new LocationInstructions(line, {
          id: isBetween[1],
          betweenA: isBetween[2],
          betweenB: isBetween[3],
        }));

      const isOffset = line.match(offsetPointRegex);
      if (isOffset)
        instructions.push(new LocationInstructions(line, {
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

  algebra(id: string, instructions: LocationInstructions[], visited: string[]): Point {
    let instruction = instructions.find((x) => x.id === id);
    let component: AlgebraPart = 'ID';

    if (instruction && visited.some((v) => v === instruction?.source)) {
      instruction = instructions.find((x) => x.hasComponent(id))!;
      component = instruction?.getComponent(id);
    }

    if (!instruction) {
      instruction = instructions.find((x) => x.hasComponent(id))!;
      component = instruction?.getComponent(id);
    }

    if (visited.some((v) => v === instruction.source))
      if (instruction.location)
        return instruction.location;
      else {
        visited.forEach((a) => console.info(`visited ${a}`));
        throw new Error(`Instruction ${id} in ${instruction.source} is not valid for ${component}?`);
      }

    visited.push(instruction.source);

    switch (component) {
      case 'ID':
        if (instruction.location)
          return instruction.location;
        else if (instruction.offset && instruction.offsetTarget) {
          const targetValue = this.algebra(instruction.id, instructions, visited);
          instruction.location = shiftPoint(targetValue, instruction.offset);
          return instruction.location;
        }
        else if (instruction.betweenA && instruction.betweenB) {
          const aValue = this.algebra(instruction.betweenA, instructions, visited);
          const bValue = this.algebra(instruction.betweenB, instructions, visited);
          instruction.location = halfDistance(aValue, bValue);
          return instruction.location;
        }
        else {
          throw new Error(`Instruction ${instruction.id} was jank`);
        }
      case 'Offset':
        if (instruction.location)
          return instruction.location;
        else if (instruction.offset) {
          const targetValue = this.algebra(instruction.id, instructions, visited);
          instruction.location = pointDelta(targetValue, instruction.offset!);
          return instruction.location;
        }
        else {
          throw new Error(`${id} in Offset but had ${instruction.betweenA} and ${instruction.betweenA}`)
        }
      case 'A':
      case 'B':
        if (instruction.location)
          return instruction.location;
        else if (instruction.betweenA && instruction.betweenB) {
          const betweenValue = this.algebra(instruction.id, instructions, visited);
          const outerValue = this.algebra(component === 'A' ? instruction.betweenB : instruction.betweenA, instructions, visited);
          const halfDistance = pointDelta(outerValue, betweenValue);
          instruction.location = pointDelta(betweenValue, halfDistance);
          return instruction.location;
        }
        else {
          throw new Error(`${id} in Between mode but had ${instruction.offset} and ${instruction.offsetTarget}`)
        }
    }
  }
}