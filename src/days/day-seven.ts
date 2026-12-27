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

class LinearAlgebra {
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
  offsetTarget?: string;
  betweenA?: string;
  betweenB?: string;

  location?: Point;
  offset?: Point;
  source: string;

  aValue?: Point;
  bValue?: Point;
  offsetResult?: Point;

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

  setComponent(component: string, value: Point) {
    const componentType = this.getComponent(component);
    switch (componentType) {
      case 'Offset':
        this.offsetResult = value;
        break;
      case 'A':
        this.aValue = value;
        break;
      case 'B':
        this.bValue = value;
        break;
      case ('ID'):
        this.location = value;
        break;
      default:
        console.info(`Was not able to modify ${component} with ${value.x},${value.y} => ${this.source}`)
        break;
    }
    this.processModifications(componentType);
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

  private processModifications(component: AlgebraPart) {
    switch (component) {
      case 'Offset':
        this.location = shiftPoint(this.offset!, this.offsetResult!);
        break;
      case 'A':
      case 'B':
        if (this.aValue && this.bValue) {
          const location = shiftPoint(this.aValue, this.bValue);
          this.location = { x: location.x / 2, y: location.y / 2 };
        };
        break;
      case 'ID':
        this.alignBetweens();
        break;
      default:
        console.info(`Expected to modify ${this.source} with ${component}`);
    }
  }

  private alignBetweens() {
    if (this.location === undefined)
      throw new Error("can't get in here without a location value");
    if (this.aValue === undefined && this.bValue !== undefined) {
      const deltaX = this.bValue.x - this.location.x;
      const deltaY = this.bValue.y - this.location.y;
      this.aValue = { x: this.location.x - deltaX, y: this.location.y - deltaY };
    }
    else if (this.aValue !== undefined && this.bValue === undefined) {
      const deltaX = this.location.x - this.aValue.x;
      const deltaY = this.location.y - this.aValue.y;
      this.bValue = { x: this.location.x + deltaX, y: this.location.y + deltaY };
    }
  }
}

type InstructionConstructor<T> = new (source: string, params: LocationParams) => T;

export class DaySeven extends AbstractDay {

  override partOne(example: Example): Point {
    const lines = this.readFile<string[]>(7, example);
    const instructions = this.processLines<LocationInstructions>(LocationInstructions, lines);

    return this.dig('SHOVEL', instructions);
  }

  override partTwo(example: Example): Point {
    const lines = this.readFile<string[]>(7, example);
    const instructions = this.processLines<LinearAlgebra>(LinearAlgebra, lines);

    const result = this.solve('X', instructions);
    return result ?? { x: 0, y: 0 };
  }

  processLines<T extends LocationInstructions | LinearAlgebra>(Ctor: InstructionConstructor<T>, input: string[]): T[] {
    const knownPointRegex = new RegExp(/^([A-Z]+) is at (\d+),(\d+)$/);
    const betweenPointRegex = new RegExp(/^([A-Z]+) is between ([A-Z]+) and ([A-Z]+)$/);
    const offsetPointRegex = new RegExp(/^([A-Z]+) is ([+-]\d+),([+-]\d+) from ([A-Z]+)$/);
    const instructions: T[] = [];

    for (const line of input) {
      const isKnown = line.match(knownPointRegex);
      if (isKnown) {
        const coefficient = isKnown[1];
        const location = { x: Number(isKnown[2]), y: Number(isKnown[3]) };
        instructions.push(new Ctor(line, {
          coefficient,
          location
        }));
      }

      const isBetween = line.match(betweenPointRegex);
      if (isBetween)
        instructions.push(new Ctor(line, {
          coefficient: isBetween[1],
          betweenA: isBetween[2],
          betweenB: isBetween[3],
        }));

      const isOffset = line.match(offsetPointRegex);
      if (isOffset)
        instructions.push(new Ctor(line, {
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

  solve(instructions: LinearAlgebra[]) {

  }
}