// Writes public/sw.js with the current asset list; the cache name changes whenever any asset changes.
const fs = require("fs"),
  path = require("path"),
  crypto = require("crypto");
const walk = (d) =>
  fs
    .readdirSync(d, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const files = [...walk("public/a"), ...walk("public/fonts")].sort();
const hash = crypto.createHash("sha1");
for (const f of files) hash.update(f).update(fs.readFileSync(f));
hash.update(fs.readFileSync("scripts/sw.template.js"));
const assets = files.map((f) => "/" + path.relative("public", f).split(path.sep).join("/"));
const tpl = fs.readFileSync("scripts/sw.template.js", "utf8");
fs.writeFileSync(
  "public/sw.js",
  tpl
    .replace("__CACHE__", "soltan-" + hash.digest("hex").slice(0, 8))
    .replace("__ASSETS__", JSON.stringify(assets)),
);
console.log(`sw.js: ${assets.length} assets`);
