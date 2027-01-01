// The one thing these tests use of Node: reading a project file as text
declare module 'node:fs' {
  export function readFileSync(path: URL | string, encoding: 'utf8'): string;
}
