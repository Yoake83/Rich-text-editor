import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Editor } from '../Editor';

describe('Editor Component', () => {
  it('should render without crashing', () => {
    render(<Editor />);
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  it('should have proper ARIA attributes', () => {
    render(<Editor />);
    const editor = screen.getByRole('textbox');
    
    expect(editor).toHaveAttribute('aria-label');
    expect(editor).toHaveAttribute('aria-multiline', 'true');
  });

  it('should render toolbar when not read-only', () => {
    render(<Editor readOnly={false} />);
    expect(screen.getByRole('toolbar')).toBeInTheDocument();
  });

  it('should not render toolbar when read-only', () => {
    render(<Editor readOnly={true} />);
    expect(screen.queryByRole('toolbar')).not.toBeInTheDocument();
  });

  it('should have contentEditable based on readOnly prop', () => {
    const { rerender } = render(<Editor readOnly={false} />);
    let editor = screen.getByRole('textbox');
    expect(editor).toHaveAttribute('contentEditable', 'true');

    rerender(<Editor readOnly={true} />);
    editor = screen.getByRole('textbox');
    expect(editor).toHaveAttribute('contentEditable', 'false');
  });
});
