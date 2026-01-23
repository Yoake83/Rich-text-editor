// src/stories/Editor.stories.tsx

import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { SimpleEditor } from '../components/SimpleEditor';
import { CollaborationPanel } from '../components/CollaborationPanel';

const meta: Meta<typeof SimpleEditor> = {
  title: 'Editor/Editor',
  component: SimpleEditor,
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
type Story = StoryObj<typeof SimpleEditor>;

export const Default: Story = {
  args: {},
};

export const ReadOnly: Story = {
  args: {
    readOnly: true,
  },
};

export const WithChangeHandler: Story = {
  render: (args) => {
    const [content, setContent] = useState<string>('');
    
    return (
      <div className="p-4 space-y-4">
        <SimpleEditor {...args} onChange={setContent} />
        <div className="mt-4 p-4 bg-gray-100 rounded">
          <h3 className="font-bold mb-2">Current Content (HTML):</h3>
          <pre className="text-xs overflow-auto max-h-64 whitespace-pre-wrap break-words">
            {content || '(empty)'}
          </pre>
        </div>
      </div>
    );
  },
};

export const KeyboardNavigation: Story = {
  args: {},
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

export const HighContrastMode: Story = {
  args: {},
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

export const FormattingFeatures: Story = {
  render: () => (
    <div className="p-4">
      <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded">
        <h3 className="font-bold text-blue-900 mb-2">Available Features:</h3>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>✓ <strong>Bold</strong> (Ctrl+B or button)</li>
          <li>✓ <em>Italic</em> (Ctrl+I or button)</li>
          <li>✓ Headings (H1, H2, H3)</li>
          <li>✓ Bullet & numbered lists</li>
          <li>✓ Code blocks</li>
          <li>✓ Links (Ctrl+K)</li>
          <li>✓ Tables</li>
          <li>✓ Slash menu (/)</li>
        </ul>
      </div>
      <SimpleEditor />
    </div>
  ),
};

export const SlashMenuDemo: Story = {
  render: () => (
    <div className="p-4">
      <div className="mb-4 p-4 bg-purple-50 border border-purple-200 rounded">
        <h3 className="font-bold text-purple-900 mb-2">Try the Slash Menu:</h3>
        <p className="text-sm text-purple-800">
          Type <kbd className="px-2 py-1 bg-white rounded font-mono">/</kbd> anywhere in the editor to open the command menu.
          Use arrow keys to navigate and Enter to select.
        </p>
      </div>
      <SimpleEditor />
    </div>
  ),
};