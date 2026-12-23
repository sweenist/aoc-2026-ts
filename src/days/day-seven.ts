import { AbstractDay } from './abstract-day.ts';
import type { Example, Point } from '../types.ts';
import { halfDistance, log, pointDelta, shiftPoint } from '../utils.ts';

interface LocationParams {
  coefficient: string,
  location?: Point,
  offset?: Point,
  betweenA?: string,
  betweenB?: string,
  offsetTarget?: string,
}

type AlgebraPart = 'Offset' | 'A' | 'B' | 'ID';

class LocationInstructions {
  constructor(source: string, params: LocationParams) {
    this.coefficient = params.coefficient;
    this.source = source;
    this.location = params.location;
    this.offset = params.offset;
    this.betweenA = params.betweenA;
    this.betweenB = params.betweenB;
    this.offsetTarget = params.offsetTarget;
  }

  coefficient: string;
  offset?: Point;
  betweenA?: string;
  betweenB?: string;
  location?: Point;
  offsetTarget?: string

  source: string;

  hasComponent(component: string): boolean {
    return this.offsetTarget === component || this.betweenA === component || this.betweenB === component;
  }

  getComponent(part: string): AlgebraPart {
    if (this.offsetTarget === part)
      return 'Offset';
    else if (this.betweenA === part)
      return 'A';
    else if (this.betweenB === part)
      return 'B';
    else if (this.coefficient === part)
      return 'ID';
    else
      throw new Error(`${part} no exist here`);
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

    const result = this.algebra('X', instructions, new Set<string>());
    if (typeof result === 'boolean')
      throw new Error('Trouble finding X');
    return result;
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
          coefficient: isKnown[1],
          location: { x: Number(isKnown[2]), y: Number(isKnown[3]) }
        }));

      const isBetween = line.match(betweenPointRegex);
      if (isBetween)
        instructions.push(new LocationInstructions(line, {
          coefficient: isBetween[1],
          betweenA: isBetween[2],
          betweenB: isBetween[3],
        }));

      const isOffset = line.match(offsetPointRegex);
      if (isOffset)
        instructions.push(new LocationInstructions(line, {
          coefficient: isOffset[1],
          offset: { x: Number(isOffset[2]), y: Number(isOffset[3]) },
          offsetTarget: isOffset[4],
        }));
    }
    return instructions;
  }

  dig(id: string, instructions: LocationInstructions[]): Point {
    const instruction = instructions.find((x) => x.coefficient === id)!;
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
        throw new Error(`Instruction ${instruction.coefficient} was jank`);
      }
    }
    catch (err) {
      log.error(`Problem with instruction at id: ${instruction.coefficient}`);
      console.error(instruction.offset, instruction.offsetTarget);
      throw err;
    }
  }

  algebra(variable: string, instructions: LocationInstructions[], prevSource: Set<string>): Point | boolean {
    const candidates = instructions.filter((x) => x.coefficient === variable || x.hasComponent(variable));
    for (const instruction of candidates) {
      if (prevSource.has(instruction.source))
        continue;

      let component: AlgebraPart;
      component = instruction.getComponent(variable);

      prevSource.add(instruction.source);
      if (!instruction)
        throw new Error(`Instruction not valued ${variable}`);
      console.info(`Processing ${variable} from ${instruction.source} of ${component}`);

      switch (component) {
        case 'ID':
          if (instruction.location)
            return instruction.location;
          else if (instruction.offset && instruction.offsetTarget) {
            const targetValue = this.algebra(instruction.offsetTarget, instructions, prevSource);
            if (typeof targetValue === 'boolean')
              return targetValue;
            instruction.location = shiftPoint(targetValue, instruction.offset);
            return instruction.location;
          }
          else if (instruction.betweenA && instruction.betweenB) {
            const aValue = this.algebra(instruction.betweenA, instructions, prevSource);
            const bValue = this.algebra(instruction.betweenB, instructions, prevSource);
            if (typeof aValue === 'boolean' || typeof bValue === 'boolean')
              return bValue;
            instruction.location = halfDistance(aValue, bValue);
            return instruction.location;
          }
          else {
            throw new Error(`Instruction ${instruction.coefficient} was jank`);
          }
        case 'Offset':
          if (instruction.location)
            return instruction.location;
          else if (instruction.offset) {
            const targetValue = this.algebra(instruction.coefficient, instructions, prevSource);
            if (typeof targetValue === 'boolean')
              return targetValue;
            instruction.location = pointDelta(targetValue, instruction.offset!);
            return instruction.location;
          }
          else {
            throw new Error(`${variable} in Offset but had ${instruction.betweenA} and ${instruction.betweenA}`)
          }
        case 'A':
        case 'B':
          if (instruction.location)
            return instruction.location;
          else if (instruction.betweenA && instruction.betweenB) {
            const betweenValue = this.algebra(instruction.coefficient, instructions, prevSource);
            const outerValue = this.algebra(component === 'A' ? instruction.betweenB : instruction.betweenA, instructions, prevSource);
            if (typeof outerValue === 'boolean' || typeof betweenValue === 'boolean')
              return true;
            const halfDistance = pointDelta(outerValue, betweenValue);
            instruction.location = pointDelta(betweenValue, halfDistance);
            return instruction.location;
          }
          else {
            throw new Error(`${variable} in Between mode but had ${instruction.offset} and ${instruction.offsetTarget}`)
          }
      }
    }
    log.warn(`\tparsed all candidates: ${candidates.map((inst) => `${variable}=>${inst.source}`).join('\n\t\t')}`);
    return true;
  }
}