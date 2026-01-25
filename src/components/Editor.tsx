// src/components/Editor.tsx

import React, { useEffect, useRef, useState, useCallback } from 'react';
import type { Node } from '../editor/core/schema';
import { defaultSchema } from '../editor/core/schema';
import { DocumentStore } from '../editor/core/document';
import { PluginRegistry, boldPlugin, italicPlugin, listPlugin, headingPlugin, codePlugin, linkPlugin, tablePlugin } from '../editor/plugins/plugin';
import { Toolbar } from './Toolbar';
import { SlashMenu } from './SlashMenu';

interface EditorProps {
  clientId?: string;
  initialContent?: Node;
  onChange?: (content: Node) => void;
  onCollaborate?: (operations: unknown[]) => void;
  className?: string;
  readOnly?: boolean;
}

export const Editor: React.FC<EditorProps> = ({
  clientId = `client-${Math.random().toString(36).slice(2)}`,
  initialContent,
  onChange,
  onCollaborate,
  className = '',
  readOnly = false,
}) => {
  const [store] = useState(() => new DocumentStore(defaultSchema, clientId));
  const [plugins] = useState(() => {
    const registry = new PluginRegistry();
    registry.register(boldPlugin);
    registry.register(italicPlugin);
    registry.register(listPlugin);
    registry.register(headingPlugin);
    registry.register(codePlugin);
    registry.register(linkPlugin);
    registry.register(tablePlugin);
    return registry;
  });

  const editorRef = useRef<HTMLDivElement>(null);
  const [showSlashMenu, setShowSlashMenu] = useState(false);
  const [slashMenuPosition, setSlashMenuPosition] = useState({ top: 0, left: 0 });
  const [state, setState] = useState(store.getState());

  // Subscribe to store updates
  useEffect(() => {
    const unsubscribe = store.subscribe(newState => {
      setState(newState);
      onChange?.(newState.doc);
    });

    return unsubscribe;
  }, [store, onChange]);

  // Set initial content
  useEffect(() => {
    if (initialContent) {
      store.setState(s => ({ ...s, doc: initialContent }));
    }
  }, []);

  // Render node to DOM
  const renderNode = useCallback((node: Node): React.ReactNode => {
    if (node.type === 'text') {
      let content: React.ReactNode = node.text;
      
      if (node.marks) {
        for (const mark of node.marks) {
          switch (mark.type) {
            case 'bold':
              content = <strong className="font-bold">{content}</strong>;
              break;
            case 'italic':
              content = <em className="italic">{content}</em>;
              break;
            case 'code':
              content = <code className="bg-gray-100 px-1 py-0.5 rounded text-sm font-mono">{content}</code>;
              break;
            case 'link':
              content = (
                <a 
                  href={(mark.attrs?.['href'] as string) || '#'}
                  className="text-blue-600 underline hover:text-blue-800"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {content}
                </a>
              );
              break;
          }
        }
      }
      
      return content || '\u200B'; // Zero-width space for empty text
    }

    const children = node.children.map((child, i) => (
      <React.Fragment key={i}>{renderNode(child)}</React.Fragment>
    ));

    switch (node.type) {
      case 'document':
        return <>{children}</>;
      
      case 'paragraph':
        return <p className="mb-4 min-h-[1.5em]">{children.length > 0 ? children : '\u200B'}</p>;
      
      case 'heading': {
        const level = (node.attrs?.['level'] as number) || 1;
        const sizeClass = {
          1: 'text-4xl',
          2: 'text-3xl',
          3: 'text-2xl',
          4: 'text-xl',
          5: 'text-lg',
          6: 'text-base',
        }[level] || 'text-xl';
        
        const HeadingTag = `h${level}` as keyof JSX.IntrinsicElements;
        return React.createElement(HeadingTag, {
          className: `${sizeClass} font-bold mb-4 mt-6`
        }, children);
      }
      
      case 'list': {
        const ListTag = (node.attrs?.['ordered'] ? 'ol' : 'ul') as keyof JSX.IntrinsicElements;
        const listStyle = node.attrs?.['ordered'] ? 'list-decimal' : 'list-disc';
        return React.createElement(ListTag, {
          className: `ml-6 mb-4 ${listStyle}`
        }, children);
      }
      
      case 'listItem':
        return <li className="mb-2">{children}</li>;
      
      case 'code':
        return (
          <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg mb-4 overflow-x-auto">
            <code className="text-sm font-mono">{children}</code>
          </pre>
        );
      
      case 'table':
        return (
          <table className="border-collapse w-full mb-4 border border-gray-300">
            <tbody>{children}</tbody>
          </table>
        );
      
      case 'tableRow':
        return <tr>{children}</tr>;
      
      case 'tableCell': {
        const CellTag = (node.attrs?.['header'] ? 'th' : 'td') as keyof JSX.IntrinsicElements;
        return React.createElement(CellTag, {
          className: 'border border-gray-300 px-4 py-2 text-left'
        }, children);
      }
      
      default:
        return <div>{children}</div>;
    }
  }, []);

  // Handle keyboard input
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (readOnly) return;

    // Check for slash menu
    if (e.key === '/' && !e.ctrlKey && !e.metaKey) {
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        const editorRect = editorRef.current?.getBoundingClientRect();
        
        if (editorRect) {
          setSlashMenuPosition({
            top: rect.bottom - editorRect.top + 5,
            left: rect.left - editorRect.left,
          });
          setShowSlashMenu(true);
          e.preventDefault();
          return;
        }
      }
    }

    // Close slash menu on escape
    if (e.key === 'Escape' && showSlashMenu) {
      setShowSlashMenu(false);
      e.preventDefault();
      return;
    }

    // Handle plugin keybindings
    const handled = plugins.handleKeyDown(e.nativeEvent, state);
    if (handled) {
      e.preventDefault();
      // Force re-render to update state
      setState(store.getState());
    }
  }, [readOnly, plugins, state, showSlashMenu, store]);

  // Handle input
  const handleInput = useCallback((e: React.FormEvent) => {
    if (readOnly) return;
    
    // Sync DOM state back to document store
    const content = editorRef.current?.textContent || '';
    // This is simplified - real implementation would track changes precisely
  }, [readOnly]);

  // Handle paste
  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    if (readOnly) return;

    e.preventDefault();
    const html = e.clipboardData.getData('text/html');
    const text = e.clipboardData.getData('text/plain');

    // Sanitize and insert pasted content
    if (html) {
      // Parse and sanitize HTML
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      // Convert to our document format and insert
    } else if (text) {
      // Insert plain text
      document.execCommand('insertText', false, text);
    }
  }, [readOnly]);

  return (
    <div className={`editor-container relative ${className}`}>
      {!readOnly && (
        <Toolbar 
          plugins={plugins}
          state={state}
          onCommand={(commandName, ...args) => {
            const newState = plugins.executeCommand(commandName, state, ...args);
            if (newState) {
              store.setState(() => newState);
            }
          }}
        />
      )}
      
      <div
        ref={editorRef}
        contentEditable={!readOnly}
        suppressContentEditableWarning
        onKeyDown={handleKeyDown}
        onInput={handleInput}
        onPaste={handlePaste}
        className={`
          editor-content
          min-h-[400px]
          p-6
          border
          border-gray-300
          rounded-lg
          focus:outline-none
          focus:ring-2
          focus:ring-blue-500
          ${readOnly ? 'bg-gray-50' : 'bg-white'}
          prose prose-sm max-w-none
        `}
        role="textbox"
        aria-label="Rich text editor"
        aria-multiline="true"
        aria-readonly={readOnly}
        data-placeholder={!readOnly ? "Type '/' for commands..." : undefined}
      >
        {renderNode(state.doc)}
      </div>

      {showSlashMenu && !readOnly && (
        <SlashMenu
          position={slashMenuPosition}
          commands={plugins.getAllCommands()}
          onSelect={(command) => {
            const newState = plugins.executeCommand(command.name, state);
            if (newState) {
              store.setState(() => newState);
            }
            setShowSlashMenu(false);
            // Refocus editor
            editorRef.current?.focus();
          }}
          onClose={() => {
            setShowSlashMenu(false);
            editorRef.current?.focus();
          }}
        />
      )}

      {/* Accessibility announcer for screen readers */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {/* Announce important state changes */}
      </div>
    </div>
  );
};