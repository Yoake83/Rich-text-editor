// src/components/Toolbar.tsx

import React, { useState, useRef, useEffect } from 'react';
import type { PluginRegistry, ToolbarItem } from '../editor/plugins/plugin';
import type { EditorState } from '../editor/core/document';

interface ToolbarProps {
  plugins: PluginRegistry;
  state: EditorState;
  onCommand: (commandName: string, ...args: unknown[]) => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({ plugins, state, onCommand }) => {
  const items = plugins.getToolbarItems();

  return (
    <div
      role="toolbar"
      aria-label="Rich text formatting toolbar"
      className="flex items-center gap-1 p-2 border-b border-gray-300 bg-gray-50 flex-wrap"
    >
      {items.map((item, index) => (
        <ToolbarItemComponent
          key={index}
          item={item}
          state={state}
          onCommand={onCommand}
        />
      ))}
    </div>
  );
};

interface ToolbarItemComponentProps {
  item: ToolbarItem;
  state: EditorState;
  onCommand: (commandName: string, ...args: unknown[]) => void;
}

const ToolbarItemComponent: React.FC<ToolbarItemComponentProps> = ({
  item,
  state,
  onCommand,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  if (item.type === 'separator') {
    return (
      <div
        role="separator"
        aria-orientation="vertical"
        className="h-6 w-px bg-gray-300 mx-1"
      />
    );
  }

  if (item.type === 'dropdown') {
    return (
      <div className="relative" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsOpen(!isOpen);
            } else if (e.key === 'Escape') {
              setIsOpen(false);
            }
          }}
          className="
            px-3 py-1.5
            text-sm font-medium
            rounded
            hover:bg-gray-200
            focus:outline-none
            focus:ring-2
            focus:ring-blue-500
            flex items-center gap-1
          "
          aria-haspopup="true"
          aria-expanded={isOpen}
        >
          {item.icon && <span aria-hidden="true">{item.icon}</span>}
          {item.label}
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </button>

        {isOpen && (
          <div
            role="menu"
            className="
              absolute top-full left-0 mt-1
              bg-white
              border border-gray-300
              rounded-lg
              shadow-lg
              min-w-[200px]
              z-10
              py-1
            "
          >
            {item.items?.map((subItem, index) => (
              <DropdownItem
                key={index}
                item={subItem}
                state={state}
                onCommand={(cmd, ...args) => {
                  onCommand(cmd, ...args);
                  setIsOpen(false);
                }}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  // Button type
  const isActive = item.isActive?.(state) || false;

  return (
    <button
      type="button"
      onClick={() => {
        if (item.command) {
          onCommand(item.command);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (item.command) {
            onCommand(item.command);
          }
        }
      }}
      className={`
        px-3 py-1.5
        text-sm font-medium
        rounded
        hover:bg-gray-200
        focus:outline-none
        focus:ring-2
        focus:ring-blue-500
        transition-colors
        flex items-center gap-1
        ${isActive ? 'bg-gray-300' : 'bg-transparent'}
      `}
      aria-label={item.label}
      aria-pressed={isActive}
      title={item.label}
    >
      {item.icon ? (
        <span className="text-base font-bold" aria-hidden="true">{item.icon}</span>
      ) : (
        <span>{item.label}</span>
      )}
    </button>
  );
};

const DropdownItem: React.FC<ToolbarItemComponentProps> = ({
  item,
  state,
  onCommand,
}) => {
  if (item.type === 'separator') {
    return <div role="separator" className="h-px bg-gray-200 my-1" />;
  }

  const isActive = item.isActive?.(state) || false;

  return (
    <button
      type="button"
      role="menuitem"
      onClick={() => {
        if (item.command) {
          onCommand(item.command);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (item.command) {
            onCommand(item.command);
          }
        }
      }}
      className={`
        w-full
        px-4 py-2
        text-left text-sm
        hover:bg-gray-100
        focus:outline-none
        focus:bg-gray-100
        transition-colors
        ${isActive ? 'bg-gray-50 font-medium' : ''}
      `}
    >
      {item.icon && <span className="mr-2" aria-hidden="true">{item.icon}</span>}
      {item.label}
    </button>
  );
};