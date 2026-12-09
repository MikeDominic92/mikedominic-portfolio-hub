import { mkdirSync, rmSync } from 'node:fs';

export default function globalSetup(): void {
  rmSync('qa-artifacts', { recursive: true, force: true });
  mkdirSync('qa-artifacts', { recursive: true });
}
