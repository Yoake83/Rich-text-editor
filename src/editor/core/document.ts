// src/editor/core/document.ts

import type { Node, Schema } from './schema';
import { CRDT } from '../collaboration/crdt';

export interface Selection {
  anchor: Position;
  head: Position;
}

export interface Position {
  path: number[];
  offset: number;
}

export interface EditorState {
  doc: Node;
  selection: Selection | null;
  schema: Schema;
  crdt: CRDT;
  clientId: string;
}

export class DocumentStore {
  private state: EditorState;
  private listeners: Set<(state: EditorState) => void>;

  constructor(schema: Schema, clientId: string) {
    const crdt = new CRDT(clientId);
    
    this.state = {
      doc: {
        type: 'document',
        id: 'root',
        children: [
          {
            type: 'paragraph',
            id: 'p1',
            children: [
              {
                type: 'text',
                text: '',
              },
            ],
          },
        ],
      },
      selection: null,
      schema,
      crdt,
      clientId,
    };

    this.listeners = new Set();
  }

  getState(): EditorState {
    return this.state;
  }

  setState(updater: (state: EditorState) => EditorState): void {
    this.state = updater(this.state);
    this.notify();
  }

  subscribe(listener: (state: EditorState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  // Document manipulation
  insertNode(path: number[], node: Node): void {
    this.setState(state => {
      const newDoc = this.cloneNode(state.doc);
      const parent = this.getNodeAtPath(newDoc, path.slice(0, -1));
      
      if (!parent || parent.type === 'text') return state;

      const index = path[path.length - 1];
      if (index === undefined) return state;
      
      parent.children.splice(index, 0, node);

      return { ...state, doc: newDoc };
    });
  }

  deleteNode(path: number[]): void {
    this.setState(state => {
      const newDoc = this.cloneNode(state.doc);
      const parent = this.getNodeAtPath(newDoc, path.slice(0, -1));
      
      if (!parent || parent.type === 'text') return state;

      const index = path[path.length - 1];
      if (index === undefined) return state;
      
      parent.children.splice(index, 1);

      return { ...state, doc: newDoc };
    });
  }

  updateNode(path: number[], updater: (node: Node) => Node): void {
    this.setState(state => {
      const newDoc = this.cloneNode(state.doc);
      const node = this.getNodeAtPath(newDoc, path);
      
      if (!node) return state;

      const updated = updater(node);
      const parent = this.getNodeAtPath(newDoc, path.slice(0, -1));
      
      if (!parent || parent.type === 'text') return state;

      const index = path[path.length - 1];
      if (index === undefined) return state;
      
      parent.children[index] = updated;

      return { ...state, doc: newDoc };
    });
  }

  setSelection(selection: Selection | null): void {
    this.setState(state => ({ ...state, selection }));
  }

  // Helper methods
  private getNodeAtPath(doc: Node, path: number[]): Node | null {
    let current: Node = doc;

    for (const index of path) {
      if (current.type === 'text') return null;
      const child = current.children[index];
      if (!child) return null;
      current = child;
    }

    return current;
  }

  private cloneNode(node: Node): Node {
    if (node.type === 'text') {
      return {
        ...node,
        marks: node.marks ? [...node.marks] : undefined,
      };
    }

    return {
      ...node,
      attrs: node.attrs ? { ...node.attrs } : undefined,
      children: node.children.map(child => this.cloneNode(child)),
    };
  }

  // Normalization - ensures document follows schema rules
  normalize(): void {
    this.setState(state => {
      const normalized = this.normalizeNode(state.doc, state.schema);
      return normalized !== state.doc ? { ...state, doc: normalized } : state;
    });
  }

  private normalizeNode(node: Node, schema: Schema): Node {
    if (node.type === 'text') return node;

    const spec = schema.getNodeSpec(node.type);
    if (!spec) return node;

    let normalized = false;
    let children = [...node.children];

    // Remove invalid children
    children = children.filter(child => {
      const childSpec = child.type === 'text' ? null : schema.getNodeSpec(child.type);
      return child.type === 'text' || childSpec !== undefined;
    });

    // Ensure minimum children
    if (spec.content === 'block+' && children.length === 0) {
      children = [{
        type: 'paragraph',
        id: `p-${Date.now()}`,
        children: [{ type: 'text', text: '' }],
      }];
      normalized = true;
    }

    // Recursively normalize children
    const normalizedChildren = children.map(child => this.normalizeNode(child, schema));

    if (normalized || normalizedChildren.some((child, i) => child !== children[i])) {
      return {
        ...node,
        children: normalizedChildren,
      };
    }

    return node;
  }

  // Serialization
  toJSON(): string {
    return JSON.stringify(this.state.doc, null, 2);
  }

  fromJSON(json: string): void {
    try {
      const doc = JSON.parse(json) as Node;
      this.setState(state => ({ ...state, doc }));
      this.normalize();
    } catch (error) {
      console.error('Failed to parse JSON:', error);
    }
  }

  // HTML serialization
  toHTML(): string {
    return this.nodeToHTML(this.state.doc);
  }

  private nodeToHTML(node: Node): string {
    if (node.type === 'text') {
      let html = this.escapeHTML(node.text);
      
      if (node.marks) {
        for (const mark of node.marks) {
          switch (mark.type) {
            case 'bold':
              html = `<strong>${html}</strong>`;
              break;
            case 'italic':
              html = `<em>${html}</em>`;
              break;
            case 'code':
              html = `<code>${html}</code>`;
              break;
            case 'link':
              const href = this.escapeHTML((mark.attrs?.['href'] as string) || '');
              html = `<a href="${href}">${html}</a>`;
              break;
          }
        }
      }
      
      return html;
    }

    const children = node.children.map(child => this.nodeToHTML(child)).join('');

    switch (node.type) {
      case 'document':
        return `<div class="editor-content">${children}</div>`;
      case 'paragraph':
        return `<p>${children || '<br>'}</p>`;
      case 'heading': {
        const level = (node.attrs?.['level'] as number) || 1;
        return `<h${level}>${children}</h${level}>`;
      }
      case 'list': {
        const tag = node.attrs?.['ordered'] ? 'ol' : 'ul';
        return `<${tag}>${children}</${tag}>`;
      }
      case 'listItem':
        return `<li>${children}</li>`;
      case 'code':
        return `<pre><code>${children}</code></pre>`;
      case 'table':
        return `<table>${children}</table>`;
      case 'tableRow':
        return `<tr>${children}</tr>`;
      case 'tableCell': {
        const tag = node.attrs?.['header'] ? 'th' : 'td';
        return `<${tag}>${children}</${tag}>`;
      }
      default:
        return children;
    }
  }

  private escapeHTML(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}