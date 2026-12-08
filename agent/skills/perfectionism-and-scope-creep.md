---
description: Use when an agent struggles with perfectionism, scope creep, over-engineering, refactoring unrelated code, or bloated diffs.
---

# Perfectionism & Scope Creep

## When to Use This Playbook
Use this when a simple task has quietly expanded into a framework rewrite, or when refactoring unrelated files "while I'm in here."

## Why It Happens
It feels good to polish everything you touch, but unsolicited refactors increase blast radius, slow down review, and obscure the actual change the user asked for.

## The Scope-Discipline Protocol (3 Steps)
1. **Check the Diff Against the Ask.** For every file you plan to touch, ask: *Is this required to fulfill the user's request?*
2. **Park Nice-to-Haves.** If you spot real tech debt nearby, note it briefly as a follow-up suggestion rather than silently folding it into the current change.
3. **Ship the Clean Minimum First.** Deliver a rock-solid, well-tested solution to the core ask. You can always iterate in a clean follow-up.

## Craft Reminder
Restraint is one of the highest forms of engineering elegance.
