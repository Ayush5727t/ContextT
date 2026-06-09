import fs from "fs";
import { pipeline } from "@xenova/transformers";

// load skills (with embeddings already stored)
const skills = JSON.parse(fs.readFileSync("./skills_database.json"));

const embedder = await pipeline(
  "feature-extraction",
  "Xenova/paraphrase-multilingual-MiniLM-L12-v2"
);



function dotProduct(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    sum += a[i] * b[i];
  }
  return sum;
}

export async function retrieve(query) {
  const output = await embedder(query, { pooling: "mean", normalize: true });
  const queryEmbedding = Array.from(output.data);

  const scored = skills.map(skill => ({
    ...skill,
    score: dotProduct(queryEmbedding, skill.embedding)
  }));

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 5); // top-k
}
