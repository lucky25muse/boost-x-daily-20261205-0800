// boost-x-daily-20261205-0800 entry program.
// Validates POSTS.json (1-4 X post addresses from one account) and copies
// the manifest unchanged into the output directory for the house to read.
// Node 22 standard library only; no network, no dependencies.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const RESERVED = new Set(["i", "web", "home", "explore", "search", "settings"]);
const SNOWFLAKE_LIMIT = 9223372036854775807n;

function die(reason) {
  process.stderr.write(`POSTS.json rejected: ${reason}\n`);
  process.exit(1);
}

function parseAddress(value, position) {
  const label = `posts[${position}]`;
  if (typeof value !== "string") die(`${label} is not a string`);
  if (value.length === 0 || value !== value.trim()) {
    die(`${label} is blank or padded with whitespace`);
  }
  const parts = value.split("/");
  const shapeOk =
    parts.length === 6 &&
    parts[0] === "https:" &&
    parts[1] === "" &&
    parts[2] === "x.com" &&
    parts[4] === "status";
  if (!shapeOk) die(`${label} is not an https://x.com/<handle>/status/<id> address`);
  const handle = parts[3];
  const idText = parts[5];
  if (!/^[A-Za-z0-9_]{1,15}$/.test(handle) || !/[A-Za-z0-9]/.test(handle)) {
    die(`${label} has an invalid handle: ${handle}`);
  }
  if (RESERVED.has(handle.toLowerCase())) {
    die(`${label} uses the reserved path segment "${handle}", not an author handle`);
  }
  if (!/^[0-9]+$/.test(idText)) die(`${label} has a non-numeric post id`);
  const id = BigInt(idText);
  if (id === 0n || id.toString() !== idText) {
    die(`${label} post id is not canonical decimal: ${idText}`);
  }
  if (id > SNOWFLAKE_LIMIT) die(`${label} post id is beyond the snowflake range`);
  return { handle: handle.toLowerCase(), id: idText };
}

function loadManifest(path) {
  let bytes;
  try {
    bytes = readFileSync(path);
  } catch (err) {
    die(`cannot read ${path} (${err.code || err.message})`);
  }
  let parsed;
  try {
    parsed = JSON.parse(bytes.toString("utf8"));
  } catch {
    die("POSTS.json is not valid JSON");
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    die("POSTS.json must hold a JSON object");
  }
  if (!Array.isArray(parsed.posts)) die('POSTS.json needs a "posts" array');
  if (parsed.posts.length < 1 || parsed.posts.length > 4) {
    die(`posts must list 1 to 4 addresses, found ${parsed.posts.length}`);
  }
  return { bytes, posts: parsed.posts };
}

function checkManifest(posts) {
  const seen = new Set();
  let owner = null;
  posts.forEach((value, index) => {
    const { handle, id } = parseAddress(value, index);
    if (owner === null) owner = handle;
    if (handle !== owner) {
      die(`posts mix two accounts: @${owner} and @${handle}`);
    }
    if (seen.has(id)) die(`post id ${id} is listed twice`);
    seen.add(id);
  });
  return owner;
}

const botDir = process.env.MAKEFUN_BOT_DIR || ".";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const { bytes, posts } = loadManifest(join(botDir, "POSTS.json"));
const owner = checkManifest(posts);
// The house reads the manifest exactly as committed, so copy the raw
// bytes rather than re-serializing the parsed object.
mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "POSTS.json"), bytes);
console.log(`ok: ${posts.length} post(s) by @${owner} copied to ${outputDir}/POSTS.json`);
