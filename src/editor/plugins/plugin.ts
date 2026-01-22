// src/editor/plugins/plugin.ts

import type { Node, Schema } from '../core/schema';
import type { EditorState } from '../core/document';

export interface KeyBinding {
  key: string;
  shift?: boolean;
  ctrl?: boolean;
  alt?: boolean;
  meta?: boolean;
  handler: (state: EditorState) => boolean;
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
  onInit?: (schema: Schema) => void;
  onDestroy?: () => void;
}

export class PluginRegistry {
  private plugins: Map<string, Plugin>;
  private commands: Map<string, Command>;
  private keymap: KeyBinding[];
  private toolbarItems: ToolbarItem[];

  constructor() {
    this.plugins = new Map();
    this.commands = new Map();
    this.keymap = [];
    this.toolbarItems = [];
  }

  register(plugin: Plugin): void {
    if (this.plugins.has(plugin.name)) {
      throw new Error(`Plugin ${plugin.name} already registered`);
    }

    this.plugins.set(plugin.name, plugin);

    // Register commands
    if (plugin.commands) {
      for (const command of plugin.commands) {
        this.commands.set(command.name, command);
      }
    }

    // Register keymap
    if (plugin.keymap) {
      this.keymap.push(...plugin.keymap);
    }

    // Register toolbar items
    if (plugin.toolbar) {
      this.toolbarItems.push(...plugin.toolbar);
    }
  }

  unregister(name: string): void {
    const plugin = this.plugins.get(name);
    if (!plugin) return;

    // Remove commands
    if (plugin.commands) {
      for (const command of plugin.commands) {
        this.commands.delete(command.name);
      }
    }

    // Remove keymap entries
    if (plugin.keymap) {
      this.keymap = this.keymap.filter(
        kb => !plugin.keymap?.includes(kb)
      );
    }

    // Remove toolbar items
    if (plugin.toolbar) {
      this.toolbarItems = this.toolbarItems.filter(
        item => !plugin.toolbar?.includes(item)
      );
    }

    this.plugins.delete(name);
  }

  getCommand(name: string): Command | undefined {
    return this.commands.get(name);
  }

  executeCommand(name: string, state: EditorState, ...args: unknown[]): EditorState | null {
    const command = this.commands.get(name);
    if (!command) return null;

    if (command.isEnabled && !command.isEnabled(state)) {
      return null;
    }

    return command.execute(state, ...args);
  }

  handleKeyDown(event: KeyboardEvent, state: EditorState): boolean {
    for (const binding of this.keymap) {
      if (this.matchesKeyBinding(event, binding)) {
        const handled = binding.handler(state);
        if (handled) {
          event.preventDefault();
          return true;
        }
      }
    }
    return false;
  }

  private matchesKeyBinding(event: KeyboardEvent, binding: KeyBinding): boolean {
    if (event.key.toLowerCase() !== binding.key.toLowerCase()) {
      return false;
    }

    if (!!binding.shift !== event.shiftKey) return false;
    if (!!binding.ctrl !== event.ctrlKey) return false;
    if (!!binding.alt !== event.altKey) return false;
    if (!!binding.meta !== event.metaKey) return false;

    return true;
  }

  getToolbarItems(): ToolbarItem[] {
    return this.toolbarItems;
  }

  getAllCommands(): Command[] {
    return Array.from(this.commands.values());
  }
}

// Example: Heading Plugin
export const headingPlugin: Plugin = {
  name: 'heading',
  commands: [
    {
      name: 'toggleHeading',
      execute: (state, level = 1) => {
        // Implementation would modify state
        return state;
      },
      label: 'Toggle Heading',
      icon: 'H',
    },
  ],
  keymap: [
    {
      key: '1',
      ctrl: true,
      shift: true,
      handler: (state) => {
        // Toggle h1
        return true;
      },
    },
    {
      key: '2',
      ctrl: true,
      shift: true,
      handler: (state) => {
        // Toggle h2
        return true;
      },
    },
  ],
  toolbar: [
    {
      type: 'dropdown',
      label: 'Heading',
      items: [
        { type: 'button', command: 'toggleHeading', label: 'Heading 1' },
        { type: 'button', command: 'toggleHeading', label: 'Heading 2' },
        { type: 'button', command: 'toggleHeading', label: 'Heading 3' },
      ],
    },
  ],
};

// Bold Plugin
export const boldPlugin: Plugin = {
  name: 'bold',
  commands: [
    {
      name: 'toggleBold',
      execute: (state) => {
        // Toggle bold mark on selection
        return state;
      },
      isEnabled: (state) => state.selection !== null,
      label: 'Bold',
      icon: 'B',
      shortcut: 'Ctrl+B',
    },
  ],
  keymap: [
    {
      key: 'b',
      ctrl: true,
      handler: (state) => {
        // Toggle bold
        return true;
      },
    },
  ],
  toolbar: [
    {
      type: 'button',
      command: 'toggleBold',
      label: 'Bold',
      icon: 'B',
      isActive: (state) => {
        // Check if selection has bold mark
        return false;
      },
    },
  ],
};

// List Plugin
export const listPlugin: Plugin = {
  name: 'list',
  commands: [
    {
      name: 'toggleBulletList',
      execute: (state) => state,
      label: 'Bullet List',
    },
    {
      name: 'toggleOrderedList',
      execute: (state) => state,
      label: 'Numbered List',
    },
  ],
  keymap: [
    {
      key: '8',
      ctrl: true,
      shift: true,
      handler: (state) => true,
    },
    {
      key: '7',
      ctrl: true,
      shift: true,
      handler: (state) => true,
    },
  ],
  toolbar: [
    {
      type: 'button',
      command: 'toggleBulletList',
      label: 'Bullet List',
    },
    {
      type: 'button',
      command: 'toggleOrderedList',
      label: 'Numbered List',
    },
  ],
};

// Code Block Plugin
export const codePlugin: Plugin = {
  name: 'code',
  commands: [
    {
      name: 'toggleCodeBlock',
      execute: (state) => state,
      label: 'Code Block',
    },
  ],
  keymap: [
    {
      key: 'e',
      ctrl: true,
      shift: true,
      handler: (state) => true,
    },
  ],
  toolbar: [
    {
      type: 'button',
      command: 'toggleCodeBlock',
      label: 'Code',
      icon: '</>',
    },
  ],
};

// Link Plugin
export const linkPlugin: Plugin = {
  name: 'link',
  commands: [
    {
      name: 'insertLink',
      execute: (state, href) => state,
      label: 'Insert Link',
    },
    {
      name: 'removeLink',
      execute: (state) => state,
      label: 'Remove Link',
    },
  ],
  keymap: [
    {
      key: 'k',
      ctrl: true,
      handler: (state) => true,
    },
  ],
  toolbar: [
    {
      type: 'button',
      command: 'insertLink',
      label: 'Link',
      icon: '🔗',
    },
  ],
};

// Table Plugin
export const tablePlugin: Plugin = {
  name: 'table',
  commands: [
    {
      name: 'insertTable',
      execute: (state, rows = 3, cols = 3) => state,
      label: 'Insert Table',
    },
    {
      name: 'addTableRow',
      execute: (state) => state,
      label: 'Add Row',
    },
    {
      name: 'addTableColumn',
      execute: (state) => state,
      label: 'Add Column',
    },
    {
      name: 'deleteTableRow',
      execute: (state) => state,
      label: 'Delete Row',
    },
    {
      name: 'deleteTableColumn',
      execute: (state) => state,
      label: 'Delete Column',
    },
  ],
  toolbar: [
    {
      type: 'dropdown',
      label: 'Table',
      items: [
        { type: 'button', command: 'insertTable', label: 'Insert Table' },
        { type: 'separator' },
        { type: 'button', command: 'addTableRow', label: 'Add Row' },
        { type: 'button', command: 'addTableColumn', label: 'Add Column' },
        { type: 'separator' },
        { type: 'button', command: 'deleteTableRow', label: 'Delete Row' },
        { type: 'button', command: 'deleteTableColumn', label: 'Delete Column' },
      ],
    },
  ],
};