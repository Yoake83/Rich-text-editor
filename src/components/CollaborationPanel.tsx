// src/components/CollaborationPanel.tsx

import React, { useState, useEffect } from 'react';
import { Editor } from './Editor';
import { CRDT, Operation } from '../editor/collaboration/crdt';
import type { Node } from '../editor/core/schema';

interface Client {
  id: string;
  name: string;
  color: string;
  crdt: CRDT;
  operations: Operation[];
}

export const CollaborationPanel: React.FC = () => {
  const [clients, setClients] = useState<Client[]>([
    {
      id: 'client-1',
      name: 'Alice',
      color: '#3b82f6',
      crdt: new CRDT('client-1'),
      operations: [],
    },
    {
      id: 'client-2',
      name: 'Bob',
      color: '#10b981',
      crdt: new CRDT('client-2'),
      operations: [],
    },
    {
      id: 'client-3',
      name: 'Carol',
      color: '#f59e0b',
      crdt: new CRDT('client-3'),
      operations: [],
    },
  ]);

  const [selectedClient, setSelectedClient] = useState(0);
  const [syncLog, setSyncLog] = useState<string[]>([]);

  // Simulate network delay for operations
  const [networkDelay, setNetworkDelay] = useState(100);

  const handleClientChange = (clientIndex: number, content: Node) => {
    // This would send operations to other clients in a real implementation
    const client = clients[clientIndex];
    if (!client) return;

    const logEntry = `${new Date().toLocaleTimeString()}: ${client.name} edited document`;
    setSyncLog(prev => [...prev.slice(-9), logEntry]);
  };

  const syncAllClients = () => {
    setClients(prevClients => {
      const newClients = [...prevClients];
      
      // Simulate operation exchange between all clients
      for (let i = 0; i < newClients.length; i++) {
        for (let j = 0; j < newClients.length; j++) {
          if (i !== j) {
            const client = newClients[i];
            const otherClient = newClients[j];
            if (!client || !otherClient) continue;
            
            // Merge operations
            const newOps = client.crdt.merge(otherClient.crdt);
            
            if (newOps.length > 0) {
              const logEntry = `${new Date().toLocaleTimeString()}: ${client.name} received ${newOps.length} operation(s) from ${otherClient.name}`;
              setSyncLog(prev => [...prev.slice(-9), logEntry]);
            }
          }
        }
      }
      
      return newClients;
    });
  };

  // Auto-sync every 2 seconds
  useEffect(() => {
    const interval = setInterval(syncAllClients, 2000);
    return () => clearInterval(interval);
  }, []);

  const verifyConvergence = () => {
    const documents = clients.map(c => JSON.stringify(c.crdt.getDocument()));
    const allSame = documents.every(doc => doc === documents[0]);
    
    const result = allSame 
      ? '✅ All documents have converged!' 
      : '❌ Documents differ - convergence failed';
    
    setSyncLog(prev => [...prev.slice(-9), `${new Date().toLocaleTimeString()}: ${result}`]);
    
    return allSame;
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 p-4">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Collaborative Editing Demo
        </h1>
        <p className="text-sm text-gray-600">
          CRDT-based real-time collaboration with deterministic convergence
        </p>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Editors */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {clients.map((client, index) => (
              <div
                key={client.id}
                className="bg-white rounded-lg shadow-sm border-2"
                style={{
                  borderColor: selectedClient === index ? client.color : 'transparent',
                }}
              >
                <div
                  className="p-3 border-b flex items-center justify-between"
                  style={{ backgroundColor: `${client.color}15` }}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: client.color }}
                    />
                    <span className="font-semibold text-sm">{client.name}</span>
                    <span className="text-xs text-gray-500">({client.id})</span>
                  </div>
                  <button
                    onClick={() => setSelectedClient(index)}
                    className="text-xs px-2 py-1 rounded hover:bg-white transition-colors"
                  >
                    {selectedClient === index ? 'Active' : 'Select'}
                  </button>
                </div>
                
                <div className="p-2">
                  <Editor
                    clientId={client.id}
                    onChange={(content) => handleClientChange(index, content)}
                    className="text-sm"
                  />
                </div>

                <div className="px-3 py-2 border-t bg-gray-50 text-xs text-gray-600">
                  Operations: {client.operations.length}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Control Panel */}
        <div className="w-80 bg-white border-l border-gray-200 flex flex-col">
          <div className="p-4 border-b">
            <h2 className="font-bold text-lg mb-4">Collaboration Controls</h2>
            
            <div className="space-y-3">
              <button
                onClick={syncAllClients}
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                Sync All Clients
              </button>

              <button
                onClick={verifyConvergence}
                className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
              >
                Verify Convergence
              </button>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Network Delay: {networkDelay}ms
                </label>
                <input
                  type="range"
                  min="0"
                  max="1000"
                  step="50"
                  value={networkDelay}
                  onChange={(e) => setNetworkDelay(Number(e.target.value))}
                  className="w-full"
                />
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            <h3 className="font-semibold text-sm mb-2">Sync Log</h3>
            <div className="space-y-1">
              {syncLog.length === 0 ? (
                <p className="text-xs text-gray-400 italic">No events yet</p>
              ) : (
                syncLog.map((entry, i) => (
                  <div
                    key={i}
                    className="text-xs p-2 bg-gray-50 rounded border border-gray-200"
                  >
                    {entry}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="p-4 border-t bg-gray-50">
            <h3 className="font-semibold text-sm mb-2">CRDT Properties</h3>
            <ul className="text-xs space-y-1 text-gray-600">
              <li>✓ Commutative operations</li>
              <li>✓ Eventual consistency</li>
              <li>✓ No central authority</li>
              <li>✓ Offline editing support</li>
              <li>✓ Deterministic convergence</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};