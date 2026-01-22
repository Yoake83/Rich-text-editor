import { describe, it, expect } from 'vitest';
import { HTMLSanitizer } from '../input/sanitizer';
import { defaultSchema } from '../core/schema';

describe('HTMLSanitizer', () => {
  const sanitizer = new HTMLSanitizer(defaultSchema);

  it('should remove script tags', () => {
    const html = '<p>Safe text</p><script>alert("XSS")</script>';
    const result = sanitizer.sanitizeHTML(html);
    
    expect(JSON.stringify(result)).not.toContain('script');
    expect(JSON.stringify(result)).not.toContain('alert');
  });

  it('should remove event handlers', () => {
    const html = '<p onclick="alert()">Click me</p>';
    const result = sanitizer.sanitizeHTML(html);
    
    expect(JSON.stringify(result)).not.toContain('onclick');
  });

  it('should sanitize javascript: URLs', () => {
    const html = '<a href="javascript:alert()">Link</a>';
    const result = sanitizer.sanitizeHTML(html);
    
    expect(JSON.stringify(result)).not.toContain('javascript:');
  });

  it('should preserve safe HTML structure', () => {
    const html = '<h1>Title</h1><p>Paragraph with <strong>bold</strong> text</p>';
    const result = sanitizer.sanitizeHTML(html);
    
    expect(result.type).toBe('document');
    expect(result.type !== 'text' && result.children).toHaveLength(2);
  });

  it('should parse markdown to document structure', () => {
    const markdown = '# Heading\n\nParagraph text\n\n- Item 1\n- Item 2';
    const result = sanitizer.sanitizeMarkdown(markdown);
    
    expect(result.type).toBe('document');
    expect(result.type !== 'text' && result.children.length).toBeGreaterThan(0);
  });
});

// src/components/__tests__/Editor.test.tsx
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