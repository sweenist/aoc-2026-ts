import { AbstractDay } from './abstract-day.ts';
import type { Example, Point } from '../types.ts';
import { halfDistance, log, shiftPoint } from '../utils.ts';
import { compact } from 'es-toolkit';

interface LocationParams {
  coefficient: string,
  location?: Point,
  offset?: Point,
  betweenA?: string,
  betweenB?: string,
  offsetTarget?: string,
}

type Equation = {
  terms: Map<string, number>,
  x: number,
  y: number
};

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
  cascades = new Map<string, Equation>();
  cache = new Map<string, Equation>();

  override partOne(example: Example): Point {
    const lines = this.readFile<string[]>(7, example);
    const instructions = this.processLines(lines);

    return this.dig('SHOVEL', instructions);
  }

  override partTwo(example: Example): Point {
    const lines = this.readFile<string[]>(7, example);
    this.processPart2Lines(lines);
    console.info('lines processed');

    const result = this.solve('X');
    return { x: result.x, y: result.y };
  }

  processLines(input: string[]): LocationInstructions[] {
    const knownPointRegex = new RegExp(/^([A-Z]+) is at (\d+),(\d+)$/);
    const betweenPointRegex = new RegExp(/^([A-Z]+) is between ([A-Z]+) and ([A-Z]+)$/);
    const offsetPointRegex = new RegExp(/^([A-Z]+) is ([+-]\d+),([+-]\d+) from ([A-Z]+)$/);
    const instructions: LocationInstructions[] = [];

    for (const line of input) {
      const isKnown = line.match(knownPointRegex);
      if (isKnown) {
        const coefficient = isKnown[1];
        const location = { x: Number(isKnown[2]), y: Number(isKnown[3]) };
        instructions.push(new LocationInstructions(line, {
          coefficient,
          location
        }));
      }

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

  processPart2Lines(input: string[]) {
    const knownRegex = new RegExp(/at (-?\d+),(-?\d+)$/);
    const betweenRegex = new RegExp(/between ([A-Z]+) and ([A-Z]+)$/);
    const offsetRegex = new RegExp(/([+-]\d+),([+-]\d+) from ([A-Z]+)$/);

    for (const line of input) {
      const [name, instruction] = line.split(' is ');
      const equation: Equation = { terms: new Map([[name, 1]]), x: 0, y: 0 };

      const known = instruction.match(knownRegex);
      const offset = instruction.match(offsetRegex);
      const betweens = instruction.match(betweenRegex);

      if (known) {
        equation.x = Number(known[1]);
        equation.y = Number(known[2]);
      }
      else if (offset) {
        this.addTerm(equation.terms, offset[3], -1);
        equation.x = Number(offset[1])
        equation.y = Number(offset[2])
      }
      else if (betweens) {
        this.addTerm(equation.terms, name, 1)
        this.addTerm(equation.terms, betweens[1], -1);
        this.addTerm(equation.terms, betweens[2], -1);
      }
      else
        log.warn(`Wasn't able to process ${line}`);

      while (equation.terms.size > 0) {
        const variable = [...equation.terms.keys()].sort()[0];
        const coefficient = equation.terms.get(variable)!;
        const cascade = this.cascades.get(variable);

        if (!cascade) {
          for (const [term, value] of equation.terms)
            equation.terms.set(term, value / coefficient);

          equation.x /= coefficient;
          equation.y /= coefficient;
          this.cascades.set(variable, equation);
          break;
        }
        for (const [term, value] of cascade.terms) {
          this.addTerm(equation.terms, term, -coefficient * value);
        }
        equation.x -= coefficient * cascade.x;
        equation.y -= coefficient * cascade.y;
      }
      if (equation.terms.size === 0
        && (Math.abs(equation.x) > Number.EPSILON || Math.abs(equation.y) > Number.EPSILON))
        throw new Error(`equation ${line} had a problem ${equation.x}, ${equation.y}`);
    }
  }

  addTerm(terms: Map<string, number>, name: string, value: number) {
    const coefficient = (terms.get(name) ?? 0) + value;
    if (Math.abs(coefficient) < Number.EPSILON)
      terms.delete(name);
    else
      terms.set(name, coefficient);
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

  solve(variable: string): Equation {
    const cached = this.cache.get(variable);
    if (cached)
      return cached;

    const cascade = this.cascades.get(variable);
    if (!cascade)
      return { terms: new Map([[variable, 1]]), x: 0, y: 0 };

    const result: Equation = { terms: new Map(), x: 0, y: 0 };
    for (const [term, coefficient] of cascade.terms) {
      if (term === variable)
        continue;

      const equation = this.solve(term);
      result.x -= coefficient * equation.x;
      result.y -= coefficient * equation.y;

      for (const [name, value] of equation.terms) {
        this.addTerm(result.terms, name, -coefficient * value);
      }
    }
    this.cache.set(variable, result);
    return result;
  }
}