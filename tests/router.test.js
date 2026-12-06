/*
 * Garde-fou du routeur : `doneress` doit rester disponible pour n'importe
 * quel `case`, sans être branchée sur une commande.
 *
 *   node tests/router.test.js
 */
const assert = require("assert");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");

// Retire les commentaires pour ne compter que le code exécutable.
const stripComments = (code) =>
  code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/[^\n]*/g, "$1");

const source = fs.readFileSync(path.join(ROOT, "case.js"), "utf8");
const lines = source.split("\n");

// 1) Le module est chargé avant le switch → accessible depuis tous les cases.
const requireIndex = lines.findIndex((line) =>
  /require\(['"]\.\/lib\/doneress['"]\)/.test(line),
);
const switchIndex = lines.findIndex((line) => line.trim().startsWith("switch(command)"));

assert.ok(requireIndex > -1, "case.js doit charger ./lib/doneress");
assert.ok(switchIndex > -1, "case.js doit contenir switch(command)");
assert.ok(requireIndex < switchIndex, "doneress doit être déclarée AVANT le switch(command)");

// 2) Aucune commande ne l'appelle : le code exécutable ne contient aucun appel.
const code = stripComments(source);
assert.strictEqual((code.match(/doneress\s*\(/g) || []).length, 0, "aucun case ne doit appeler doneress()");

// 3) Aucun autre fichier de commandes ne l'invoque non plus.
const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === "node_modules" || entry.name.startsWith(".")) return [];
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });

const offenders = walk(ROOT)
  .filter((file) => file.endsWith(".js"))
  .filter((file) => !file.includes("/lib/doneress.js") && !file.includes("/tests/"))
  .filter((file) => /doneress\s*\(/.test(stripComments(fs.readFileSync(file, "utf8"))));

assert.deepStrictEqual(
  offenders.map((file) => path.relative(ROOT, file)),
  [],
  "doneress ne doit être appelée par aucune commande",
);

console.log("✅ routeur : doneress déclarée avant le switch, branchée sur aucune commande");
