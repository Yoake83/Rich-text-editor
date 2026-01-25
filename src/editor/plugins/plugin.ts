// src/editor/plugins/plugin.ts

import type { Node, Schema } from '../core/schema';
import type { EditorState } from '../core/document';
import * as commands from '../core/commands';

/* ===================== TYPES ===================== */

export interface KeyBinding {
  key: string;
  shift?: boolean;
  ctrl?: boolean;
  alt?: boolean;
  meta?: boolean;
  handler: (state: EditorState) => EditorState | null;
}

export interface Command {
  name: string;
  execute: (state: EditorState, ...args: unknown[]) => EditorState | null;
  isEnabled?: (state: EditorState) => boolean;
  label?: string;
  icon?: string;
  shortcut?: string;
}

export interface ToolbarItem {
  type: 'button' | 'dropdown' | 'separator';
  command?: string;
  label?: string;
  icon?: string;
  items?: ToolbarItem[];
  isActive?: (state: EditorState) => boolean;
}

export interface Plugin {
  name: string;
  commands?: Command[];
  keymap?: KeyBinding[];
  toolbar?: ToolbarItem[];
  schema?: {
    nodes?: Array<{ type: string; spec: unknown }>;
    marks?: Array<{ type: string; spec: unknown }>;
  };
}

/* ===================== REGISTRY ===================== */

export class PluginRegistry {
  private commands = new Map<string, Command>();
  private keymap: KeyBinding[] = [];
  private toolbarItems: ToolbarItem[] = [];

  register(plugin: Plugin): void {
    plugin.commands?.forEach(cmd => this.commands.set(cmd.name, cmd));
    plugin.keymap?.forEach(kb => this.keymap.push(kb));
    plugin.toolbar?.forEach(item => this.toolbarItems.push(item));
  }

  executeCommand(name: string, state: EditorState, ...args: unknown[]) {
    const cmd = this.commands.get(name);
    if (!cmd) return null;
    if (cmd.isEnabled && !cmd.isEnabled(state)) return null;
    return cmd.execute(state, ...args);
  }

  handleKeyDown(event: KeyboardEvent, state: EditorState): EditorState | null {
    for (const binding of this.keymap) {
      if (this.match(event, binding)) {
        event.preventDefault();
        return binding.handler(state);
      }
    }
    return null;
  }

  private match(e: KeyboardEvent, b: KeyBinding) {
    return (
      e.key.toLowerCase() === b.key.toLowerCase() &&
      (!!b.shift === e.shiftKey) &&
      (!!b.ctrl === e.ctrlKey) &&
      (!!b.alt === e.altKey) &&
      (!!b.meta === e.metaKey)
    );
  }

  getToolbarItems() {
    return this.toolbarItems;
  }

  getAllCommands() {
    return [...this.commands.values()];
  }
}

/* ===================== BOLD ===================== */

export const boldPlugin: Plugin = {
  name: 'bold',
  commands: [{
    name: 'bold',
    execute: (state) => commands.toggleBold(state),
  }],
  keymap: [{
    key: 'b',
    ctrl: true,
    handler: (state) => commands.toggleBold(state),
  }],
  toolbar: [{
    type: 'button',
    command: 'bold',
    label: 'Bold',
    icon: '𝐁',
  }],
};

/* ===================== ITALIC ===================== */

export const italicPlugin: Plugin = {
  name: 'italic',
  commands: [{
    name: 'italic',
    execute: (state) => commands.toggleItalic(state),
  }],
  keymap: [{
    key: 'i',
    ctrl: true,
    handler: (state) => commands.toggleItalic(state),
  }],
  toolbar: [{
    type: 'button',
    command: 'italic',
    label: 'Italic',
    icon: '𝐼',
  }],
};

/* ===================== HEADINGS ===================== */

export const headingPlugin: Plugin = {
  name: 'heading',
  commands: [
    { name: 'h1', execute: (s) => commands.insertHeading(s, 1) },
    { name: 'h2', execute: (s) => commands.insertHeading(s, 2) },
    { name: 'h3', execute: (s) => commands.insertHeading(s, 3) },
  ],
  toolbar: [{
    type: 'dropdown',
    label: 'Heading',
    items: [
      { type: 'button', command: 'h1', label: 'Heading 1' },
      { type: 'button', command: 'h2', label: 'Heading 2' },
      { type: 'button', command: 'h3', label: 'Heading 3' },
    ],
  }],
};

/* ===================== LISTS ===================== */

export const listPlugin: Plugin = {
  name: 'list',
  commands: [
    { name: 'bulletList', execute: (s) => commands.insertBulletList(s) },
    { name: 'orderedList', execute: (s) => commands.insertOrderedList(s) },
  ],
  keymap: [
    {
      key: '8',
      ctrl: true,
      shift: true,
      handler: (s) => commands.insertBulletList(s),
    },
    {
      key: '7',
      ctrl: true,
      shift: true,
      handler: (s) => commands.insertOrderedList(s),
    },
  ],
  toolbar: [
    { type: 'button', command: 'bulletList', label: '• List' },
    { type: 'button', command: 'orderedList', label: '1. List' },
  ],
};

/* ===================== CODE ===================== */

export const codePlugin: Plugin = {
  name: 'code',
  commands: [{
    name: 'codeBlock',
    execute: (s) => commands.insertCodeBlock(s),
  }],
  toolbar: [{
    type: 'button',
    command: 'codeBlock',
    label: 'Code',
    icon: '</>',
  }],
};

/* ===================== LINK ===================== */

export const linkPlugin: Plugin = {
  name: 'link',
  commands: [{
    name: 'link',
    execute: (s) => commands.insertLink(s),
  }],
  toolbar: [{
    type: 'button',
    command: 'link',
    label: 'Link',
    icon: '🔗',
  }],
};

/* ===================== TABLE ===================== */

export const tablePlugin: Plugin = {
  name: 'table',
  commands: [{
    name: 'table',
    execute: (s) => commands.insertTable(s, 3, 3),
  }],
  toolbar: [{
    type: 'button',
    command: 'table',
    label: 'Table',
    icon: '📊',
  }],
};
