---
name: orchestration-retriever
description: Semantic skill retrieval and autonomous task orchestration. Find, install, and chain skills to complete complex goals.
license: MIT
compatibility: opencode
---

# Orchestration Retriever

## What I do

Search the skill database, install the best match, and recursively orchestrate skills to autonomously complete a user's goal. Combines retrieval and task decomposition into one workflow.

## Available Tools

```
node orchestrator.mjs search <query>     # Show top-5 matching skills
node orchestrator.mjs install <query>    # Auto-install best match
node orchestrator.mjs list               # Show installed skills
node orchestrator.mjs remove <name>      # Remove a skill
```

## Workflow 1 — Find & Install a Skill (on-demand)

Use this when you just need a specific skill for a task.

1. **Search**: `node orchestrator.mjs search "what you need"`
   Review the results (name, description, category, similarity score).

2. **Install**: `node orchestrator.mjs install "what you need"`
   The best match is copied to `.opencode/skills/<name>/`.

3. **Load**: Use the `skill` tool to inject the skill, or just proceed — it's now available to the agent on next turn.

## Workflow 2 — Autonomous Task Orchestration

Use this when the user gives a complex multi-step goal.

### Step 1: Configure
Before any work begins, ask the user:

```
Recursion: Allow sub-tasks to be decomposed into deeper sub-sub-tasks? (y/N)
Sub-agents: Use sub-agents for each sub-task? (y/N)
```

- **Recursion**: If yes, the agent automatically recurses 1 level deeper when a sub-task's skill reveals sub-steps — no further prompting. If no, flat execution.
- **Sub-agents**: If yes, delegate each sub-task to a separate agent via the `task` tool (they get fresh context with the installed skill). If no, execute everything yourself.

### Step 2: Decompose
Break the user's goal into numbered sub-tasks. List them clearly.

### Step 3: Execute loop
For each sub-task (in order):

1. **Install a skill**: `node orchestrator.mjs install "<sub-task description>"`
   Finds and installs the most relevant skill.

2. **Load and follow**: Use the `skill` tool to load the installed skill (or read it directly if the skill tool isn't available), then follow its instructions to complete the sub-task.

   - If **sub-agents** were approved: delegate to a sub-agent with the skill's instructions.
   - If not: do it yourself.

   - If **recursion** was approved and this skill's instructions reveal clear sub-steps that need their own skills: repeat from Step 3.1 for those sub-steps (1 level max). No further prompting.

### Step 4: Verify
Confirm all sub-tasks are complete and the original goal is met. Report back to the user.

## Why this works

- **One skill to rule them all** — No separate retriever skill. The orchestrator handles both finding and chaining.
- **Semantic search** — Uses 384-dim multilingual embeddings to find the right skill, not keyword matching.
- **Recursive depth control** — Asked once at the start. If approved, the agent auto-recurse 1 level when needed. No mid-task prompts.
- **Zero context bloat** — The orchestrator itself is the only permanent skill in `.opencode/skills/`. Other skills are installed temporarily as needed.
