// Writes docs/DEVELOPMENT_LOG.md from the Git history, so the log cannot say anything else than what happened.
// Usage: node scripts/dev-log.mjs
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const START = '8d0c0d8'; // the smart platform milestone begins after this commit
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1e8 });
const PHASES = [
  ['Foundation', /^(chore|docs)\((audit|roadmap|env|api|standards|log)/], ['AI', /\(ai\)/], ['Design system', /\(design\)/], ['Customer website', /\(web\)/],
  ['Customer app', /\(customer\)/], ['Restaurant', /\(restaurant\)/], ['Rider', /\(rider\)/], ['Office', /\(admin\)/], ['Quality', /^(test|perf|security|fix)/], ['Documents', /^docs/],
];
const cell = (text) => text.replaceAll('|', '\\|');
const commits = git('log', '--reverse', '--no-merges', '--format=%x01%h%x02%as%x02%s', '--name-only', `${START}..HEAD`).split('\x01').slice(1).map((block) => {
  const [head, ...files] = block.trim().split('\n').filter(Boolean);
  const [hash, date, subject] = head.split('\x02');
  const modules = [...new Set(files.map((f) => (/^(apps|packages)\//.test(f) ? f.split('/').slice(0, 2).join('/') : f.split('/')[0])))];
  return { hash, date, subject, modules, phase: PHASES.find(([, test]) => test.test(subject))?.[0] ?? 'Platform' };
});
const rows = commits.map((c, i) => `| ${i + 1} | \`${c.hash}\` | ${c.date} | ${c.phase} | ${cell(c.subject)} | ${c.modules.slice(0, 4).join(', ')}${c.modules.length > 4 ? ' and more' : ''} |`);
writeFileSync('docs/DEVELOPMENT_LOG.md', `# Development log

Every change of the smart platform milestone, oldest first. Written by \`node scripts/dev-log.mjs\` from the Git history; do not edit it by hand.

Before each push all API tests, type checks, lint and builds ran; GitHub repeats them for every push. What was tested beyond that is in [FINAL_REPORT.md](FINAL_REPORT.md).

| # | Commit | Date | Phase | What | Where |
|---|---|---|---|---|---|
${rows.join('\n')}
`);
console.log(`${commits.length} commits`);
