// Fetch the transcript of a reel/video via Supadata and save it to data/transcripts/.
//
// Usage:  npm run transcript -- <video-url>
// Docs:   https://docs.supadata.ai/api-reference/endpoint/transcript/transcript

import { mkdir, writeFile } from "node:fs/promises";

const API_BASE = "https://api.supadata.ai/v1";
const POLL_INTERVAL_MS = 2000;
const POLL_TIMEOUT_MS = 5 * 60 * 1000;

const apiKey = process.env.SUPADATA_API_KEY;
const videoUrl = process.argv[2];

if (!apiKey || apiKey.startsWith("paste-")) {
  fail("SUPADATA_API_KEY is missing. Copy .env.example to .env and add your key.");
}
if (!videoUrl) {
  fail("Usage: npm run transcript -- <video-url>");
}

async function supadata(path) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "x-api-key": apiKey },
  }).catch((err) => fail(`Couldn't reach Supadata (${err.cause?.code || err.message}). Check your connection and try again.`));
  const body = await res.json().catch(() => ({}));
  if (!res.ok || res.status === 206) {
    const reason = body.message || body.error || res.statusText;
    fail(`Supadata error (${res.status}): ${reason}`);
  }
  return { status: res.status, body };
}

// Long videos are processed as a background job; poll until it finishes.
async function waitForJob(jobId) {
  const deadline = Date.now() + POLL_TIMEOUT_MS;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
    const { body } = await supadata(`/transcript/${jobId}`);
    if (body.status === "completed") return body;
    if (body.status === "failed") {
      fail(`Transcript job failed: ${body.error?.message || "unknown error"}`);
    }
    console.error(`…job ${body.status}`);
  }
  fail("Timed out waiting for the transcript job.");
}

function fail(message) {
  console.error(`✖ ${message}`);
  process.exit(1);
}

const params = new URLSearchParams({ url: videoUrl, text: "true", mode: "auto" });
const first = await supadata(`/transcript?${params}`);
const result = first.status === 202 ? await waitForJob(first.body.jobId) : first.body;

const transcript = (result.content || "").trim();
if (!transcript) fail("No speech found in this video.");

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const file = `data/transcripts/${stamp}.md`;
await mkdir("data/transcripts", { recursive: true });
await writeFile(
  file,
  `# Transcript\n\n- Source: ${videoUrl}\n- Language: ${result.lang}\n- Fetched: ${new Date().toISOString()}\n\n${transcript}\n`
);

console.log(transcript);
console.error(`\n✔ Saved to ${file}`);
