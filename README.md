# ContextT — Semantic Skill Retrieval & Orchestration

I was running 543 community skills with opencode. Every session dumped all 543
descriptions into `<available_skills>` in the system prompt — **~78k tokens**
before a single word of conversation. Most were irrelevant to any given task,
but the context was consumed anyway: slower, more expensive, less room for
actual work.

ContextT fixes this. Skills live in `skill_storage/` with pre-computed
embeddings. At runtime, only the top-5 matching skills are retrieved and
installed. The rest never enter the prompt.

```
All 543 skills → 78k tokens in system prompt (old way)
Query → retrieve → install top-5 → only those loaded (ContextT)
```

## How it works

```
skill_storage/skills/<name>/SKILL.md
       ↓
embed.mjs → skills_database.json  (384-dim embeddings, one-time)
       ↓
retriever.mjs  ←  query  →  dot product →  top-5
       ↓
orchestrator.mjs  (search, install, list, remove)
       ↓
.opencode/skills/<name>/     ← only the chosen skill
```

- **retriever.mjs** — embeds your query, scores every skill by cosine similarity.
- **orchestrator.mjs** — CLI tool: `search`, `install`, `list`, `remove`.
- **embed.mjs** — pre-computes embeddings for all skills in your database.
- **skills_database.json** — the embedding index (gitignored).
- **skill_storage/** — raw SKILL.md files (gitignored).

## Setup

```bash
npm install
```

Model downloads on first run (~90 MB):

```bash
node test.mjs "security vulnerabilities"
```

## Agent setup

For your agent to use ContextT, copy the `orchestration-retriever` skill into your agent's skills directory:

```bash
cp -r orchestration-retriever /path/to/your/project/.opencode/skills/
```

This skill tells the agent to search, install, and chain skills autonomously. Without it, the agent won't know how to use ContextT.

## CLI

```bash
node orchestrator.mjs search "database schema design"
node orchestrator.mjs install "database schema design"
node orchestrator.mjs list
node orchestrator.mjs remove my-skill
```

## Adding skills

This repo does not ship with `skill_storage/` or `skills_database.json` —
you populate them with your own skills. Each skill needs a file on disk and
an entry in the database.

### 1. Create the folder and SKILL.md

```
skill_storage/
  └── skills/
      └── <name>/
          └── SKILL.md
```

```bash
mkdir -p skill_storage/skills/my-custom-skill
```

`SKILL.md` uses standard skill frontmatter:

```markdown
---
name: my-custom-skill
description: One sentence covering what it does and when to use it.
---

# My Custom Skill

Instructions, workflow, examples…
```

### 2. Add an entry to skills_database.json

The database is a JSON array. **The `path` must be `"skills/<name>"`** — this
is how `orchestrator.mjs` resolves the folder at `skill_storage/skills/<name>/`.

```json
[
  {
    "id": "my-custom-skill",
    "name": "my-custom-skill",
    "description": "One sentence covering what it does and when to use it.",
    "category": "web-development",
    "path": "skills/my-custom-skill",
    "risk": "safe"
  }
]
```

| Field   | Rule                                          |
|---------|-----------------------------------------------|
| `name`  | Matches folder name under `skill_storage/skills/` |
| `path`  | Must be `"skills/<name>"`                     |
| `id`    | Unique, usually same as `name`                |

The tool resolves the full path as `skill_storage/<path>/SKILL.md`. A wrong
path gives "Source not found" on install.

### 3. Regenerate embeddings

```bash
node embed.mjs
```

This reads every entry, generates a 384-dim vector for each (from name +
description + category + path), and writes the embeddings back.

### 4. Use it

```bash
node orchestrator.mjs search "my-custom-skill"
node orchestrator.mjs install "my-custom-skill"
```

## Removing a skill

```bash
rm -rf skill_storage/skills/old-skill
# remove entry from skills_database.json
node embed.mjs
```

## Autonomous orchestration

The `orchestration-retriever/` skill guides the agent to autonomously decompose
goals, find and install relevant skills, and chain them together. Copy it into
your agent's `.opencode/skills/` directory (see [Agent setup](#agent-setup)).
Workflow:

1. **Configure** — recursion? sub-agents?
2. **Decompose** — break goal into sub-tasks
3. **Execute** — install a skill per sub-task, follow its instructions
4. **Verify** — confirm the goal is met

Recursion auto-reaches 1 level deeper if approved at start.

## File structure

```
.
├── retriever.mjs               # Semantic search engine
├── orchestrator.mjs            # CLI
├── embed.mjs                   # Embedding generator
├── test.mjs                    # Quick test
├── package.json
├── .gitignore
├── README.md
├── AGENTS.md
├── orchestration-retriever/
│   └── SKILL.md                ← copy this into your agent's .opencode/skills/
├── skill_storage/              ← you create this
│   └── skills/
│       └── <name>/SKILL.md
└── skills_database.json        ← you create this
```

## Requirements

- Node.js 18+
- ~150 MB for the embedding model (cached after first run)

## Compatibility

ContextT works with opencode and can be used with other agents that support loading skills from `.opencode/skills/`.

## Acknowledgements

- **[Transformers.js](https://github.com/huggingface/transformers.js)** (`@xenova/transformers`)
  by Joshua Lochner / Hugging Face — runs ML models locally in Node.js.
- **[paraphrase-multilingual-MiniLM-L12-v2](https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2)**
  by sentence-transformers — the sentence embedding model (384-dim, 12 languages).
