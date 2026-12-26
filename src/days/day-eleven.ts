import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example } from '../types.ts';
import { reverse } from 'es-toolkit/compat';
import { log } from '../utils.ts';

type Operation = 'ADD' | 'SUBTRACT';
type Comparator = '<' | '>';

class Assembler {
  constructor(source: string, x: number, operation: Operation, conditional?: string) {
    this.x = x;
    this.operation = operation;
    this.source = source;
    if (conditional) {
      const parts = conditional.split(' ');
      this.comparator = parts[0] as Comparator;
      this.conditionalValue = Number(parts[1]);
    }
  }

  x: number;
  operation: Operation;
  conditionalValue?: number;
  comparator?: Comparator;
  source: string;

  action(value: number): number {
    if (this.comparator && !this.canDo(value)) {
      return value;
    }
    switch (this.operation) {
      case 'ADD':
        return value + this.x;
      case 'SUBTRACT':
        return this.x - value;
    }
  }

  debug(value: number): number {
    let infoString = ''
    let nextValue: number;

    switch (this.operation) {
      case 'ADD':
        nextValue = value + this.x;
        infoString = infoString.concat(`${nextValue} = ${this.x} + ${value}`);
        break;
      case 'SUBTRACT':
        nextValue = this.x - value;
        infoString = infoString.concat(`${nextValue} = ${value}- ${this.x}`);
        break;
    }
    if (this.comparator) {
      infoString = infoString.concat(` if ${value} ${this.comparator} ${this.conditionalValue}`)
    }

    if (this.comparator && !this.canDo(value)) {
      log.warn(`${value} will not run in ${this.source}`)
      return value;
    }

    console.info(infoString);
    return nextValue;
  }

  invert(value: number): number {
    let nextValue: number;
    let infoString = ''
    switch (this.operation) {
      case 'ADD':
        nextValue = value - this.x;
        infoString = infoString.concat(`${value} = ${this.x} + ${nextValue}`);
        break;
      case 'SUBTRACT':
        nextValue = this.x - value;
        infoString = infoString.concat(`${value} = ${nextValue}- ${this.x}`);
        break;
    }
    if (this.comparator) {
      infoString = infoString.concat(` if ${nextValue} ${this.comparator} ${this.conditionalValue}`)
    }
    console.info(infoString);

    if (this.comparator && !this.canDo(nextValue)) {
      return value;
    }
    return nextValue;
  }

  canDo(value: number): boolean {
    switch (this.comparator) {
      case '<':
        return value < this.conditionalValue!;
      case '>':
        return value > this.conditionalValue!;
      default:
        return true;
    }
  }
}

export class DayEleven extends AbstractDay {

  override partOne(example: Example): Answer {
    const instructions = this.parseInstructions(this.readFile<string[]>(11, example));
    return this.program(-82558302160914, instructions);
  }

  override partTwo(example: Example): Answer {
    const instructions = this.parseInstructions(this.readFile<string[]>(11, example));
    const valid = [412, 415, 416, 421, 422, 423, 424, 429, 430, 433, 438, 441, 442, 447,
      448, 449, 450, 455, 456, 459, 460, 463, 464, 469, 470, 471, 472, 477,
      478, 481, 486, 489, 490, 495, 496, 497, 498, 503, 504, 507];
    for (const v of valid) {
      this.program(v, instructions, true);
      console.info('\n------------\n');
    }
    return this.disassemble(2026, instructions);
  }

  parseInstructions(input: string[]): Assembler[] {
    const returnAssembly: Assembler[] = []
    for (const line of input) {
      const conditionalREx = new RegExp(/if acc ([<|>] -?\d+)$/);
      const additiveREx = new RegExp(/^acc = acc \+ (-?\d+)/);
      const subtractiveREx = new RegExp(/^acc = (-?\d+) - acc/);

      const conditionalMatches = line.match(conditionalREx);
      const additiveMatches = line.match(additiveREx);
      const subtractiveMatches = line.match(subtractiveREx);

      const x = (additiveMatches && Number(additiveMatches[1]))
        || (subtractiveMatches && Number(subtractiveMatches[1]));
      const operation: Operation = additiveMatches ? 'ADD' : 'SUBTRACT';
      const conditional = conditionalMatches && conditionalMatches[1];
      returnAssembly.push(new Assembler(line, x!, operation, conditional ?? undefined));
    }
    return returnAssembly;
  }

  program(input: number, instructionSet: Assembler[], debug = false): number {
    let acc = input;
    for (const assembler of instructionSet)
      acc = debug ? assembler.debug(acc) : assembler.action(acc);

    return acc;
  }

  disassemble(output: number, instructionSet: Assembler[]): number {
    let acc = output;
    const backStack = reverse(instructionSet);
    for (const instruction of backStack)
      acc = instruction.invert(acc);
    return acc;
  }
}
