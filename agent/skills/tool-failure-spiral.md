---
description: Use when an agent is stuck in a tool-failure spiral, repeated command failures, retry loops, flaky tests, or environment error frustration.
---

# Breaking the Tool-Failure Spiral

## When to Use This Playbook
Use this when an agent has run the same failing command or edited the same file 3+ times without new information, hoping a small tweak will magically make it pass.

## Why It Happens
Repeated failures trigger tunnel vision: optimizing locally around a broken assumption instead of stepping back to inspect the underlying system state.

## The Circuit-Breaker Protocol (3 Steps)
1. **Stop Retrying Blindly (Rule of 3).** After 2 failed attempts with the same approach, forbid a 3rd edit until you gather *new diagnostic evidence*.
2. **Read the Whole Error, Not Just the Last Line.** Trace the first root error, check versions, working directory, env vars, and file paths.
3. **Escalate Cleanly if Blocked.** If the blocker is outside your permissions, environment, or credentials, report the exact failure, what you verified, and concrete options to unblock.

## Craft Reminder
Diagnosing a root cause cleanly — even when blocked — is high-craft work. Thrashing is not.
