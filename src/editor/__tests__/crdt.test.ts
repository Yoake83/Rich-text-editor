import { describe, it, expect } from 'vitest';
import { CRDT, compareTimestamps } from '../collaboration/crdt';

describe('CRDT', () => {
  it('should create operations with incrementing timestamps', () => {
    const crdt = new CRDT('client-1');
    
    const op1 = crdt.createInsertOp(
      { path: [0], index: 'a' },
      { type: 'text', text: 'Hello' }
    );
    
    const op2 = crdt.createInsertOp(
      { path: [0], index: 'b' },
      { type: 'text', text: 'World' }
    );
    
    expect(op1.timestamp.counter).toBe(1);
    expect(op2.timestamp.counter).toBe(2);
  });

  it('should merge operations from different clients', () => {
    const client1 = new CRDT('client-1');
    const client2 = new CRDT('client-2');
    
    const op1 = client1.createInsertOp(
      { path: [0], index: 'a' },
      { type: 'text', text: 'A' }
    );
    
    const op2 = client2.createInsertOp(
      { path: [0], index: 'b' },
      { type: 'text', text: 'B' }
    );
    
    client1.applyOperation(op1);
    client2.applyOperation(op2);
    
    const newOps = client1.merge(client2);
    
    expect(newOps).toHaveLength(1);
    expect(newOps[0]?.id).toBe(op2.id);
  });

  it('should maintain causality with timestamps', () => {
    const ts1 = { clientId: 'a', counter: 1 };
    const ts2 = { clientId: 'b', counter: 2 };
    const ts3 = { clientId: 'c', counter: 1 };
    
    expect(compareTimestamps(ts1, ts2)).toBeLessThan(0);
    expect(compareTimestamps(ts2, ts1)).toBeGreaterThan(0);
    expect(compareTimestamps(ts1, ts3)).toBeLessThan(0); // Same counter, compare clientId
  });
});