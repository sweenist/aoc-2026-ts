import { StackSet } from '../../extensions/array-extensions.ts';
import { Board } from './board.ts';
import { BoardNodule } from './boardNodule.ts';
import { junctionConnections, OppositeDirections } from './types.ts';
import type { Direction, Junction } from './types.ts';

interface PoolPort {
  id: string;
  poolId: string;
  damagedNodeKey: string;
  damagedDirection: Direction;
  fixedNodeKey: string;
  fixedDirection: Direction;
}

interface PoolPath {
  entryPortId: string;
  exitPortId: string;
  damagedNodeKeys: string[];
  assignments: Map<string, Junction>;
}

export class DamagePool {
  constructor(pool: Set<BoardNodule>, board: Board) {
    this.nodes = pool;
    this.pool = new Set<string>(Array.from(pool).map((n) => n.key));
    this.id = Array.from(this.pool).join('|');
    this.ports = this.buildPorts(board);
    this.id = Array.from(this.pool).join('|');
  }

  id: string;
  nodes: Set<BoardNodule>
  pool: Set<string>;
  ports: PoolPort[];
  visitedPorts = new StackSet<string>();

  static buildDamagePool(damaged: BoardNodule, board: Board): DamagePool {
    const pool = new Set<BoardNodule>([damaged]);

    this.buildPool(damaged, board, pool);

    return new DamagePool(pool, board);
  }

  static buildPool(damaged: BoardNodule, board: Board, pool: Set<BoardNodule>) {
    for (const { direction, node } of board.neighbors(damaged)) {
      console.info(`\tbuilding pool: ${direction}, ${node.key}: ${node.kind}`);
      if (node.isDamaged && !pool.has(node)) {
        pool.add(node);
        this.buildPool(node, board, pool);
      }
    }
  }

  private buildPorts(board: Board): PoolPort[] {
    const ports: PoolPort[] = []
    for (const node of this.nodes)
      for (const { direction, node: neighbor } of board.neighbors(node)) {
        if (
          !neighbor.isDamaged
          && !neighbor.isObstruction
          && junctionConnections[neighbor.kind as Junction].includes(OppositeDirections[direction])) {
          const fixedDirection = OppositeDirections[direction];
          ports.push({
            id: [node.key, direction, neighbor.key, fixedDirection].join('|'),
            poolId: this.id,
            damagedDirection: direction,
            damagedNodeKey: node.key,
            fixedDirection,
            fixedNodeKey: neighbor.key
          });
        }
      }
    return ports;
  }

  hasNode(nodeKey: string): boolean {
    return this.pool.has(nodeKey);
  }

  portsByDamagedNode(key: string): PoolPort[] {
    return this.ports.filter((pp) => pp.damagedNodeKey === key);
  }

  portsByFixedNode(key: string): PoolPort[] {
    return this.ports.filter((pp) => pp.fixedNodeKey === key);
  }
}
