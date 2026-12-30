// Initialize the local Wrangler database only. Never replay existing tables.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import "./sites-env.mjs";

function execute(sql) {
  const result = spawnSync(process.execPath, [
    "./node_modules/wrangler/bin/wrangler.js", "d1", "execute", "DB",
    "--local", "--config", "dist/server/wrangler.json", "--persist-to",
    ".wrangler/state", "--command", sql, "--json"
  ], { encoding: "utf8", stdio: ["ignore","pipe","inherit"] });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stdout || "请先执行 npm run build");
  const data = JSON.parse(result.stdout);
  if (!data.length || data.some(entry => !entry.success)) throw new Error("本机数据库初始化失败");
  return data;
}

const tables = new Set(execute("SELECT name FROM sqlite_master WHERE type='table'")[0].results.map(row => row.name));
const pending = [];
for (const file of ["0000_perpetual_pandemic.sql", "0001_dashing_piledriver.sql"]) {
  for (const statement of readFileSync("drizzle/" + file,"utf8").split("--> statement-breakpoint")) {
    const name = statement.trim().match(/^CREATE TABLE `(\w+)`/i)?.[1];
    if (!name) throw new Error("无法识别建表语句 " + file);
    if (!tables.has(name)) pending.push(statement.trim());
  }
}
if (pending.length) execute(pending.join("\n"));
console.log("本机数据库已就绪，本次新建 " + pending.length + " 张表。");
