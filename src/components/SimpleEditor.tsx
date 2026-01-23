// src/components/SimpleEditor.tsx

import React, { useRef, useState, useEffect } from 'react';
import * as commands from '../editor/core/commands';
import type { EditorState } from '../editor/core/document';

interface SimpleEditorProps {
  className?: string;
  readOnly?: boolean;
  onChange?: (html: string) => void;
}

export const SimpleEditor: React.FC<SimpleEditorProps> = ({
  className = '',
  readOnly = false,
  onChange,
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const [showSlashMenu, setShowSlashMenu] = useState(false);
  const [slashMenuPos, setSlashMenuPos] = useState({ top: 0, left: 0 });

  // Toolbar commands
  const toolbarCommands = [
    { name: 'Bold', icon: '𝐁', shortcut: 'Ctrl+B', action: () => document.execCommand('bold') },
    { name: 'Italic', icon: '𝐼', shortcut: 'Ctrl+I', action: () => document.execCommand('italic') },
    { name: 'Bullet List', icon: '•', action: () => document.execCommand('insertUnorderedList') },
    { name: 'Numbered List', icon: '1.', action: () => document.execCommand('insertOrderedList') },
    { 
      name: 'Heading', 
      icon: 'H', 
      isDropdown: true,
      items: [
        { name: 'Heading 1', action: () => document.execCommand('formatBlock', false, 'h1') },
        { name: 'Heading 2', action: () => document.execCommand('formatBlock', false, 'h2') },
        { name: 'Heading 3', action: () => document.execCommand('formatBlock', false, 'h3') },
      ]
    },
    { name: 'Code', icon: '</>', action: () => insertCodeBlock() },
    { name: 'Link', icon: '🔗', action: () => insertLink() },
    { name: 'Table', icon: '📊', action: () => insertTable() },
  ];

  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  const insertCodeBlock = () => {
    const selection = window.getSelection();
    if (!selection || !editorRef.current) return;

    const pre = document.createElement('pre');
    pre.className = 'bg-gray-900 text-gray-100 p-4 rounded-lg mb-4 overflow-x-auto';
    const code = document.createElement('code');
    code.className = 'text-sm font-mono';
    code.textContent = '// Your code here';
    pre.appendChild(code);

    const range = selection.getRangeAt(0);
    range.deleteContents();
    range.insertNode(pre);
    
    // Move cursor after
    range.setStartAfter(pre);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
  };

  const insertLink = () => {
    const url = prompt('Enter URL:');
    if (url) {
      document.execCommand('createLink', false, url);
    }
  };

  const insertTable = () => {
    const table = document.createElement('table');
    table.className = 'border-collapse w-full mb-4 border border-gray-300';
    const tbody = document.createElement('tbody');

    for (let i = 0; i < 3; i++) {
      const tr = document.createElement('tr');
      for (let j = 0; j < 3; j++) {
        const cell = document.createElement(i === 0 ? 'th' : 'td');
        cell.className = 'border border-gray-300 px-4 py-2 text-left';
        cell.textContent = i === 0 ? `Header ${j + 1}` : `Cell ${i},${j + 1}`;
        tr.appendChild(cell);
      }
      tbody.appendChild(tr);
    }

    table.appendChild(tbody);

    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      range.deleteContents();
      range.insertNode(table);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (readOnly) return;

    // Slash command
    if (e.key === '/' && !e.ctrlKey && !e.metaKey) {
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        const editorRect = editorRef.current?.getBoundingClientRect();
        
        if (editorRect) {
          setSlashMenuPos({
            top: rect.bottom - editorRect.top + 5,
            left: rect.left - editorRect.left,
          });
          setShowSlashMenu(true);
          e.preventDefault();
        }
      }
      return;
    }

    // Close slash menu
    if (e.key === 'Escape' && showSlashMenu) {
      setShowSlashMenu(false);
      e.preventDefault();
      return;
    }

    // Keyboard shortcuts
    if (e.ctrlKey || e.metaKey) {
      switch (e.key.toLowerCase()) {
        case 'b':
          e.preventDefault();
          document.execCommand('bold');
          break;
        case 'i':
          e.preventDefault();
          document.execCommand('italic');
          break;
        case 'k':
          e.preventDefault();
          insertLink();
          break;
      }
    }
  };

  const handleInput = () => {
    if (onChange && editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  useEffect(() => {
    if (editorRef.current && editorRef.current.children.length === 0) {
      editorRef.current.innerHTML = '<p><br></p>';
    }
  }, []);

  return (
    <div className={`editor-wrapper relative ${className}`}>
      {!readOnly && (
        <div 
          role="toolbar" 
          aria-label="Formatting toolbar"
          className="flex items-center gap-1 p-2 border-b border-gray-300 bg-gray-50 flex-wrap"
        >
          {toolbarCommands.map((cmd, idx) => (
            cmd.isDropdown ? (
              <div key={idx} className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === cmd.name ? null : cmd.name)}
                  className="px-3 py-1.5 text-sm font-bold rounded hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 flex items-center gap-1"
                  title={cmd.name}
                >
                  <span>{cmd.icon}</span>
                  <span className="text-xs">▼</span>
                </button>
                {openDropdown === cmd.name && (
                  <div className="absolute top-full left-0 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg min-w-[150px] z-10 py-1">
                    {cmd.items?.map((item, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          item.action();
                          setOpenDropdown(null);
                          editorRef.current?.focus();
                        }}
                        className="w-full px-4 py-2 text-left text-sm hover:bg-gray-100 focus:outline-none focus:bg-gray-100"
                      >
                        {item.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  cmd.action();
                  editorRef.current?.focus();
                }}
                className="px-3 py-1.5 text-base font-bold rounded hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                title={`${cmd.name}${cmd.shortcut ? ` (${cmd.shortcut})` : ''}`}
                aria-label={cmd.name}
              >
                {cmd.icon}
              </button>
            )
          ))}
        </div>
      )}

      <div
        ref={editorRef}
        contentEditable={!readOnly}
        suppressContentEditableWarning
        onKeyDown={handleKeyDown}
        onInput={handleInput}
        className={`
          min-h-[400px]
          p-6
          border border-gray-300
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
        data-placeholder={!readOnly ? "Type '/' for commands or start writing..." : undefined}
        style={{
          outline: 'none',
        }}
      />

      {showSlashMenu && !readOnly && (
        <div
          className="absolute bg-white border border-gray-300 rounded-lg shadow-xl min-w-[250px] max-h-[300px] overflow-y-auto z-50 py-2"
          style={{
            top: `${slashMenuPos.top}px`,
            left: `${slashMenuPos.left}px`,
          }}
        >
          <div className="px-3 py-1 text-xs text-gray-500 border-b border-gray-200">Quick Commands</div>
          {[
            { name: 'Heading 1', action: () => document.execCommand('formatBlock', false, 'h1') },
            { name: 'Heading 2', action: () => document.execCommand('formatBlock', false, 'h2') },
            { name: 'Heading 3', action: () => document.execCommand('formatBlock', false, 'h3') },
            { name: 'Bullet List', action: () => document.execCommand('insertUnorderedList') },
            { name: 'Numbered List', action: () => document.execCommand('insertOrderedList') },
            { name: 'Code Block', action: insertCodeBlock },
            { name: 'Table', action: insertTable },
            { name: 'Link', action: insertLink },
          ].map((item, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                item.action();
                setShowSlashMenu(false);
                editorRef.current?.focus();
              }}
              className="w-full px-4 py-2 text-left text-sm hover:bg-blue-50 focus:outline-none focus:bg-blue-100"
            >
              {item.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};