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

type ResolvedVariables = {
  value?: Point;
  isProliferated: boolean;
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

    const result = this.solvePart2('X', instructions);
    return result ?? { x: 0, y: 0 };
  }

  processedEquations: Map<string, ResolvedVariables> = new Map<string, ResolvedVariables>();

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
        this.processedEquations.set(coefficient, { value: location, isProliferated: false });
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
    for (const eq of instructions.filter((x) => x.location === undefined)) {
      if (!this.processedEquations.has(eq.coefficient))
        this.processedEquations.set(eq.coefficient, { isProliferated: false });
      if (eq.offsetTarget && !this.processedEquations.has(eq.offsetTarget))
        this.processedEquations.set(eq.offsetTarget, { isProliferated: false });
      if (eq.betweenA && !this.processedEquations.has(eq.betweenA))
        this.processedEquations.set(eq.betweenA, { isProliferated: false });
      if (eq.betweenB && !this.processedEquations.has(eq.betweenB))
        this.processedEquations.set(eq.betweenB, { isProliferated: false });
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

  solvePart2(variable: string, instructions: LinearAlgebra[]): Point {
    const equations = new Set<string>();
    const checkedVariables = new Set<string>();
    this.search(variable, instructions, equations, checkedVariables);

    const instructionSubSet = instructions.filter((inst) => equations.has(inst.source));
    this.linearSolvency(instructionSubSet);
    for (const inst of instructionSubSet) {
      console.info(`${inst.source}||${inst.coefficient}: ${inst.location?.x},${inst.location?.y}`);
      if (inst.offset)
        console.info(`\t\tOffset: ${inst.offsetTarget}: ${inst.offset?.x},${inst.offset?.y} | ${inst.offsetResult?.x},${inst.offsetResult?.y}`);
      if (inst.betweenA)
        console.info(`\t\tBetween: ${inst.betweenA} & ${inst.betweenB}: ${inst.aValue?.x},${inst.aValue?.y} | ${inst.bValue?.x},${inst.bValue?.y}`);

    }
    return this.processedEquations.get(variable)?.value ?? { x: 0, y: 0 };
  }

  search(coefficient: string, instructions: LinearAlgebra[], equationSet: Set<string>, variableSet: Set<string>) {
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

  linearSolvency(instructionSubSet: LinearAlgebra[]) {
    this.propagateInitiallyKnownVariables(instructionSubSet);

    while (this.solve(instructionSubSet)) {
      const proliferated = Array.from(this.processedEquations.entries())
        .filter((x) => x[1].isProliferated)
        .map((x) => `${x[0]}: ${x[1].value?.x},${x[1].value?.y}`);
      console.info('loop')

      console.info(`${proliferated.join('\n')}`);
    }
    console.info(`Locations: ${instructionSubSet.filter((x) => x.location !== undefined).map((s) => `${s.source} => ${s.location?.x}, ${s.location?.y}`).join('\n\t')}`, instructionSubSet.filter((x) => x.location !== undefined).length);

    // console.info(`Betweens:\n\t${instructionSubSet
    //   .filter((x) => x.aValue !== undefined || x.bValue !== undefined)
    //   .map((x) => `${x.source} A:  ${x.betweenA} -> ${x.aValue?.x},${x.aValue?.y} B: ${x.betweenB} -> ${x.bValue?.x},${x.bValue?.y} Location: ${x.location?.x},${x.location?.y}`).join('\n\t')}`);
  }

  private propagateInitiallyKnownVariables(instructionSubSet: LinearAlgebra[]) {
    const known = instructionSubSet.filter((inst) => inst.location !== undefined);

    for (const solved of known) {
      for (const modified of instructionSubSet
        .filter((inst) => inst.hasComponent(solved.coefficient) && inst.location === undefined)) {
        modified.setComponent(solved.coefficient, solved.location!);
        if (modified.location !== undefined) {
          this.processedEquations.set(modified.coefficient, { value: modified.location, isProliferated: false });
        }
      }
    }
  }

  solve(instructionSubSet: LinearAlgebra[]): boolean {
    const knownVariable = Array.from(this.processedEquations.entries())
      .filter((x) => x[1].value !== undefined && !x[1].isProliferated)
      .map((x) => ({ coefficient: x[0], location: x[1].value! }));

    const processed = [];
    let found = false;
    for (const solved of knownVariable) {
      for (const modified of instructionSubSet
        .filter((inst) => inst.hasComponent(solved.coefficient) && inst.location === undefined)) {
        processed.push(solved.coefficient);
        modified.setComponent(solved.coefficient, solved.location!);
        if (modified.location !== undefined) {
          found = true;
          this.processedEquations.set(modified.coefficient, { value: modified.location, isProliferated: false });
        }
      }
    }

    const foundOffsest = this.processSameOffsets(instructionSubSet);
    this.validateBetweens(instructionSubSet);

    for (const p of processed) {
      (this.processedEquations.get(p))!.isProliferated = true;
    }
    return found || foundOffsest;
  }

  processSameOffsets(instructions: LinearAlgebra[]): boolean {
    const offsetEquations = instructions.filter((x) => x.offset !== undefined);
    const matchedOffsets = Object.groupBy(offsetEquations, (item) => String(`${item.offset!.x},${item.offset!.y}`));

    let found = false;
    for (const key of Array.from(Object.keys(matchedOffsets))) {
      const blah = matchedOffsets[key]!;
      if (blah.length > 1 && blah.some((b) => b.location !== undefined)) {
        const defined = blah.find((x) => x.location !== undefined)!;
        const sameOffsetTargets = blah.filter((x) => x.location === undefined && x.coefficient === defined?.coefficient);
        for (const samesies of sameOffsetTargets) {
          samesies.setComponent(samesies.offsetTarget!, defined.offsetResult!)
          this.processedEquations.set(samesies.offsetTarget!, { value: samesies.location, isProliferated: false });
          found = true;
        }
        // console.info(`key: ${key}\n\t${blah.map((x) => `${x.coefficient}: ${x.offset?.x},${x.offset?.y} ${x.offsetTarget}: ${x.offsetResult?.x},${x.offsetResult?.y} loc: ${x.location?.x}, ${x.location?.y}`).join('\n\t')}`)
      }
    }
    return found;
  }

  validateBetweens(instructions: LinearAlgebra[]) {
    const partials = instructions.filter((x) => x.aValue !== undefined || x.bValue !== undefined);

    for (const part of partials) {
      const coefficient = this.processedEquations.get(part.coefficient);
      const a = this.processedEquations.get(part.betweenA!);
      const b = this.processedEquations.get(part.betweenB!);
      if ([coefficient, a, b].filter((x) => x?.value !== undefined).length > 1) {
        if (coefficient?.value !== undefined && part.location === undefined)
          part.setComponent(part.coefficient, coefficient.value);

        this.processedEquations.set(part.betweenA!, { value: part.aValue !== undefined ? part.aValue : a?.value, isProliferated: false });
        this.processedEquations.set(part.betweenB!, { value: part.bValue !== undefined ? part.bValue : b?.value, isProliferated: false });
        // console.info(`Coefficient: ${part.coefficient} => ${coefficient?.value?.x},${coefficient?.value?.y} ${part.location?.x},${part.location?.y}`);
        // console.info(`\tA: ${part.betweenA} => ${a?.value?.x}, ${a?.value?.y} ${part.aValue?.x}, ${part.aValue?.y}`);
        // console.info(`\tB: ${part.betweenB}=> ${b?.value?.x}, ${b?.value?.y} ${part.bValue?.x}, ${part.bValue?.y}`);
      }
    }
  }
}