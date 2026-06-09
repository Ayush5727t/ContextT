import { retrieve } from "./retriever.mjs";

const query = process.argv[2] || "agentic orchestration";
const skills = await retrieve(query);

console.log(`Query: "${query}"\n`);
skills.forEach((s, i) => {
  console.log(`${i + 1}. ${s.name}`);
  console.log(`   ${s.description}`);
  console.log(`   score: ${s.score.toFixed(3)}`);
  console.log();
});
