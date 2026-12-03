import { destinationFor } from "../src/redirect.js";
import { strict as assert } from "node:assert";

const cases = [
  ["https://sol.new/icons", "https://icons.sol.new/"],
  ["https://sol.new/icons/", "https://icons.sol.new/"],
  ["https://sol.new/icons/foo/bar.svg?x=1", "https://icons.sol.new/foo/bar.svg?x=1"],
  ["https://sol.new/icons?ref=nav", "https://icons.sol.new/?ref=nav"],
  ["https://sol.new/icons/?ref=nav", "https://icons.sol.new/?ref=nav"],
  ["https://www.sol.new/icons/some/path", "https://icons.sol.new/some/path"],
  ["https://sol.new/", null],
  ["https://sol.new/iconsxyz", null],
  ["https://sol.new/icon", null],
  ["https://sol.new/Icons", null],
  ["https://sol.new/icons-extra", null],
];

let failed = 0;
for (const [input, expected] of cases) {
  const got = destinationFor(input);
  try {
    assert.equal(got, expected, `${input} -> ${expected}`);
    console.log("ok ", input, "->", got);
  } catch (err) {
    failed++;
    console.error("FAIL", input, "expected", expected, "got", got);
  }
}

if (failed) {
  console.error(`\n${failed} test(s) failed`);
  process.exit(1);
}
console.log(`\n${cases.length} tests passed`);
