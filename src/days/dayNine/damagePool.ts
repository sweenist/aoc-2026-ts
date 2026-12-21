import { StackSet } from '../../extensions/array-extensions.ts';
import { Board } from './board.ts';
import { BoardNodule } from './boardNodule.ts';
import { junctionConnections, OppositeDirections } from './types.ts';
import type { Junction } from './types.ts';

export class DamagePool {
  constructor(pool: Set<string>, ports: StackSet<string>) {
    this.pool = pool;
    this.ports = ports;
    this.id = Array.from(pool).join(' ');
    this.portCount = ports.size;
  }

  id: string;
  pool: Set<string>;
  ports: StackSet<string>;
  portCount: number;
  portOfCall: string = '';
  lastVisitedPort: string = '';
  visitedPorts = new Set<string>();

  static buildDamagePool(damaged: BoardNodule, board: Board): DamagePool {
    const pool = new Set<string>(damaged.key);
    const ports = new StackSet<string>();

    this.getPoolsAndPorts(damaged, board, pool, ports);
    for (const port of ports) {
      console.info(`\tPort for Node Pool ${damaged.key} at ${port}`);
    }

    return new DamagePool(pool, ports);
  }

  static getPoolsAndPorts(damaged: BoardNodule, board: Board, pool: Set<string>, ports: StackSet<string>) {
    for (const { direction, node } of board.neighbors(damaged)) {
      console.info(`\tbuilding pool: ${direction}, ${node.key}: ${node.kind}`);
      if (!node.isDamaged && !node.isObstruction
        && junctionConnections[node.kind as Junction].includes(OppositeDirections[direction])) {
        if (!ports.has(node.key))
          ports.push(node.key);
      }
      else if (node.isDamaged && !pool.has(node.key)) {
        pool.add(node.key);
        this.getPoolsAndPorts(node, board, pool, ports);
      }
    }
  }

  hasNode(nodeKey: string): boolean {
    return this.id.indexOf(nodeKey) !== -1;
  }

  setPortOfCall(key: string) {
    this.portOfCall = key;
    this.lastVisitedPort = key;
    this.visitedPorts.add(this.portOfCall);
    if (!this.ports.has(key))
      throw new Error(`Expected ${key} to be in ${Array.from(this.ports).join(', ')}`);
  }
}
