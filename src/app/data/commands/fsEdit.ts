import { withNode } from './gitTree';
import type { DirectoryNode, FileNode, FSNode } from './types';

/** Files of the system (in /etc, /var…) written by a command that runs as root: they belong to root, and missing folders are made. */
const folder = (): DirectoryNode => ({ type: 'directory', children: {}, permissions: 'drwxr-xr-x', owner: 'root', group: 'root' });
export const systemFile = (content: string, permissions = '-rw-r--r--', group = 'root'): FileNode =>
  ({ type: 'file', content, permissions, owner: 'root', group, size: new TextEncoder().encode(content).length });

export function lookUp(root: DirectoryNode, path: string[]): FSNode | undefined {
  let node: FSNode | undefined = root;
  for (const part of path) {
    if (node?.type !== 'directory' || !Object.prototype.hasOwnProperty.call(node.children, part)) return undefined;
    node = node.children[part];
  }
  return node;
}

/** `overwrite` false: a file already there is left as it is. An overwritten file keeps its owner and its rights. */
export function withSystemFile(root: DirectoryNode, path: string[], content: string, overwrite = true): DirectoryNode {
  const old = lookUp(root, path);
  if (old && !overwrite) return root;
  let next = root;
  for (let i = 1; i < path.length; i++) if (!lookUp(next, path.slice(0, i))) next = withNode(next, path.slice(0, i), folder());
  const node = systemFile(content);
  return withNode(next, path, old?.type === 'file' ? { ...node, permissions: old.permissions, owner: old.owner, group: old.group } : node);
}

export function withoutNode(root: DirectoryNode, path: string[]): DirectoryNode {
  const parent = lookUp(root, path.slice(0, -1));
  if (parent?.type !== 'directory' || !lookUp(root, path)) return root;
  const children = { ...parent.children };
  delete children[path[path.length - 1]];
  return withNode(root, path.slice(0, -1), { ...parent, children });
}
