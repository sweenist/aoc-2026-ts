import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example } from '../types.ts';

type Operation = 'ADD' | 'SUBTRACT';
type Comparator = '<' | '>';

class Assembler {
  constructor(x: number, operation: Operation, conditional?: string) {
    this.x = x;
    this.operation = operation;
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
    return this.program(2026, instructions);
  }

  override partTwo(example: Example): Answer {
    return 0;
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
      returnAssembly.push(new Assembler(x!, operation, conditional ?? undefined));
    }
    return returnAssembly;
  }

  program(input: number, instructionSet: Assembler[]): number {
    let acc = input;
    for (const assembler of instructionSet)
      acc = assembler.action(acc);

    return acc;
  }
}
