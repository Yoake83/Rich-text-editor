// src/editor/core/commands.ts

import type { EditorState } from './document';
import type { Node, Mark } from './schema';

export function toggleBold(state: EditorState): EditorState {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return state;

  // Execute browser command for now (simplified)
  document.execCommand('bold', false);
  
  return { ...state };
}

export function toggleItalic(state: EditorState): EditorState {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return state;

  document.execCommand('italic', false);
  
  return { ...state };
}

export function toggleCode(state: EditorState): EditorState {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return state;

  // Wrap in code tag
  const range = selection.getRangeAt(0);
  const code = document.createElement('code');
  code.className = 'bg-gray-100 px-1 py-0.5 rounded text-sm font-mono';
  
  try {
    range.surroundContents(code);
  } catch (e) {
    console.error('Could not apply code formatting', e);
  }
  
  return { ...state };
}

export function insertHeading(state: EditorState, level: number = 1): EditorState {
  const selection = window.getSelection();
  if (!selection) return state;

  // Get current block
  let node = selection.anchorNode;
  while (node && node.nodeType !== Node.ELEMENT_NODE) {
    node = node.parentNode;
  }

  if (!node) return state;

  const element = node as HTMLElement;
  const heading = document.createElement(`h${level}`);
  heading.className = `text-${4 - level}xl font-bold mb-4 mt-6`;
  heading.innerHTML = element.innerHTML || '<br>';

  element.replaceWith(heading);
  
  // Set cursor to end
  const range = document.createRange();
  range.selectNodeContents(heading);
  range.collapse(false);
  selection.removeAllRanges();
  selection.addRange(range);

  return { ...state };
}

export function insertBulletList(state: EditorState): EditorState {
  const selection = window.getSelection();
  if (!selection) return state;

  const ul = document.createElement('ul');
  ul.className = 'ml-6 mb-4 list-disc';
  
  const li = document.createElement('li');
  li.className = 'mb-2';
  li.innerHTML = '<br>';
  
  ul.appendChild(li);

  // Insert at cursor
  const range = selection.getRangeAt(0);
  range.deleteContents();
  range.insertNode(ul);

  // Set cursor in list item
  const newRange = document.createRange();
  newRange.selectNodeContents(li);
  newRange.collapse(false);
  selection.removeAllRanges();
  selection.addRange(newRange);

  return { ...state };
}

export function insertOrderedList(state: EditorState): EditorState {
  const selection = window.getSelection();
  if (!selection) return state;

  const ol = document.createElement('ol');
  ol.className = 'ml-6 mb-4 list-decimal';
  
  const li = document.createElement('li');
  li.className = 'mb-2';
  li.innerHTML = '<br>';
  
  ol.appendChild(li);

  // Insert at cursor
  const range = selection.getRangeAt(0);
  range.deleteContents();
  range.insertNode(ol);

  // Set cursor in list item
  const newRange = document.createRange();
  newRange.selectNodeContents(li);
  newRange.collapse(false);
  selection.removeAllRanges();
  selection.addRange(newRange);

  return { ...state };
}

export function insertCodeBlock(state: EditorState): EditorState {
  const selection = window.getSelection();
  if (!selection) return state;

  const pre = document.createElement('pre');
  pre.className = 'bg-gray-900 text-gray-100 p-4 rounded-lg mb-4 overflow-x-auto';
  
  const code = document.createElement('code');
  code.className = 'text-sm font-mono';
  code.textContent = '// Code here';
  
  pre.appendChild(code);

  const range = selection.getRangeAt(0);
  range.deleteContents();
  range.insertNode(pre);

  // Set cursor in code block
  const newRange = document.createRange();
  newRange.selectNodeContents(code);
  newRange.collapse(false);
  selection.removeAllRanges();
  selection.addRange(newRange);

  return { ...state };
}

export function insertTable(state: EditorState, rows: number = 3, cols: number = 3): EditorState {
  const selection = window.getSelection();
  if (!selection) return state;

  const table = document.createElement('table');
  table.className = 'border-collapse w-full mb-4 border border-gray-300';

  const tbody = document.createElement('tbody');

  for (let i = 0; i < rows; i++) {
    const tr = document.createElement('tr');
    
    for (let j = 0; j < cols; j++) {
      const td = document.createElement(i === 0 ? 'th' : 'td');
      td.className = 'border border-gray-300 px-4 py-2 text-left';
      td.innerHTML = i === 0 ? `Header ${j + 1}` : `Cell ${i},${j + 1}`;
      tr.appendChild(td);
    }
    
    tbody.appendChild(tr);
  }

  table.appendChild(tbody);

  const range = selection.getRangeAt(0);
  range.deleteContents();
  range.insertNode(table);

  return { ...state };
}

export function insertLink(state: EditorState, href?: string): EditorState {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return state;

  const url = href || prompt('Enter URL:');
  if (!url) return state;

  const range = selection.getRangeAt(0);
  const a = document.createElement('a');
  a.href = url;
  a.className = 'text-blue-600 underline hover:text-blue-800';
  a.target = '_blank';
  a.rel = 'noopener noreferrer';

  try {
    range.surroundContents(a);
  } catch (e) {
    // If can't surround, insert link
    a.textContent = url;
    range.deleteContents();
    range.insertNode(a);
  }

  return { ...state };
}