
import React, { useState } from 'react';
import { Editor } from './components/Editor';
import { CollaborationPanel } from './components/CollaborationPanel';
import type { Node } from './editor/core/schema';

function App() {
  const [mode, setMode] = useState<'single' | 'collab'>('single');
  const [content, setContent] = useState<Node | null>(null);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Rich Text Editor
              </h1>
              <p className="text-sm text-gray-600 mt-1">
                Custom implementation with CRDT collaboration
              </p>
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={() => setMode('single')}
                className={`
                  px-4 py-2 rounded-lg font-medium transition-colors
                  ${mode === 'single'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }
                `}
              >
                Single Editor
              </button>
              <button
                onClick={() => setMode('collab')}
                className={`
                  px-4 py-2 rounded-lg font-medium transition-colors
                  ${mode === 'collab'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }
                `}
              >
                Collaboration Demo
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {mode === 'single' ? (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <Editor onChange={setContent} />
            </div>

            {content && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h2 className="text-lg font-semibold mb-4">Document JSON</h2>
                <pre className="bg-gray-100 p-4 rounded-lg overflow-auto text-sm">
                  {JSON.stringify(content, null, 2)}
                </pre>
              </div>
            )}

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="font-semibold text-blue-900 mb-2">
                💡 Quick Tips
              </h3>
              <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
                <li>Press <kbd className="px-2 py-1 bg-white rounded">Ctrl+B</kbd> for bold</li>
                <li>Press <kbd className="px-2 py-1 bg-white rounded">/</kbd> to open slash menu</li>
                <li>Use <kbd className="px-2 py-1 bg-white rounded">Tab</kbd> to navigate toolbar</li>
                <li>All features work with keyboard only</li>
              </ul>
            </div>
          </div>
        ) : (
          <CollaborationPanel />
        )}
      </main>

      <footer className="bg-white border-t border-gray-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
          <p className="text-center text-sm text-gray-600">
            Built with React, TypeScript, and Tailwind CSS • 
            No external editor frameworks • 
            Full accessibility support
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;