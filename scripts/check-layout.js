// Fails the build when a page limits its own width. See DESIGN.md.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const BANNED = [
  [/(?<![\w-])max-w-(?!full\b|none\b)[\w[\]./-]+/, 'limits the width'],
  [/className=.*(?<![\w-])container(?![\w-])/, 'caps the width at a breakpoint; use w-full'],
];

const problems = readdirSync('src', { recursive: true })
  .filter((file) => /\.(jsx|tsx|js|ts|css)$/.test(file))
  .flatMap((file) => {
    const path = join('src', file);
    return readFileSync(path, 'utf8')
      .split('\n')
      .flatMap((line, index) =>
        BANNED.flatMap(([pattern, why]) => {
          const found = line.match(pattern);
          const what = found?.[0].startsWith('max-w-') ? found[0] : 'container';
          return found ? [`${path}:${index + 1}  "${what}" ${why}`] : [];
        }),
      );
  });

if (problems.length) {
  console.error(`Pages must use the full width of the screen (DESIGN.md):\n${problems.join('\n')}`);
  process.exit(1);
}
