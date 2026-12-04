import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const serverDir = path.join(rootDir, "server");
const clientDir = path.join(rootDir, "client");
const serverRunner = path.join(serverDir, "node_modules", "nodemon", "bin", "nodemon.js");
const clientRunner = path.join(clientDir, "node_modules", "vite", "bin", "vite.js");
const backendUrl = `http://127.0.0.1:${process.env.PORT || 5000}/api/health`;

function startService(name, runner, args, cwd) {
  const child = spawn(process.execPath, [runner, ...args], {
    cwd,
    stdio: "inherit",
  });

  child.on("error", (error) => {
    console.error(`[${name}] could not start:`, error.message);
  });

  child.on("exit", (code) => {
    if (code && code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });

  return child;
}

const serverProc = startService("server", serverRunner, ["config/routes/server.js"], serverDir);
let clientProc = null;
let isShuttingDown = false;

function shutdown() {
  if (isShuttingDown) return;
  isShuttingDown = true;
  serverProc.kill();
  if (clientProc) clientProc.kill();
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

serverProc.on("exit", (code) => {
  if (isShuttingDown) return;
  console.error(`[server] exited before the application was ready (code ${code ?? "unknown"})`);
  process.exitCode = code || 1;
  shutdown();
});

async function waitForBackend() {
  let hasLoggedWaiting = false;
  while (!isShuttingDown) {
    try {
      const response = await fetch(backendUrl, {
        signal: AbortSignal.timeout(1000),
      });
      if (response.ok) return;
    } catch {
      if (serverProc.exitCode !== null || serverProc.signalCode !== null) return;
    }

    if (!hasLoggedWaiting) {
      console.log(`[startup] Waiting for backend and MongoDB at ${backendUrl}...`);
      hasLoggedWaiting = true;
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}

await waitForBackend();
if (!isShuttingDown && serverProc.exitCode === null && serverProc.signalCode === null) {
  console.log("[startup] Backend is ready; starting the frontend.");
  clientProc = startService("client", clientRunner, [], clientDir);
}
