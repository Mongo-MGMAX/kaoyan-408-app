import { runCode, detectToolchains } from '../desktop/compiler.mjs';
console.log(JSON.stringify(await detectToolchains()));
const code = [
  '#include <stdio.h>',
  'int myfunc(int A[], int n, int m){ return n + m; }',
  'int main(){ int a[3]={1,2,3}; printf("%d\\n", myfunc(a,3,4)); return 0; }',
].join('\n');
const r = await runCode({ language: 'c', code });
console.log('ok=', r.ok, 'phase=', r.phase, 'stdout=', r.stdout.trim(), 'stderr=', r.stderr.trim());