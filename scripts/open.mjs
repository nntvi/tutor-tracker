#!/usr/bin/env node
// Mở Sổ gia sư: kiểm tra Node; nếu app của chính thư mục này với cùng DB đã chạy thì chỉ
// mở trình duyệt (không cài/build lại); nếu chưa thì tự cài thư viện (lần đầu, cần mạng),
// tự build khi mã thay đổi, chạy server CHỈ trên 127.0.0.1 rồi mở trình duyệt khi sẵn sàng.
// TUTOR_TRACKER_NO_BROWSER=1: không mở trình duyệt. PORT: cổng bắt đầu dò (mặc định 3000).
// Dùng chung cho `npm run open` và tệp "Open Tutor Tracker.command".
// Đóng app: Ctrl+C hoặc đóng cửa sổ Terminal.

import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."));
const HOST = "127.0.0.1";
const PORT_SCAN = 20;
const DEPS_MARK = path.join(ROOT, "node_modules", ".tutor-tracker-deps");
const BUILD_MARK = path.join(ROOT, ".next", "tutor-tracker-build");

function say(msg) {
  console.log(`[Sổ gia sư] ${msg}`);
}
function fail(msg) {
  console.error(`\n[Sổ gia sư] LỖI: ${msg}\n`);
  process.exit(1);
}

// Cổng đầu tiên: PORT nếu có (phải là số nguyên hợp lệ), mặc định 3000.
const rawPort = process.env.PORT?.trim();
let FIRST_PORT = 3000;
if (rawPort) {
  const n = Number(rawPort);
  if (!/^\d+$/.test(rawPort) || !Number.isSafeInteger(n) || n < 1 || n > 65535) {
    fail(`PORT="${rawPort}" không hợp lệ (cần số nguyên từ 1 đến 65535).`);
  }
  FIRST_PORT = n;
}
const LAST_PORT = Math.min(FIRST_PORT + PORT_SCAN - 1, 65535);

const noBrowser = process.env.TUTOR_TRACKER_NO_BROWSER === "1";

// Đường dẫn DB: PHẢI khớp getDbPath() trong lib/server/db.ts. Ghi đè tương đối được giải
// theo thư mục hiện tại rồi truyền dạng tuyệt đối cho server (server chạy với cwd = ROOT).
function dbPath() {
  const override = process.env.TUTOR_TRACKER_DB_PATH?.trim();
  if (override) return path.resolve(override);
  const home = os.homedir();
  let base;
  if (process.platform === "darwin") base = path.join(home, "Library", "Application Support");
  else if (process.platform === "win32") base = process.env.APPDATA || path.join(home, "AppData", "Roaming");
  else base = process.env.XDG_DATA_HOME || path.join(home, ".local", "share");
  return path.join(base, "tutor-tracker", "tutor-tracker.db");
}
const DB_PATH = dbPath();

// ID gọn của (checkout, DB). PHẢI khớp instanceId() trong app/api/health/route.ts.
const INSTANCE = createHash("sha256")
  .update(`tutor-tracker\0${ROOT}\0${DB_PATH}`, "utf8")
  .digest("hex")
  .slice(0, 16);

/**
 * "same"   = Sổ gia sư cùng checkout + cùng DB;
 * "other"  = Sổ gia sư từ checkout/DB khác;
 * "legacy" = Sổ gia sư bản cũ, không cho biết ID;
 * "none"   = không phải Sổ gia sư / không phản hồi.
 */
async function probe(port) {
  try {
    const res = await fetch(`http://${HOST}:${port}/api/health`, { signal: AbortSignal.timeout(1500) });
    const data = await res.json();
    if (data?.app !== "tutor-tracker") return "none";
    if (typeof data.instance !== "string") return "legacy";
    return data.instance === INSTANCE ? "same" : "other";
  } catch {
    return "none";
  }
}
function isFree(port) {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.once("error", () => resolve(false));
    srv.listen(port, HOST, () => srv.close(() => resolve(true)));
  });
}
/** Mở trình duyệt (trừ khi TUTOR_TRACKER_NO_BROWSER=1). Lỗi spawn (ví dụ thiếu xdg-open)
 *  đến qua sự kiện "error" chứ không ném ra, nên phải lắng nghe để không làm sập script. */
function openBrowser(url) {
  if (noBrowser) return Promise.resolve();
  const [cmd, args] =
    process.platform === "darwin"
      ? ["open", [url]]
      : process.platform === "win32"
        ? ["cmd", ["/c", "start", "", url]]
        : ["xdg-open", [url]];
  return new Promise((resolve) => {
    const warn = () => {
      say(`Không mở được trình duyệt tự động; hãy tự mở ${url}`);
      resolve();
    };
    let child;
    try {
      child = spawn(cmd, args, { stdio: "ignore", detached: true });
    } catch {
      warn();
      return;
    }
    child.once("error", warn);
    child.once("spawn", () => {
      child.unref();
      resolve();
    });
  });
}

// 1. Node 22.13+ (node:sqlite không cần cờ thử nghiệm).
const [maj, min] = process.versions.node.split(".").map(Number);
if (maj < 22 || (maj === 22 && min < 13)) {
  fail(
    `Cần Node.js 22.13 trở lên, máy đang có ${process.versions.node}.\n` +
      "Tải bản LTS tại https://nodejs.org rồi mở lại.",
  );
}

const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";
function run(args, label) {
  say(label);
  const r = spawnSync(npmCmd, args, {
    cwd: ROOT,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (r.status !== 0) return false;
  return true;
}

function hashFiles(files) {
  const h = createHash("sha256");
  for (const f of files) {
    h.update(path.relative(ROOT, f));
    h.update("\0");
    h.update(readFileSync(f));
    h.update("\0");
  }
  return h.digest("hex");
}

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir).sort()) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const readMark = (f) => (existsSync(f) ? readFileSync(f, "utf8").trim() : "");

// 2. TRƯỚC khi cài/build: nếu Sổ gia sư của chính checkout này với cùng DB đã chạy thì chỉ
// mở trình duyệt, không đụng node_modules/.next mà server đó đang dùng. Quét hết dải cổng
// vì server đang chạy có thể nằm sau một cổng đang trống.
let port = null;
for (let p = FIRST_PORT; p <= LAST_PORT; p++) {
  if (await isFree(p)) {
    port ??= p;
    continue;
  }
  const kind = await probe(p);
  if (kind === "same") {
    const url = `http://${HOST}:${p}`;
    say(`Ứng dụng đã chạy sẵn tại ${url}${noBrowser ? "." : " — mở trình duyệt."}`);
    await openBrowser(url);
    process.exit(0);
  }
  if (kind === "legacy") {
    fail(
      `Một bản Sổ gia sư cũ đang chạy tại http://${HOST}:${p} (không xác định được thư mục/DB).\n` +
        "Hãy đóng cửa sổ Terminal của bản đó rồi mở lại.",
    );
  }
  // "other" (checkout/DB khác) hoặc chương trình khác: bỏ qua cổng này.
}
if (port === null) fail(`Không tìm được cổng trống từ ${FIRST_PORT} đến ${LAST_PORT}.`);

// 3. Thư viện: cài khi chưa có hoặc package-lock.json đổi (cần mạng).
const lockFile = path.join(ROOT, "package-lock.json");
const depsHash = hashFiles([lockFile]);
const hasNext = existsSync(path.join(ROOT, "node_modules", "next", "package.json"));
const depsMark = readMark(DEPS_MARK);
if (!hasNext || (depsMark && depsMark !== depsHash)) {
  if (!run(["ci", "--no-audit", "--no-fund"], "Đang cài thư viện (lần đầu, cần mạng, vài phút)…")) {
    fail("Cài thư viện thất bại. Kiểm tra kết nối mạng rồi mở lại.");
  }
}
writeFileSync(DEPS_MARK, depsHash + "\n");

// 4. Build: khi chưa có bản build hoặc mã nguồn/cấu hình đổi (ví dụ sau git pull).
const sourceFiles = [
  ...["app", "components", "lib", "public"].flatMap((d) => walk(path.join(ROOT, d))),
  ...[
    "package.json",
    "package-lock.json",
    "next.config.ts",
    "tsconfig.json",
    "postcss.config.mjs",
    "components.json",
  ]
    .map((f) => path.join(ROOT, f))
    .filter(existsSync),
];
const buildHash = hashFiles(sourceFiles);
const built = existsSync(path.join(ROOT, ".next", "BUILD_ID")) && readMark(BUILD_MARK) === buildHash;
if (!built) {
  if (!run(["run", "build"], "Đang chuẩn bị ứng dụng (build)…")) {
    fail("Build thất bại. Xem thông báo phía trên.");
  }
  writeFileSync(BUILD_MARK, buildHash + "\n");
}

// 5. Cài/build có thể mất vài phút: nếu cổng đã chọn bị chiếm trong lúc đó thì chọn lại.
if (!(await isFree(port))) {
  port = null;
  for (let p = FIRST_PORT; p <= LAST_PORT && port === null; p++) {
    if (await isFree(p)) port = p;
  }
  if (port === null) fail(`Không tìm được cổng trống từ ${FIRST_PORT} đến ${LAST_PORT}.`);
}

// 6. Chạy server chỉ trên loopback, với đường dẫn DB tuyệt đối đã tính ở trên.
const url = `http://${HOST}:${port}`;
const nextBin = path.join(ROOT, "node_modules", "next", "dist", "bin", "next");
const server = spawn(process.execPath, [nextBin, "start", "-H", HOST, "-p", String(port)], {
  cwd: ROOT,
  stdio: ["ignore", "inherit", "inherit"],
  env: { ...process.env, NODE_ENV: "production", TUTOR_TRACKER_DB_PATH: DB_PATH },
});

let stopping = false;
function stop(signal) {
  if (stopping) return;
  stopping = true;
  say("Đang đóng ứng dụng…");
  server.kill(signal === "SIGHUP" ? "SIGTERM" : signal);
}
for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(sig, () => stop(sig));
server.on("exit", (code, signal) => {
  // Ctrl+C gửi tín hiệu cho cả server lẫn script; server có thể thoát trước khi
  // script kịp xử lý tín hiệu, nên thoát bằng tín hiệu hoặc mã 0 đều coi là đóng bình thường.
  if (!stopping && !signal && code !== 0) fail(`Server dừng bất ngờ (mã ${code}).`);
  say("Đã đóng. Mở lại bằng cách nhấp đúp tệp .command hoặc chạy npm run open.");
  process.exit(0);
});

// 7. Đợi đúng server này (cùng checkout + DB) sẵn sàng rồi mở trình duyệt.
const deadline = Date.now() + 60_000;
let ready = false;
while (!stopping) {
  if ((await probe(port)) === "same") {
    ready = true;
    break;
  }
  if (Date.now() > deadline) {
    say(`Server khởi động chậm; hãy tự mở ${url}`);
    break;
  }
  await new Promise((r) => setTimeout(r, 300));
}
if (ready && !stopping) {
  say(`Đang chạy tại ${url}`);
  await openBrowser(url);
  say("Giữ cửa sổ này mở khi dùng app. Đóng app: nhấn Ctrl+C hoặc đóng cửa sổ.");
}
