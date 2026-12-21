import { StackSet } from '../../extensions/array-extensions.ts';
import { Board } from './board.ts';
import { BoardNodule } from './boardNodule.ts';
import { JunctionConnections, OppositeDirections } from './types.ts';
import type { PoolPort, Junction } from './types.ts';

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
    for (const { direction: _, node } of board.neighbors(damaged)) {
      if (node.isDamaged && !pool.has(node)) {
        // console.info(`\tbuilding pool: ${direction}, ${node.key}: ${node.kind}`);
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
          && JunctionConnections[neighbor.kind as Junction].includes(OppositeDirections[direction])) {
          const fixedDirection = OppositeDirections[direction];
          // console.info(`Building port: from ${node.key} to ${neighbor.key} path: ${neighbor.kind}`);
          // console.info(`\tdamaged direction: ${direction}; fixed direction ${fixedDirection}`)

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

  portById(key: string): PoolPort {
    return this.ports.find((pp) => pp.id === key)!;
  }

  portsByDamagedNode(key: string): PoolPort[] {
    return this.ports.filter((pp) => pp.damagedNodeKey === key);
  }

  portsByFixedNode(key: string): PoolPort[] {
    return this.ports.filter((pp) => pp.fixedNodeKey === key);
  }
}
