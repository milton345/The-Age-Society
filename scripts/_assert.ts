/** Mini-arnés de asserts con el formato que cuenta scripts/run_all.mjs ("N pasaron"). */
let pass = 0;
let fail = 0;
export function check(name: string, cond: unknown, detail?: unknown): void {
  if (cond) {
    pass++;
    console.log(`  ✓ ${name}`);
  } else {
    fail++;
    console.log(`  ✗ ${name}${detail !== undefined ? ` — ${JSON.stringify(detail)}` : ""}`);
  }
}
export function section(title: string): void {
  console.log(`\n${title}`);
}
export function done(): void {
  console.log(`\n${pass} pasaron, ${fail} fallaron\n`);
  if (fail > 0) process.exit(1);
}
