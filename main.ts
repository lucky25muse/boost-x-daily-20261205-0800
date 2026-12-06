// Entry program for make.fun bounty boost-x-daily-20261205-0800.
// Reads POSTS.json beside this file, validates the manifest, and copies it
// byte-for-byte into the output directory. Node 22+, standard library only.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR || ".";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const inputPath = join(botDir, "POSTS.json");
const outputPath = join(outputDir, "POSTS.json");

const POST_RE = /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/([0-9]+)$/;
const MAX_POST_ID = 9223372036854775807n;
// X path segments that are not real author handles (the author-less
// /i/web/status/<id> form must never pass as an authored post).
const RESERVED_HANDLES = new Set(["i", "web", "home", "explore", "search", "settings"]);

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}

let raw;
try {
  raw = readFileSync(inputPath);
} catch (err) {
  fail(`cannot read ${inputPath}: ${err.message}`);
}

let manifest;
try {
  manifest = JSON.parse(raw.toString("utf8"));
} catch (err) {
  fail(`POSTS.json is not valid JSON: ${err.message}`);
}

if (manifest === null || typeof manifest !== "object" || Array.isArray(manifest)) {
  fail("POSTS.json must be a JSON object");
}

const posts = manifest.posts;
if (!Array.isArray(posts)) {
  fail('POSTS.json must contain a "posts" array');
}
if (posts.length < 1 || posts.length > 4) {
  fail(`posts must contain between 1 and 4 entries, got ${posts.length}`);
}

let handle = null;
const seenIds = new Set();

for (let index = 0; index < posts.length; index++) {
  const post = posts[index];
  const where = `posts[${index}]`;
  if (typeof post !== "string" || post.trim() === "") {
    fail(`${where}: every post entry must be a non-blank string`);
  }
  if (post !== post.trim()) {
    fail(`${where}: post address has surrounding whitespace`);
  }
  const match = POST_RE.exec(post);
  if (!match) {
    fail(`${where}: not a valid https://x.com/<handle>/status/<id> address: ${post}`);
  }
  const [, postHandle, id] = match;
  const normalizedHandle = postHandle.toLowerCase();
  if (RESERVED_HANDLES.has(normalizedHandle)) {
    fail(`${where}: "${postHandle}" is a reserved X path segment, not a real author handle: ${post}`);
  }
  if (!/[A-Za-z0-9]/.test(postHandle)) {
    fail(`${where}: handle "${postHandle}" must contain at least one letter or digit: ${post}`);
  }
  if (BigInt(id) === 0n || String(BigInt(id)) !== id) {
    fail(`${where}: post id is not in canonical decimal form: ${id}`);
  }
  if (BigInt(id) > MAX_POST_ID) {
    fail(`${where}: post id exceeds the maximum X snowflake id: ${id}`);
  }
  if (handle === null) {
    handle = normalizedHandle;
  } else if (normalizedHandle !== handle) {
    fail(`${where}: all posts must share one handle; found both @${handle} and @${normalizedHandle}`);
  }
  if (seenIds.has(id)) {
    fail(`${where}: duplicate post id: ${id}`);
  }
  seenIds.add(id);
}

try {
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(outputPath, raw);
} catch (err) {
  fail(`cannot write ${outputPath}: ${err.message}`);
}
console.log(`validated ${posts.length} post(s) for @${handle}; wrote ${outputPath}`);
