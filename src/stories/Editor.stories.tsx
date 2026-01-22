// src/stories/Editor.stories.tsx

import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Editor } from '../components/Editor';
import { CollaborationPanel } from '../components/CollaborationPanel';
import type { Node } from '../editor/core/schema';

const meta: Meta<typeof Editor> = {
  title: 'Editor/Editor',
  component: Editor,
  parameters: {
    layout: 'fullscreen',
    a11y: {
      config: {
        rules: [
          {
            id: 'color-contrast',
            enabled: true,
          },
          {
            id: 'label',
            enabled: true,
          },
        ],
      },
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof Editor>;

export const Default: Story = {
  args: {},
};

export const WithInitialContent: Story = {
  args: {
    initialContent: {
      type: 'document',
      id: 'root',
      children: [
        {
          type: 'heading',
          id: 'h1',
          attrs: { level: 1 },
          children: [{ type: 'text', text: 'Welcome to the Editor' }],
        },
        {
          type: 'paragraph',
          id: 'p1',
          children: [
            { type: 'text', text: 'This is a ' },
            { type: 'text', text: 'rich text editor', marks: [{ type: 'bold' }] },
            { type: 'text', text: ' built from scratch with React and TypeScript.' },
          ],
        },
        {
          type: 'list',
          id: 'list1',
          attrs: { ordered: false },
          children: [
            {
              type: 'listItem',
              id: 'li1',
              children: [
                {
                  type: 'paragraph',
                  id: 'p2',
                  children: [{ type: 'text', text: 'Block formatting' }],
                },
              ],
            },
            {
              type: 'listItem',
              id: 'li2',
              children: [
                {
                  type: 'paragraph',
                  id: 'p3',
                  children: [{ type: 'text', text: 'Inline formatting' }],
                },
              ],
            },
            {
              type: 'listItem',
              id: 'li3',
              children: [
                {
                  type: 'paragraph',
                  id: 'p4',
                  children: [{ type: 'text', text: 'Collaborative editing' }],
                },
              ],
            },
          ],
        },
      ],
    },
  },
};

export const ReadOnly: Story = {
  args: {
    readOnly: true,
    initialContent: {
      type: 'document',
      id: 'root',
      children: [
        {
          type: 'paragraph',
          id: 'p1',
          children: [{ type: 'text', text: 'This editor is in read-only mode.' }],
        },
      ],
    },
  },
};

export const CodeBlock: Story = {
  args: {
    initialContent: {
      type: 'document',
      id: 'root',
      children: [
        {
          type: 'heading',
          id: 'h1',
          attrs: { level: 2 },
          children: [{ type: 'text', text: 'Code Example' }],
        },
        {
          type: 'code',
          id: 'code1',
          children: [
            {
              type: 'text',
              text: 'function hello() {\n  console.log("Hello, world!");\n}',
            },
          ],
        },
      ],
    },
  },
};

export const TableExample: Story = {
  args: {
    initialContent: {
      type: 'document',
      id: 'root',
      children: [
        {
          type: 'table',
          id: 'table1',
          children: [
            {
              type: 'tableRow',
              id: 'tr1',
              children: [
                {
                  type: 'tableCell',
                  id: 'th1',
                  attrs: { header: true },
                  children: [{ type: 'text', text: 'Name' }],
                },
                {
                  type: 'tableCell',
                  id: 'th2',
                  attrs: { header: true },
                  children: [{ type: 'text', text: 'Role' }],
                },
              ],
            },
            {
              type: 'tableRow',
              id: 'tr2',
              children: [
                {
                  type: 'tableCell',
                  id: 'td1',
                  children: [{ type: 'text', text: 'Alice' }],
                },
                {
                  type: 'tableCell',
                  id: 'td2',
                  children: [{ type: 'text', text: 'Developer' }],
                },
              ],
            },
          ],
        },
      ],
    },
  },
};

export const WithChangeHandler: Story = {
  render: (args) => {
    const [content, setContent] = useState<Node | null>(null);
    
    return (
      <div className="p-4">
        <Editor {...args} onChange={setContent} />
        <div className="mt-4 p-4 bg-gray-100 rounded">
          <h3 className="font-bold mb-2">Current Content (JSON):</h3>
          <pre className="text-xs overflow-auto max-h-64">
            {JSON.stringify(content, null, 2)}
          </pre>
        </div>
      </div>
    );
  },
};

export const KeyboardNavigation: Story = {
  args: {
    initialContent: {
      type: 'document',
      id: 'root',
      children: [
        {
          type: 'heading',
          id: 'h1',
          attrs: { level: 2 },
          children: [{ type: 'text', text: 'Keyboard Shortcuts' }],
        },
        {
          type: 'list',
          id: 'list1',
          attrs: { ordered: false },
          children: [
            {
              type: 'listItem',
              id: 'li1',
              children: [
                {
                  type: 'paragraph',
                  id: 'p1',
                  children: [
                    { type: 'text', text: 'Ctrl+B', marks: [{ type: 'bold' }] },
                    { type: 'text', text: ' - Bold' },
                  ],
                },
              ],
            },
            {
              type: 'listItem',
              id: 'li2',
              children: [
                {
                  type: 'paragraph',
                  id: 'p2',
                  children: [
                    { type: 'text', text: 'Ctrl+I', marks: [{ type: 'bold' }] },
                    { type: 'text', text: ' - Italic' },
                  ],
                },
              ],
            },
            {
              type: 'listItem',
              id: 'li3',
              children: [
                {
                  type: 'paragraph',
                  id: 'p3',
                  children: [
                    { type: 'text', text: '/', marks: [{ type: 'bold' }] },
                    { type: 'text', text: ' - Open slash menu' },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  },
  parameters: {
    docs: {
      description: {
        story: 'All editor functions are accessible via keyboard. Try using Tab to navigate the toolbar, then use keyboard shortcuts to format text.',
      },
    },
  },
};

export const CollaborativeEditing: Story = {
  render: () => <CollaborationPanel />,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        story: 'Multiple clients editing simultaneously with CRDT-based conflict resolution. Changes sync automatically and converge to the same state.',
      },
    },
  },
};

// Accessibility testing story
export const HighContrastMode: Story = {
  args: {
    initialContent: {
      type: 'document',
      id: 'root',
      children: [
        {
          type: 'paragraph',
          id: 'p1',
          children: [
            { type: 'text', text: 'This editor maintains readability in high contrast mode.' },
          ],
        },
      ],
    },
  },
  parameters: {
    backgrounds: {
      default: 'dark',
    },
    docs: {
      description: {
        story: 'Editor is tested for high contrast mode compatibility and maintains proper color contrast ratios.',
      },
    },
  },
};

// Edge case: Empty document
export const EmptyDocument: Story = {
  args: {
    initialContent: {
      type: 'document',
      id: 'root',
      children: [
        {
          type: 'paragraph',
          id: 'p1',
          children: [{ type: 'text', text: '' }],
        },
      ],
    },
  },
};

// Edge case: Complex nested structure
export const ComplexNesting: Story = {
  args: {
    initialContent: {
      type: 'document',
      id: 'root',
      children: [
        {
          type: 'list',
          id: 'list1',
          attrs: { ordered: true },
          children: [
            {
              type: 'listItem',
              id: 'li1',
              children: [
                {
                  type: 'paragraph',
                  id: 'p1',
                  children: [{ type: 'text', text: 'First level item' }],
                },
                {
                  type: 'list',
                  id: 'list2',
                  attrs: { ordered: false },
                  children: [
                    {
                      type: 'listItem',
                      id: 'li2',
                      children: [
                        {
                          type: 'paragraph',
                          id: 'p2',
                          children: [{ type: 'text', text: 'Nested item 1' }],
                        },
                      ],
                    },
                    {
                      type: 'listItem',
                      id: 'li3',
                      children: [
                        {
                          type: 'paragraph',
                          id: 'p3',
                          children: [{ type: 'text', text: 'Nested item 2' }],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  },
};