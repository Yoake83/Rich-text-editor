// src/editor/core/schema.ts

export type NodeType = 
  | 'document'
  | 'paragraph'
  | 'heading'
  | 'list'
  | 'listItem'
  | 'code'
  | 'table'
  | 'tableRow'
  | 'tableCell'
  | 'text';

export type MarkType = 'bold' | 'italic' | 'code' | 'link';

export interface Mark {
  type: MarkType;
  attrs?: Record<string, unknown>;
}

export interface TextNode {
  type: 'text';
  text: string;
  marks?: Mark[];
}

export interface ElementNode {
  type: Exclude<NodeType, 'text'>;
  id: string;
  attrs?: Record<string, unknown>;
  children: Node[];
}

export type Node = TextNode | ElementNode;

export interface NodeSpec {
  type: NodeType;
  content: string; // Content expression like "block+" or "inline*"
  marks?: MarkType[];
  attrs?: Record<string, { default?: unknown; required?: boolean }>;
  group?: string;
  inline?: boolean;
  selectable?: boolean;
  toDOM?: (node: ElementNode) => HTMLElement;
  parseDOM?: Array<{
    tag: string;
    attrs?: (element: HTMLElement) => Record<string, unknown>;
  }>;
}

export interface MarkSpec {
  type: MarkType;
  attrs?: Record<string, { default?: unknown }>;
  toDOM?: (mark: Mark) => HTMLElement;
  parseDOM?: Array<{
    tag: string;
    attrs?: (element: HTMLElement) => Record<string, unknown>;
  }>;
}

export class Schema {
  nodes: Map<NodeType, NodeSpec>;
  marks: Map<MarkType, MarkSpec>;

  constructor(nodes: NodeSpec[], marks: MarkSpec[]) {
    this.nodes = new Map(nodes.map(n => [n.type, n]));
    this.marks = new Map(marks.map(m => [m.type, m]));
  }

  getNodeSpec(type: NodeType): NodeSpec | undefined {
    return this.nodes.get(type);
  }

  getMarkSpec(type: MarkType): MarkSpec | undefined {
    return this.marks.get(type);
  }

  isValidNode(node: Node): boolean {
    if (node.type === 'text') {
      return typeof node.text === 'string';
    }

    const spec = this.getNodeSpec(node.type);
    if (!spec) return false;

    // Validate children based on content expression
    return this.validateContent(node, spec);
  }

  private validateContent(node: ElementNode, spec: NodeSpec): boolean {
    const contentExpr = spec.content;
    
    // Simple content validation
    if (contentExpr === 'text*') {
      return node.children.every(child => child.type === 'text');
    }
    
    if (contentExpr === 'block+') {
      return node.children.length > 0 && 
        node.children.every(child => this.isBlockNode(child));
    }

    if (contentExpr === 'inline*') {
      return node.children.every(child => this.isInlineNode(child));
    }

    return true;
  }

  private isBlockNode(node: Node): boolean {
    if (node.type === 'text') return false;
    const spec = this.getNodeSpec(node.type);
    return spec ? !spec.inline : false;
  }

  private isInlineNode(node: Node): boolean {
    if (node.type === 'text') return true;
    const spec = this.getNodeSpec(node.type);
    return spec ? !!spec.inline : false;
  }
}

// Default schema definition
export const defaultNodes: NodeSpec[] = [
  {
    type: 'document',
    content: 'block+',
  },
  {
    type: 'paragraph',
    content: 'inline*',
    group: 'block',
    toDOM: () => {
      const p = document.createElement('p');
      p.className = 'mb-4';
      return p;
    },
    parseDOM: [{ tag: 'p' }],
  },
  {
    type: 'heading',
    content: 'inline*',
    group: 'block',
    attrs: {
      level: { default: 1 },
    },
    toDOM: (node) => {
      const level = (node.attrs?.['level'] as number) || 1;
      const h = document.createElement(`h${level}`) as HTMLHeadingElement;
      h.className = `text-${4 - level}xl font-bold mb-4 mt-6`;
      return h;
    },
    parseDOM: [
      { tag: 'h1', attrs: () => ({ level: 1 }) },
      { tag: 'h2', attrs: () => ({ level: 2 }) },
      { tag: 'h3', attrs: () => ({ level: 3 }) },
      { tag: 'h4', attrs: () => ({ level: 4 }) },
      { tag: 'h5', attrs: () => ({ level: 5 }) },
      { tag: 'h6', attrs: () => ({ level: 6 }) },
    ],
  },
  {
    type: 'list',
    content: 'listItem+',
    group: 'block',
    attrs: {
      ordered: { default: false },
    },
    toDOM: (node) => {
      const el = document.createElement(node.attrs?.['ordered'] ? 'ol' : 'ul');
      el.className = 'ml-6 mb-4 list-disc';
      return el;
    },
    parseDOM: [
      { tag: 'ul', attrs: () => ({ ordered: false }) },
      { tag: 'ol', attrs: () => ({ ordered: true }) },
    ],
  },
  {
    type: 'listItem',
    content: 'paragraph block*',
    toDOM: () => {
      const li = document.createElement('li');
      li.className = 'mb-2';
      return li;
    },
    parseDOM: [{ tag: 'li' }],
  },
  {
    type: 'code',
    content: 'text*',
    group: 'block',
    marks: '',
    toDOM: () => {
      const pre = document.createElement('pre');
      pre.className = 'bg-gray-100 p-4 rounded-lg mb-4 overflow-x-auto';
      const code = document.createElement('code');
      code.className = 'text-sm font-mono';
      pre.appendChild(code);
      return pre;
    },
    parseDOM: [{ tag: 'pre' }],
  },
  {
    type: 'table',
    content: 'tableRow+',
    group: 'block',
    toDOM: () => {
      const table = document.createElement('table');
      table.className = 'border-collapse w-full mb-4';
      return table;
    },
    parseDOM: [{ tag: 'table' }],
  },
  {
    type: 'tableRow',
    content: 'tableCell+',
    toDOM: () => document.createElement('tr'),
    parseDOM: [{ tag: 'tr' }],
  },
  {
    type: 'tableCell',
    content: 'inline*',
    attrs: {
      colspan: { default: 1 },
      rowspan: { default: 1 },
      header: { default: false },
    },
    toDOM: (node) => {
      const cell = document.createElement(node.attrs?.['header'] ? 'th' : 'td');
      cell.className = 'border border-gray-300 px-4 py-2';
      return cell;
    },
    parseDOM: [
      { tag: 'td', attrs: () => ({ header: false }) },
      { tag: 'th', attrs: () => ({ header: true }) },
    ],
  },
  {
    type: 'text',
    content: '',
    inline: true,
  },
];

export const defaultMarks: MarkSpec[] = [
  {
    type: 'bold',
    toDOM: () => {
      const strong = document.createElement('strong');
      strong.className = 'font-bold';
      return strong;
    },
    parseDOM: [{ tag: 'strong' }, { tag: 'b' }],
  },
  {
    type: 'italic',
    toDOM: () => {
      const em = document.createElement('em');
      em.className = 'italic';
      return em;
    },
    parseDOM: [{ tag: 'em' }, { tag: 'i' }],
  },
  {
    type: 'code',
    toDOM: () => {
      const code = document.createElement('code');
      code.className = 'bg-gray-100 px-1 py-0.5 rounded text-sm font-mono';
      return code;
    },
    parseDOM: [{ tag: 'code' }],
  },
  {
    type: 'link',
    attrs: {
      href: { required: true },
      title: {},
    },
    toDOM: (mark) => {
      const a = document.createElement('a');
      a.href = (mark.attrs?.['href'] as string) || '';
      a.className = 'text-blue-600 underline hover:text-blue-800';
      if (mark.attrs?.['title']) {
        a.title = mark.attrs['title'] as string;
      }
      return a;
    },
    parseDOM: [
      {
        tag: 'a[href]',
        attrs: (el) => ({
          href: el.getAttribute('href'),
          title: el.getAttribute('title'),
        }),
      },
    ],
  },
];

export const defaultSchema = new Schema(defaultNodes, defaultMarks);