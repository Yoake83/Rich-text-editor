// src/editor/core/commands.ts

import type { EditorState } from './document';

function getBlockElement(node: Node | null): HTMLElement | null {
  while (node && node.nodeType !== Node.ELEMENT_NODE) {
    node = node.parentNode;
  }
  if (!node) return null;

  const el = node as HTMLElement;
  return el.closest('p, h1, h2, h3, h4, h5, h6, li, div');
}

/* ---------------- INLINE FORMATTING ---------------- */

export function toggleBold(state: EditorState): EditorState {
  document.execCommand('bold');
  return state;
}

export function toggleItalic(state: EditorState): EditorState {
  document.execCommand('italic');
  return state;
}

export function toggleCode(state: EditorState): EditorState {
  document.execCommand('insertHTML', false, '<code></code>');
  return state;
}

/* ---------------- BLOCK FORMATTING ---------------- */
export function insertHeading(
  state: EditorState,
  level: number
): EditorState {
  const range = getRange();
  if (!range) return state;

  const block =
    isInside(range.startContainer, 'p') ||
    isInside(range.startContainer, 'div');

  if (!block) return state;

  const h = document.createElement(`h${level}`);
  h.innerHTML = block.innerHTML;
  block.replaceWith(h);

  return { ...state };
}


/* ---------------- LISTS ---------------- */

export function insertBulletList(state: EditorState): EditorState {
  const range = getRange();
  if (!range) return state;

  const list = isInside(range.startContainer, 'ul');
  if (list) return state; // prevent duplicates

  const ul = document.createElement('ul');
  ul.className = 'list-disc ml-6';

  const li = document.createElement('li');
  li.appendChild(range.extractContents());

  ul.appendChild(li);
  range.insertNode(ul);

  return { ...state };
}


export function insertOrderedList(state: EditorState): EditorState {
  const range = getRange();
  if (!range) return state;

  const list = isInside(range.startContainer, 'ol');
  if (list) return state;

  const ol = document.createElement('ol');
  ol.className = 'list-decimal ml-6';

  const li = document.createElement('li');
  li.appendChild(range.extractContents());

  ol.appendChild(li);
  range.insertNode(ol);

  return { ...state };
}


function insertList(tag: 'ul' | 'ol', style: string): EditorState {
  const sel = window.getSelection();
  if (!sel || !sel.anchorNode) return {} as EditorState;

  const block = getBlockElement(sel.anchorNode);
  if (!block) return {} as EditorState;

  const list = document.createElement(tag);
  list.className = `ml-6 ${style}`;

  const li = document.createElement('li');
  li.innerHTML = block.innerHTML || '<br>';

  list.appendChild(li);
  block.replaceWith(list);

  placeCursorAtEnd(li);
  return {} as EditorState;
}

/* ---------------- CODE BLOCK ---------------- */

export function insertCodeBlock(state: EditorState): EditorState {
  const sel = window.getSelection();
  if (!sel || !sel.anchorNode) return state;

  const block = getBlockElement(sel.anchorNode);
  if (!block) return state;

  const pre = document.createElement('pre');
  pre.className = 'bg-gray-900 text-gray-100 p-4 rounded my-4';

  const code = document.createElement('code');
  code.textContent = block.textContent || '';

  pre.appendChild(code);
  block.replaceWith(pre);

  placeCursorAtEnd(code);
  return state;
}

/* ---------------- TABLE ---------------- */

export function insertTable(state: EditorState, rows = 3, cols = 3): EditorState {
  const sel = window.getSelection();
  if (!sel || !sel.rangeCount) return state;

  const table = document.createElement('table');
  table.className = 'border border-collapse w-full my-4';

  for (let r = 0; r < rows; r++) {
    const tr = document.createElement('tr');
    for (let c = 0; c < cols; c++) {
      const td = document.createElement(r === 0 ? 'th' : 'td');
      td.textContent = r === 0 ? `Header ${c + 1}` : 'Cell';
      td.className = 'border px-3 py-2';
      tr.appendChild(td);
    }
    table.appendChild(tr);
  }

  sel.getRangeAt(0).insertNode(table);
  return state;
}

/* ---------------- LINK ---------------- */

export function insertLink(state: EditorState, href?: string): EditorState {
  const url = href || prompt('Enter URL');
  if (!url) return state;

  document.execCommand('createLink', false, url);
  return state;
}

/* ---------------- UTILS ---------------- */

function placeCursorAtEnd(el: HTMLElement) {
  const range = document.createRange();
  range.selectNodeContents(el);
  range.collapse(false);

  const sel = window.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(range);
}
