// src/editor/collaboration/crdt.ts

import type { Node } from '../core/schema';

// Lamport timestamp for causality tracking
export interface Timestamp {
  clientId: string;
  counter: number;
}

export function compareTimestamps(a: Timestamp, b: Timestamp): number {
  if (a.counter !== b.counter) return a.counter - b.counter;
  return a.clientId.localeCompare(b.clientId);
}

export function maxTimestamp(a: Timestamp, b: Timestamp): Timestamp {
  return compareTimestamps(a, b) > 0 ? a : b;
}

// Position identifier using fractional indexing
export interface Position {
  path: number[]; // Path to parent node
  index: string; // Fractional index between siblings
}

export type OperationType = 
  | 'insert'
  | 'delete'
  | 'format'
  | 'setAttribute';

export interface Operation {
  id: string;
  type: OperationType;
  timestamp: Timestamp;
  position?: Position;
  node?: Node;
  content?: string;
  mark?: string;
  attr?: { key: string; value: unknown };
  length?: number;
}

// Generate fractional index between two positions
function generatePosition(before: string | null, after: string | null): string {
  const BASE = 36;
  const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz';

  if (!before && !after) {
    return 'g'; // Middle of alphabet
  }

  if (!before) {
    // Generate before 'after'
    const firstChar = after![0] || '0';
    const charIndex = DIGITS.indexOf(firstChar);
    if (charIndex > 0) {
      return DIGITS[Math.floor(charIndex / 2)] || '0';
    }
    return '0' + generatePosition(null, after!.slice(1) || null);
  }

  if (!after) {
    // Generate after 'before'
    const lastChar = before[before.length - 1] || 'z';
    const charIndex = DIGITS.indexOf(lastChar);
    if (charIndex < DIGITS.length - 1) {
      return before.slice(0, -1) + DIGITS[charIndex + 1];
    }
    return before + 'g';
  }

  // Generate between before and after
  let i = 0;
  while (i < Math.min(before.length, after.length)) {
    const beforeChar = before[i] || '0';
    const afterChar = after[i] || 'z';
    const beforeIndex = DIGITS.indexOf(beforeChar);
    const afterIndex = DIGITS.indexOf(afterChar);

    if (beforeIndex + 1 < afterIndex) {
      return before.slice(0, i) + DIGITS[beforeIndex + 1];
    }

    if (beforeChar !== afterChar) {
      return before.slice(0, i + 1) + generatePosition(
        before.slice(i + 1) || null,
        null
      );
    }

    i++;
  }

  if (before.length < after.length) {
    return before + generatePosition(null, after.slice(before.length) || null);
  }

  return before + 'g';
}

export class CRDT {
  private clientId: string;
  private counter: number;
  private operations: Operation[];
  private tombstones: Set<string>; // Deleted operation IDs

  constructor(clientId: string) {
    this.clientId = clientId;
    this.counter = 0;
    this.operations = [];
    this.tombstones = new Set();
  }

  private nextTimestamp(): Timestamp {
    this.counter++;
    return { clientId: this.clientId, counter: this.counter };
  }

  createInsertOp(position: Position, node: Node): Operation {
    return {
      id: `${this.clientId}-${this.counter}`,
      type: 'insert',
      timestamp: this.nextTimestamp(),
      position,
      node,
    };
  }

  createDeleteOp(position: Position, length: number): Operation {
    return {
      id: `${this.clientId}-${this.counter}`,
      type: 'delete',
      timestamp: this.nextTimestamp(),
      position,
      length,
    };
  }

  createFormatOp(position: Position, mark: string): Operation {
    return {
      id: `${this.clientId}-${this.counter}`,
      type: 'format',
      timestamp: this.nextTimestamp(),
      position,
      mark,
    };
  }

  applyOperation(op: Operation): void {
    // Update clock
    if (op.timestamp.counter >= this.counter) {
      this.counter = op.timestamp.counter + 1;
    }

    // Add to operation log
    this.operations.push(op);

    if (op.type === 'delete') {
      this.tombstones.add(op.id);
    }
  }

  merge(other: CRDT): Operation[] {
    const newOps: Operation[] = [];
    const existingIds = new Set(this.operations.map(op => op.id));

    for (const op of other.operations) {
      if (!existingIds.has(op.id)) {
        this.applyOperation(op);
        newOps.push(op);
      }
    }

    // Sort operations by timestamp for deterministic replay
    this.operations.sort((a, b) => compareTimestamps(a.timestamp, b.timestamp));

    return newOps;
  }

  getDocument(): Node {
    // Replay all operations to construct current document state
    const root: Node = {
      type: 'document',
      id: 'root',
      children: [],
    };

    const appliedOps = this.operations.filter(
      op => !this.tombstones.has(op.id)
    );

    for (const op of appliedOps) {
      this.applyToDocument(root, op);
    }

    return root;
  }

  private applyToDocument(doc: Node, op: Operation): void {
    if (op.type === 'insert' && op.node && op.position) {
      this.insertNode(doc, op.position, op.node);
    } else if (op.type === 'delete' && op.position) {
      this.deleteNode(doc, op.position);
    } else if (op.type === 'format' && op.position && op.mark) {
      this.formatNode(doc, op.position, op.mark);
    }
  }

  private insertNode(doc: Node, position: Position, node: Node): void {
    const parent = this.getNodeAtPath(doc, position.path);
    if (!parent || parent.type === 'text') return;

    // Find insertion index based on fractional position
    let insertIndex = 0;
    for (let i = 0; i < parent.children.length; i++) {
      const child = parent.children[i];
      if (child && child.type !== 'text') {
        const childPos = this.getPositionIndex(child);
        if (childPos && childPos < position.index) {
          insertIndex = i + 1;
        }
      }
    }

    parent.children.splice(insertIndex, 0, node);
  }

  private deleteNode(doc: Node, position: Position): void {
    const parent = this.getNodeAtPath(doc, position.path);
    if (!parent || parent.type === 'text') return;

    const index = parent.children.findIndex(
      child => child.type !== 'text' && this.getPositionIndex(child) === position.index
    );

    if (index !== -1) {
      parent.children.splice(index, 1);
    }
  }

  private formatNode(doc: Node, position: Position, mark: string): void {
    const node = this.getNodeAtPath(doc, position.path);
    if (!node || node.type !== 'text') return;

    // Add mark to text node
    if (!node.marks) {
      node.marks = [];
    }
    node.marks.push({ type: mark as 'bold' | 'italic' | 'code' | 'link' });
  }

  private getNodeAtPath(doc: Node, path: number[]): Node | null {
    let current: Node = doc;

    for (const index of path) {
      if (current.type === 'text') return null;
      const child = current.children[index];
      if (!child) return null;
      current = child;
    }

    return current;
  }

  private getPositionIndex(node: Node): string | null {
    if (node.type === 'text') return null;
    return (node.attrs?.['position'] as string) || null;
  }

  generatePosition(path: number[], beforeIndex: number | null, afterIndex: number | null): Position {
    const parent = this.getNodeAtPath({ type: 'document', id: 'root', children: [] } as Node, path);
    
    let before: string | null = null;
    let after: string | null = null;

    if (parent && parent.type !== 'text') {
      if (beforeIndex !== null && parent.children[beforeIndex]) {
        const beforeNode = parent.children[beforeIndex];
        before = beforeNode && beforeNode.type !== 'text' 
          ? this.getPositionIndex(beforeNode) 
          : null;
      }

      if (afterIndex !== null && parent.children[afterIndex]) {
        const afterNode = parent.children[afterIndex];
        after = afterNode && afterNode.type !== 'text'
          ? this.getPositionIndex(afterNode)
          : null;
      }
    }

    return {
      path,
      index: generatePosition(before, after),
    };
  }

  clone(): CRDT {
    const clone = new CRDT(this.clientId);
    clone.counter = this.counter;
    clone.operations = [...this.operations];
    clone.tombstones = new Set(this.tombstones);
    return clone;
  }
}