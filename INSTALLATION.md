# Installation

## Prerequisites

- Node.js 18+
- npm

## Setup

```bash
npm install
```

The embedding model (~90 MB) auto-downloads on first run to `~/.cache/xenova/`:

```bash
node test.mjs "security vulnerabilities"
```

## Creating skills

This repo does not ship with skills — you populate them.

### 1. Create skill files

```
skill_storage/skills/<name>/SKILL.md
```

```bash
mkdir -p skill_storage/skills/my-skill
```

`SKILL.md` format:

```markdown
---
name: my-skill
description: What it does and when to use it.
---

Instructions, workflow, examples…
```

### 2. Create the database

`skills_database.json` is a JSON array. The `path` field **must** be `"skills/<name>"`:

```json
[
  {
    "id": "my-skill",
    "name": "my-skill",
    "description": "What it does and when to use it.",
    "category": "web-development",
    "path": "skills/my-skill",
    "risk": "safe"
  }
]
```

### 3. Generate embeddings

```bash
node embed.mjs
```

This reads every entry, generates 384-dim vectors from `name + description + category + path`, and writes them back.

### 4. Verify

```bash
node test.mjs "my-skill"
node orchestrator.mjs search "my-skill"
```
