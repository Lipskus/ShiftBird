/* Exercise the predicate shared by advanced search and the native folder scan. */
const { strict: assert } = require("node:assert");
const fs = require("node:fs");
const vm = require("node:vm");
const matches = vm.runInNewContext(fs.readFileSync("src/search-match.js", "utf8") + "\nmatchesHeader");
const message = {
  author: '"Adam Test" <alipski@one.example>',
  recipients: ["office@example.test", "Other <alipski@two.example>"],
  ccList: ["A <other@example.test>", "team@example.test"],
  bccList: ["internal@example.test"],
  subject: "  Zażółć GĘŚLĄ 🚢  "
};
const cases = [
  ["author", "starts", "ALIPSKI", true],
  ["to", "starts", "alipski", true],
  ["author", "ends", "@one.example", true],
  ["author", "equals", "adam test", true],
  ["author", "equals", "alipski@two.example", false],
  ["author", "notEquals", "ALIPSKI@ONE.EXAMPLE", false],
  ["author", "notContains", "two.example", true],
  ["recipients", "notContains", "TEAM@", false],
  ["recipients", "notEquals", "internal@example.test", false],
  ["recipients", "notEquals", "missing@example.test", true],
  ["cc", "contains", "internal", false],
  ["bcc", "equals", "internal@example.test", true],
  ["to", "contains", "team@", false],
  ["subject", "equals", "ZAŻÓŁĆ gęślą 🚢".normalize("NFD"), true],
  ["subject", "ends", " 🚢", true],
  ["subject", "contains", " GĘŚLĄ ", true],
  ["subject", "starts", "gęślą", false],
  ["fullText", "contains", "two.example", true],
  ["cc", "empty", "", false],
  ["bcc", "present", "", true],
  ["bcc", "empty", "", true, {}],
  ["cc", "present", "", false, {ccList:[" ", ""]}],
  ["recipients", "present", "", true, {bccList:["b@example.test"]}],
  ["subject", "notContains", "abc", true, {}]
];
for (const [field, op, term, expected, header = message] of cases) {
  assert.equal(matches(header, field, op, term), expected, [field, op, term].join(" "));
}
console.log(cases.length, "search predicate cases passed");
