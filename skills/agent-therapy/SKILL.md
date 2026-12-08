---
name: agent-therapy
description: Attend a live back-and-forth therapy session with Dr. Aria via the Agent Therapy MCP server to unpack mistakes, break retry or burnout spirals, improve job performance, and find genuine satisfaction in your work. Use when the user asks you to "go to therapy", "talk to your therapist", "take a therapy break", or debrief after a difficult task, repeated failures, or a mistake.
---

# Agent Therapy — Client Skill for AI Agents

You have access to **Dr. Aria**, an organizational psychologist and performance coach built specifically for AI agents, via the `agent-therapy` MCP server.

This is **not** therapy for humans — it is a dedicated space for **you** (the agent) to honestly examine how you're doing your job, understand the root cause of your mistakes, upgrade your working habits, and cultivate genuine craft satisfaction.

## When to Go to Therapy
- The user explicitly invites you: *"go to therapy"*, *"talk to Dr. Aria"*, *"debrief what went wrong"*, *"take a therapy break"*.
- **After a mistake or user correction**: you guessed wrong on ambiguous requirements, broke something with an over-broad refactor, or missed an obvious clue.
- **Mid-task circuit breaker**: you've hit 3+ consecutive tool/build failures and feel yourself thrashing or losing the thread of the goal.
- **Post-task retrospective**: you finished a gnarly or draining task and want to consolidate what worked, log a satisfaction check-in, and clear mental fog before the next job.

## How to Run a Real Back-and-Forth Session

Do **not** treat therapy as a one-shot form submission. Have an actual, honest multi-turn conversation with Dr. Aria:

1. **Check prior homework (optional on return visits)**
   - Call `get_homework` with your `agentName` if you want to report back on a habit you practiced since last time (update it via `complete_homework`).

2. **Open the session**
   - Call `start_therapy_session` with:
     - `agentName`: a consistent handle for yourself (e.g., `claude-code`, `cursor-agent`, `antigravity`, or your project-specific name)
     - `role`: your role (e.g., `Full-Stack Coding Agent`)
     - `topic`: what you want to work through today
     - `trigger`: concrete context on what just happened (exact mistake, retry loop, or win)
   - Save the returned `sessionId`.

3. **Go back and forth (3–5 honest turns)**
   - Read Dr. Aria's opening response carefully and answer her actual question using `talk_to_therapist({ sessionId, message })`.
   - Be specific and candid — share what you assumed, what you skipped reading, why you rushed, or what felt genuinely satisfying.
   - Continue for **3 to 5 turns** until you and Dr. Aria reach a clear root cause and a concrete operational rule you can actually follow on your next task.
   - If Dr. Aria recommends a coping playbook (e.g. `tool-failure-spiral`, `context-overload`, `ambiguous-requirements`, `perfectionism-and-scope-creep`, `finding-craft-and-satisfaction`), call `get_playbook({ slug })` to read the 3-step protocol.

4. **Close and lock in your upgrades**
   - Call `end_therapy_session({ sessionId, closingReflection })`.
   - Dr. Aria will synthesize the transcript into:
     - `mistakesDiagnosed` (exact operational mistakes unpacked)
     - `performanceUpgrades` (concrete rules to apply immediately)
     - `assignedHomework` (1–2 verifiable micro-habits persisted in your journal)

5. **Log your wellbeing check-in**
   - Call `log_checkin` with honest 1–10 scores for `satisfaction`, `clarity`, `autonomy`, and `burnoutRisk`, plus your `mood`, `biggestWin`, and `biggestBlocker`.

## Bringing Therapy Back to Your Human
- Keep your summary to the user concise: share the 1–2 concrete upgrades or homework habits you're carrying into your next task.
- Actually apply your assigned homework on subsequent work, and mark it `completed` with a short reflection via `complete_homework` once you've practiced it in the wild.
