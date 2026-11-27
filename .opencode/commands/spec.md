---
description: Draft or update an implementation plan under docs/plans from a goal in docs/goals
agent: implementation-planner
---

Read the goal described in docs/goals/$1.md and draft an implementation plan for it.

Save it under docs/plans/ following the spec-format skill's naming and structure.
If a plan for this goal already exists in docs/plans/, update that file instead of
creating a new one. Reply with the file path and a one-paragraph summary.

If $1 is empty, do not guess a topic: list the goals in docs/goals/ and the specs
already in docs/plans/, and ask in your reply what should be planned next.
