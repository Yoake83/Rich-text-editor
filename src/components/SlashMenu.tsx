// src/components/SlashMenu.tsx

import React, { useState, useEffect, useRef } from 'react';
import type { Command } from '../editor/plugins/plugin';

interface SlashMenuProps {
  position: { top: number; left: number };
  commands: Command[];
  onSelect: (command: Command) => void;
  onClose: () => void;
}

export const SlashMenu: React.FC<SlashMenuProps> = ({
  position,
  commands,
  onSelect,
  onClose,
}) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [filter, setFilter] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const filteredCommands = commands.filter(cmd =>
    cmd.label?.toLowerCase().includes(filter.toLowerCase()) ||
    cmd.name.toLowerCase().includes(filter.toLowerCase())
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex(i => (i + 1) % filteredCommands.length);
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex(i => (i - 1 + filteredCommands.length) % filteredCommands.length);
          break;
        case 'Enter':
          e.preventDefault();
          if (filteredCommands[selectedIndex]) {
            onSelect(filteredCommands[selectedIndex]!);
          }
          break;
        case 'Escape':
          e.preventDefault();
          onClose();
          break;
        default:
          // Filter by typing
          if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
            setFilter(f => f + e.key);
            setSelectedIndex(0);
          } else if (e.key === 'Backspace') {
            setFilter(f => f.slice(0, -1));
            setSelectedIndex(0);
          }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [filteredCommands, selectedIndex, onSelect, onClose]);

  // Focus selected item
  useEffect(() => {
    itemRefs.current[selectedIndex]?.focus();
  }, [selectedIndex]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  if (filteredCommands.length === 0) {
    return null;
  }

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label="Slash command menu"
      className="
        absolute
        bg-white
        border border-gray-300
        rounded-lg
        shadow-xl
        min-w-[250px]
        max-h-[400px]
        overflow-y-auto
        z-50
        py-2
      "
      style={{
        top: `${position.top}px`,
        left: `${position.left}px`,
      }}
    >
      {filter && (
        <div className="px-3 py-1 text-xs text-gray-500 border-b border-gray-200 mb-1">
          Filter: {filter}
        </div>
      )}
      
      {filteredCommands.map((command, index) => (
        <button
          key={command.name}
          ref={el => {
            itemRefs.current[index] = el;
          }}
          role="menuitem"
          type="button"
          onClick={() => onSelect(command)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelect(command);
            }
          }}
          className={`
            w-full
            px-4 py-2.5
            text-left
            hover:bg-blue-50
            focus:bg-blue-50
            focus:outline-none
            transition-colors
            ${index === selectedIndex ? 'bg-blue-100' : ''}
          `}
          tabIndex={index === selectedIndex ? 0 : -1}
        >
          <div className="flex items-center gap-3">
            {command.icon && (
              <span className="text-lg flex-shrink-0" aria-hidden="true">
                {command.icon}
              </span>
            )}
            <div className="flex-1 min-w-0">
              <div className="font-medium text-sm text-gray-900">
                {command.label || command.name}
              </div>
              {command.shortcut && (
                <div className="text-xs text-gray-500 mt-0.5">
                  {command.shortcut}
                </div>
              )}
            </div>
          </div>
        </button>
      ))}

      <div className="px-3 py-2 text-xs text-gray-400 border-t border-gray-200 mt-1">
        <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-xs">↑</kbd>
        <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-xs ml-1">↓</kbd>
        {' '}to navigate
        <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-xs ml-2">Enter</kbd>
        {' '}to select
        <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-xs ml-2">Esc</kbd>
        {' '}to close
      </div>
    </div>
  );
};