import fs from "fs";
import path from "path";
import readline from "readline";
import { retrieve } from "./retriever.mjs";

const SKILLS_DIR = "skill_storage";
const INSTALL_DIR = ".opencode/skills";

const [cmd, ...args] = process.argv.slice(2);

function ask(query) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => rl.question(query, a => { rl.close(); resolve(a.trim().toLowerCase()); }));
}

async function main() {
  switch (cmd) {
    case "search":
      await cmdSearch(args.join(" "));
      break;
    case "install":
      await cmdInstall(args.join(" "));
      break;
    case "list":
      cmdList();
      break;
    case "remove":
      await cmdRemove(args[0]);
      break;
    default:
      console.log(`
Usage:
  node orchestrator.mjs search <query>     Show top-5 matching skills
  node orchestrator.mjs install <query>    Install the best matching skill
  node orchestrator.mjs list               Show installed skills
  node orchestrator.mjs remove <name>      Remove an installed skill
`);
  }
}

async function cmdSearch(query) {
  if (!query) { console.log("Provide a search query"); return; }
  const skills = await retrieve(query);
  console.log("\nTop matching skills:\n");
  skills.forEach((s, i) => {
    console.log(`${i + 1}. ${s.name}`);
    console.log(`   Description: ${s.description}`);
    console.log(`   Category: ${s.category || "uncategorized"}`);
    console.log(`   Score: ${s.score.toFixed(3)}`);
    console.log();
  });
}

async function cmdInstall(query) {
  if (!query) { console.log("Provide a query to find a skill"); return; }
  const skills = await retrieve(query);
  if (skills.length === 0) { console.log("No matching skills found"); return; }

  const best = skills[0];
  const srcDir = path.join(SKILLS_DIR, best.path);
  const destDir = path.join(INSTALL_DIR, best.name);

  if (!fs.existsSync(srcDir)) {
    console.log(`Source not found: ${srcDir}`);
    return;
  }

  if (fs.existsSync(destDir)) {
    const ans = await ask(`Skill "${best.name}" is already installed. Replace it? (y/N) `);
    if (ans !== "y" && ans !== "yes") {
      console.log("Skipped.");
      return;
    }
    fs.rmSync(destDir, { recursive: true });
  }

  fs.cpSync(srcDir, destDir, { recursive: true });

  console.log(`\nInstalled: ${best.name}`);
  console.log(`  Description: ${best.description}`);
  console.log(`  Score: ${best.score.toFixed(3)}`);
  console.log(`  Location: ${destDir}/`);
  console.log(`\nLoad with the skill tool or reopen the session.`);
}

function cmdList() {
  if (!fs.existsSync(INSTALL_DIR)) {
    console.log("No skills installed.");
    return;
  }
  const entries = fs.readdirSync(INSTALL_DIR, { withFileTypes: true })
    .filter(e => e.isDirectory())
    .map(e => e.name);

  if (entries.length === 0) {
    console.log("No skills installed.");
    return;
  }

  console.log("\nInstalled skills:\n");
  entries.forEach(name => {
    const skillPath = path.join(INSTALL_DIR, name, "SKILL.md");
    let desc = "";
    if (fs.existsSync(skillPath)) {
      const content = fs.readFileSync(skillPath, "utf-8");
      const match = content.match(/description:\s*(.+)/);
      if (match) desc = match[1];
    }
    console.log(`  ${name}`);
    if (desc) console.log(`    ${desc}`);
  });
  console.log();
}

async function cmdRemove(name) {
  if (!name) { console.log("Specify a skill name to remove"); return; }
  const destDir = path.join(INSTALL_DIR, name);
  if (!fs.existsSync(destDir)) {
    console.log(`Not installed: ${name}`);
    return;
  }
  const ans = await ask(`Remove skill "${name}"? (y/N) `);
  if (ans !== "y" && ans !== "yes") {
    console.log("Skipped.");
    return;
  }
  fs.rmSync(destDir, { recursive: true });
  console.log(`Removed: ${name}`);
}

await main();
