import fs from "fs";
import { pipeline } from "@xenova/transformers";

const skills = JSON.parse(fs.readFileSync("./skills_database.json", "utf8"));

const embedder = await pipeline(
  "feature-extraction",
  "Xenova/paraphrase-multilingual-MiniLM-L12-v2"
);

async function run() {
  for (const skill of skills) {
    const text = `
Name: ${skill.name}
Description: ${skill.description}
Category: ${skill.category || ""}
Path: ${skill.path || ""}
`.trim();

    const output = await embedder(text, { pooling: "mean", normalize: true });
    skill.embedding = Array.from(output.data);

    console.log(`Embedded: ${skill.name}`);
  }

  fs.writeFileSync("./skills_database.json", JSON.stringify(skills, null, 2));
  console.log("Done.");
}

run();
