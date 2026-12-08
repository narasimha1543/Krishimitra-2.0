/**
 * Mobile-emulation screenshot via the Chrome DevTools Protocol.
 *
 * Headless Chrome on Windows clamps `--window-size` to ~500px, which is too
 * wide to test phones. This script overrides the device metrics properly
 * (390×844, touch, DSF 2) and captures what a phone really sees.
 *
 * Usage: node scripts/mobile-shot.mjs <url> <out.png> [waitMs] [width] [height]
 */
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME =
  process.env.CHROME_PATH || "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe";

const url = process.argv[2];
const out = process.argv[3];
const waitMs = Number(process.argv[4] ?? 6000);
const width = Number(process.argv[5] ?? 390);
const height = Number(process.argv[6] ?? 844);

if (!url || !out) {
  console.error("usage: node scripts/mobile-shot.mjs <url> <out.png> [waitMs] [width] [height]");
  process.exit(1);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForDevtools() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch("http://127.0.0.1:9222/json/version");
      if (response.ok) return;
    } catch {
      /* not up yet */
    }
    await sleep(250);
  }
  throw new Error("Chrome DevTools endpoint did not start");
}

const profile = mkdtempSync(join(tmpdir(), "km-shot-"));
const chrome = spawn(
  CHROME,
  [
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--hide-scrollbars",
    "--remote-debugging-port=9222",
    `--user-data-dir=${profile}`,
  ],
  { stdio: "ignore" },
);

try {
  await waitForDevtools();

  const target = await fetch("http://127.0.0.1:9222/json/new?url=about:blank", { method: "PUT" });
  const { webSocketDebuggerUrl } = await target.json();

  const socket = new WebSocket(webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });

  let nextId = 1;
  const pending = new Map();
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (!message.id) return;
    pending.get(message.id)?.(message);
    pending.delete(message.id);
  });

  const send = (method, params = {}) =>
    new Promise((resolve) => {
      const id = nextId++;
      pending.set(id, resolve);
      socket.send(JSON.stringify({ id, method, params }));
    });

  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 2,
    mobile: true,
  });
  await send("Emulation.setTouchEmulationEnabled", { enabled: true });
  await send("Page.navigate", { url });
  await sleep(waitMs);

  // OFFLINE=1 simulates losing the connection after load (tests the banner).
  if (process.env.OFFLINE === "1") {
    await send("Network.enable");
    await send("Network.emulateNetworkConditions", {
      offline: true,
      latency: 0,
      downloadThroughput: 0,
      uploadThroughput: 0,
    });
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }

  const metrics = await send("Runtime.evaluate", {
    expression:
      "JSON.stringify({url: location.pathname, inner: window.innerWidth, scroll: document.documentElement.scrollWidth})",
    returnByValue: true,
  });
  console.log(`metrics ${metrics.result?.result?.value ?? "unavailable"}`);

  const shot = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(out, Buffer.from(shot.result.data, "base64"));
  console.log(`saved ${out} (${width}x${height})`);
  socket.close();
} finally {
  chrome.kill();
}
