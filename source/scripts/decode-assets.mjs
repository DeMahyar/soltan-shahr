// Binary assets are stored in this repo as .b64 text (GitHub connector cannot push binaries).
// Run: node scripts/decode-assets.mjs  -> restores original files next to each .b64
import {readdirSync, readFileSync, writeFileSync, statSync} from "node:fs";
import {join} from "node:path";
let n=0;
function walk(d){for(const e of readdirSync(d)){const p=join(d,e);if(statSync(p).isDirectory()){if(e!=="node_modules")walk(p);}else if(p.endsWith(".b64")){writeFileSync(p.slice(0,-4),Buffer.from(readFileSync(p,"utf8").trim(),"base64"));n++;}}}
walk(new URL("..",import.meta.url).pathname);
console.log("decoded",n,"assets");
