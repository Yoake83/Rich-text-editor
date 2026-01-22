// src/editor/input/sanitizer.ts

import type { Node, Schema } from '../core/schema';

interface SanitizerConfig {
  allowedTags: Set<string>;
  allowedAttributes: Map<string, Set<string>>;
  allowedSchemes: Set<string>;
}

const defaultConfig: SanitizerConfig = {
  allowedTags: new Set([
    'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'ul', 'ol', 'li',
    'a', 'code', 'pre',
    'table', 'thead', 'tbody', 'tr', 'th', 'td',
    'blockquote', 'hr',
  ]),
  allowedAttributes: new Map([
    ['a', new Set(['href', 'title', 'target', 'rel'])],
    ['img', new Set(['src', 'alt', 'title', 'width', 'height'])],
    ['td', new Set(['colspan', 'rowspan'])],
    ['th', new Set(['colspan', 'rowspan', 'scope'])],
  ]),
  allowedSchemes: new Set(['http', 'https', 'mailto']),
};

export class HTMLSanitizer {
  private config: SanitizerConfig;
  private schema: Schema;

  constructor(schema: Schema, config: Partial<SanitizerConfig> = {}) {
    this.schema = schema;
    this.config = {
      allowedTags: config.allowedTags || defaultConfig.allowedTags,
      allowedAttributes: config.allowedAttributes || defaultConfig.allowedAttributes,
      allowedSchemes: config.allowedSchemes || defaultConfig.allowedSchemes,
    };
  }

  sanitizeHTML(html: string): Node {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    
    // Remove scripts and dangerous content
    this.removeScripts(doc.body);
    
    // Convert to our document format
    return this.parseNode(doc.body);
  }

  private removeScripts(element: HTMLElement): void {
    // Remove script tags
    const scripts = element.querySelectorAll('script');
    scripts.forEach(script => script.remove());

    // Remove event handlers
    const allElements = element.querySelectorAll('*');
    allElements.forEach(el => {
      const attrs = Array.from(el.attributes);
      attrs.forEach(attr => {
        if (attr.name.startsWith('on')) {
          el.removeAttribute(attr.name);
        }
      });
    });

    // Remove javascript: URLs
    const links = element.querySelectorAll('a[href], img[src]');
    links.forEach(link => {
      const href = link.getAttribute('href') || link.getAttribute('src');
      if (href && href.trim().toLowerCase().startsWith('javascript:')) {
        link.removeAttribute('href');
        link.removeAttribute('src');
      }
    });
  }

  private parseNode(element: HTMLElement | ChildNode): Node {
    // Text node
    if (element.nodeType === Node.TEXT_NODE) {
      return {
        type: 'text',
        text: element.textContent || '',
      };
    }

    if (element.nodeType !== Node.ELEMENT_NODE) {
      return { type: 'text', text: '' };
    }

    const el = element as HTMLElement;
    const tagName = el.tagName.toLowerCase();

    // Check if tag is allowed
    if (!this.config.allowedTags.has(tagName)) {
      // Parse children and flatten
      return this.parseChildren(el);
    }

    // Map HTML tags to our node types
    const nodeType = this.mapHTMLTagToNodeType(tagName);
    if (!nodeType) {
      return this.parseChildren(el);
    }

    // Parse attributes
    const attrs = this.parseAttributes(el, tagName);

    // Parse children
    const children = Array.from(el.childNodes)
      .map(child => this.parseNode(child))
      .filter(node => node.type !== 'text' || node.text.length > 0);

    return {
      type: nodeType,
      id: `node-${Math.random().toString(36).slice(2)}`,
      attrs,
      children: children.length > 0 ? children : [{ type: 'text', text: '' }],
    };
  }

  private parseChildren(element: HTMLElement): Node {
    const children = Array.from(element.childNodes).map(child => this.parseNode(child));
    
    // If only one child, return it
    if (children.length === 1) {
      return children[0]!;
    }

    // Wrap in paragraph
    return {
      type: 'paragraph',
      id: `p-${Math.random().toString(36).slice(2)}`,
      children,
    };
  }

  private mapHTMLTagToNodeType(tagName: string): string | null {
    const mapping: Record<string, string> = {
      'p': 'paragraph',
      'h1': 'heading',
      'h2': 'heading',
      'h3': 'heading',
      'h4': 'heading',
      'h5': 'heading',
      'h6': 'heading',
      'ul': 'list',
      'ol': 'list',
      'li': 'listItem',
      'pre': 'code',
      'table': 'table',
      'tr': 'tableRow',
      'td': 'tableCell',
      'th': 'tableCell',
    };

    return mapping[tagName] || null;
  }

  private parseAttributes(element: HTMLElement, tagName: string): Record<string, unknown> {
    const attrs: Record<string, unknown> = {};
    const allowedAttrs = this.config.allowedAttributes.get(tagName);

    // Heading level
    if (tagName.startsWith('h')) {
      attrs['level'] = parseInt(tagName[1] || '1', 10);
    }

    // List type
    if (tagName === 'ol') {
      attrs['ordered'] = true;
    } else if (tagName === 'ul') {
      attrs['ordered'] = false;
    }

    // Table cell header
    if (tagName === 'th') {
      attrs['header'] = true;
    }

    // Parse allowed attributes
    if (allowedAttrs) {
      Array.from(element.attributes).forEach(attr => {
        if (allowedAttrs.has(attr.name)) {
          // Sanitize URLs
          if (attr.name === 'href' || attr.name === 'src') {
            const sanitized = this.sanitizeURL(attr.value);
            if (sanitized) {
              attrs[attr.name] = sanitized;
            }
          } else {
            attrs[attr.name] = attr.value;
          }
        }
      });
    }

    return attrs;
  }

  private sanitizeURL(url: string): string | null {
    try {
      const parsed = new URL(url, window.location.href);
      
      // Check if scheme is allowed
      if (!this.config.allowedSchemes.has(parsed.protocol.replace(':', ''))) {
        return null;
      }

      return parsed.href;
    } catch {
      // Invalid URL
      return null;
    }
  }

  // Markdown sanitizer
  sanitizeMarkdown(markdown: string): Node {
    // Simple markdown parser
    const lines = markdown.split('\n');
    const children: Node[] = [];

    let currentList: Node | null = null;
    let inCodeBlock = false;
    let codeLines: string[] = [];

    for (const line of lines) {
      // Code blocks
      if (line.trim().startsWith('```')) {
        if (inCodeBlock) {
          // End code block
          children.push({
            type: 'code',
            id: `code-${Math.random().toString(36).slice(2)}`,
            children: [{ type: 'text', text: codeLines.join('\n') }],
          });
          codeLines = [];
          inCodeBlock = false;
        } else {
          inCodeBlock = true;
        }
        continue;
      }

      if (inCodeBlock) {
        codeLines.push(line);
        continue;
      }

      // Headings
      const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
      if (headingMatch) {
        currentList = null;
        children.push({
          type: 'heading',
          id: `h-${Math.random().toString(36).slice(2)}`,
          attrs: { level: headingMatch[1]!.length },
          children: [{ type: 'text', text: headingMatch[2]! }],
        });
        continue;
      }

      // Lists
      const listMatch = line.match(/^(\s*)([-*+]|\d+\.)\s+(.+)$/);
      if (listMatch) {
        const ordered = /^\d+\./.test(listMatch[2]!);
        
        if (!currentList || currentList.attrs?.['ordered'] !== ordered) {
          currentList = {
            type: 'list',
            id: `list-${Math.random().toString(36).slice(2)}`,
            attrs: { ordered },
            children: [],
          };
          children.push(currentList);
        }

        currentList.children.push({
          type: 'listItem',
          id: `li-${Math.random().toString(36).slice(2)}`,
          children: [
            {
              type: 'paragraph',
              id: `p-${Math.random().toString(36).slice(2)}`,
              children: [this.parseInlineMarkdown(listMatch[3]!)],
            },
          ],
        });
        continue;
      }

      // Regular paragraph
      currentList = null;
      if (line.trim()) {
        children.push({
          type: 'paragraph',
          id: `p-${Math.random().toString(36).slice(2)}`,
          children: [this.parseInlineMarkdown(line)],
        });
      }
    }

    return {
      type: 'document',
      id: 'root',
      children: children.length > 0 ? children : [
        {
          type: 'paragraph',
          id: 'p1',
          children: [{ type: 'text', text: '' }],
        },
      ],
    };
  }

  private parseInlineMarkdown(text: string): Node {
    // Simple inline markdown parsing
    // In a real implementation, this would handle bold, italic, links, etc.
    return { type: 'text', text };
  }
}