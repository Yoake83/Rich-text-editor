// src/editor/plugins/plugin.ts

import type { Node, Schema } from '../core/schema';
import type { EditorState } from '../core/document';
import * as commands from '../core/commands';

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

    if (plugin.commands) {
      for (const command of plugin.commands) {
        this.commands.set(command.name, command);
      }
    }

    if (plugin.keymap) {
      this.keymap.push(...plugin.keymap);
    }

    if (plugin.toolbar) {
      this.toolbarItems.push(...plugin.toolbar);
    }
  }

  unregister(name: string): void {
    const plugin = this.plugins.get(name);
    if (!plugin) return;

    if (plugin.commands) {
      for (const command of plugin.commands) {
        this.commands.delete(command.name);
      }
    }

    if (plugin.keymap) {
      this.keymap = this.keymap.filter(
        kb => !plugin.keymap?.includes(kb)
      );
    }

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

// Bold Plugin
export const boldPlugin: Plugin = {
  name: 'bold',
  commands: [
    {
      name: 'toggleBold',
      execute: (state) => commands.toggleBold(state),
      isEnabled: () => true,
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
        commands.toggleBold(state);
        return true;
      },
    },
  ],
  toolbar: [
    {
      type: 'button',
      command: 'toggleBold',
      label: 'Bold',
      icon: '𝐁',
    },
  ],
};

// Italic Plugin
export const italicPlugin: Plugin = {
  name: 'italic',
  commands: [
    {
      name: 'toggleItalic',
      execute: (state) => commands.toggleItalic(state),
      label: 'Italic',
      icon: 'I',
      shortcut: 'Ctrl+I',
    },
  ],
  keymap: [
    {
      key: 'i',
      ctrl: true,
      handler: (state) => {
        commands.toggleItalic(state);
        return true;
      },
    },
  ],
  toolbar: [
    {
      type: 'button',
      command: 'toggleItalic',
      label: 'Italic',
      icon: '𝐼',
    },
  ],
};

// Heading Plugin
export const headingPlugin: Plugin = {
  name: 'heading',
  commands: [
    {
      name: 'toggleHeading',
      execute: (state, level = 1) => commands.insertHeading(state, level as number),
      label: 'Heading',
    },
  ],
  keymap: [
    {
      key: '1',
      ctrl: true,
      shift: true,
      handler: (state) => {
        commands.insertHeading(state, 1);
        return true;
      },
    },
    {
      key: '2',
      ctrl: true,
      shift: true,
      handler: (state) => {
        commands.insertHeading(state, 2);
        return true;
      },
    },
    {
      key: '3',
      ctrl: true,
      shift: true,
      handler: (state) => {
        commands.insertHeading(state, 3);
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

// List Plugin
export const listPlugin: Plugin = {
  name: 'list',
  commands: [
    {
      name: 'toggleBulletList',
      execute: (state) => commands.insertBulletList(state),
      label: 'Bullet List',
    },
    {
      name: 'toggleOrderedList',
      execute: (state) => commands.insertOrderedList(state),
      label: 'Numbered List',
    },
  ],
  keymap: [
    {
      key: '8',
      ctrl: true,
      shift: true,
      handler: (state) => {
        commands.insertBulletList(state);
        return true;
      },
    },
    {
      key: '7',
      ctrl: true,
      shift: true,
      handler: (state) => {
        commands.insertOrderedList(state);
        return true;
      },
    },
  ],
  toolbar: [
    {
      type: 'button',
      command: 'toggleBulletList',
      label: '• List',
    },
    {
      type: 'button',
      command: 'toggleOrderedList',
      label: '1. List',
    },
  ],
};

// Code Plugin
export const codePlugin: Plugin = {
  name: 'code',
  commands: [
    {
      name: 'toggleCodeBlock',
      execute: (state) => commands.insertCodeBlock(state),
      label: 'Code Block',
    },
    {
      name: 'toggleInlineCode',
      execute: (state) => commands.toggleCode(state),
      label: 'Inline Code',
    },
  ],
  keymap: [
    {
      key: 'e',
      ctrl: true,
      shift: true,
      handler: (state) => {
        commands.insertCodeBlock(state);
        return true;
      },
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
      execute: (state, href) => commands.insertLink(state, href as string),
      label: 'Insert Link',
    },
  ],
  keymap: [
    {
      key: 'k',
      ctrl: true,
      handler: (state) => {
        commands.insertLink(state);
        return true;
      },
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
      execute: (state, rows = 3, cols = 3) => commands.insertTable(state, rows as number, cols as number),
      label: 'Insert Table',
    },
  ],
  toolbar: [
    {
      type: 'button',
      command: 'insertTable',
      label: 'Table',
      icon: '📊',
    },
  ],
};