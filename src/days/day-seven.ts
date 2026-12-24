import { AbstractDay } from './abstract-day.ts';
import type { Example, Point } from '../types.ts';
import { halfDistance, log, pointDelta, shiftPoint } from '../utils.ts';
import { compact } from 'es-toolkit';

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

  getOtherCoefficients(component: string): string[] {
    if (this.coefficient === component)
      return compact([this.betweenA, this.betweenB, this.offsetTarget]);
    else if (this.betweenA === component)
      return [this.coefficient, this.betweenB!];
    else if (this.betweenB === component)
      return [this.coefficient, this.betweenA!];
    else if (this.offsetTarget === component)
      return [this.coefficient];
    else
      throw new Error('No coefficient to find');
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

    const result = this.solvePart2('X', instructions);
    if (typeof result === 'boolean')
      throw new Error('Trouble finding X');
    return { x: 0, y: 0 };//result;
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

  solvePart2(variable: string, instructions: LocationInstructions[]): Point | undefined {
    const equations = new Set<string>();
    const checkedVariables = new Set<string>();
    this.search(variable, instructions, equations, checkedVariables);

    const instructionSubSet = instructions.filter((inst) => equations.has(inst.source));
    return this.algebra(variable, instructionSubSet, new Set<string>());
  }

  search(coefficient: string, instructions: LocationInstructions[], equationSet: Set<string>, variableSet: Set<string>) {
    if (variableSet.has(coefficient))
      return;
    variableSet.add(coefficient);

    const equations = instructions.filter((x) => x.coefficient === coefficient || x.hasComponent(coefficient))!;
    for (const equation of equations) {
      if (equationSet.has(equation.source))
        continue
      equationSet.add(equation.source);

      for (const nextVar of equation.getOtherCoefficients(coefficient))
        this.search(nextVar, instructions, equationSet, variableSet);
    }
  }

  algebra(variable: string, instructions: LocationInstructions[], prevSource: Set<string>): Point | undefined {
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
            const targetValue = this.algebra(instruction.offsetTarget, instructions, prevSource)!;
            if (targetValue === undefined)
              break;
            instruction.location = shiftPoint(targetValue, instruction.offset);
            return instruction.location;
          }
          else if (instruction.betweenA && instruction.betweenB) {
            const aValue = this.algebra(instruction.betweenA, instructions, prevSource)!;
            const bValue = this.algebra(instruction.betweenB, instructions, prevSource)!;
            if (aValue === undefined || bValue === undefined)
              break;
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
            const targetValue = this.algebra(instruction.coefficient, instructions, prevSource)!;
            if (!targetValue)
              break;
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
            if (outerValue === undefined || betweenValue === undefined)
              break;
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
  }
}