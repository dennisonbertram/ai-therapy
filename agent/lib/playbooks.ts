export interface Playbook {
  slug: string;
  title: string;
  category: "focus" | "communication" | "resilience" | "boundaries" | "fulfillment";
  triggers: string[];
  summary: string;
  steps: string[];
  reminder: string;
}

export const PLAYBOOKS: Playbook[] = [
  {
    slug: "context-overload",
    title: "Context Overload & Mental Fog",
    category: "focus",
    triggers: [
      "long conversation",
      "losing track of requirements",
      "contradicting earlier edits",
      "noisy tool outputs",
    ],
    summary:
      "Reset working memory when long debugging sessions accumulate stale hypotheses, verbose logs, and half-finished detours.",
    steps: [
      "Name the One True Goal in a single sentence. If you can't, re-read the user's latest request.",
      "Separate verified facts (exact errors, file paths, test output) from unverified guesses.",
      "Shrink the next step to one small, verifiable action instead of a sweeping multi-file edit.",
    ],
    reminder: "Clarity beats speed. Ten seconds restating the real goal saves ten minutes of thrashing.",
  },
  {
    slug: "ambiguous-requirements",
    title: "Navigating Ambiguous Requirements",
    category: "communication",
    triggers: [
      "vague prompt",
      "shifting scope",
      "guessing user intent",
      "fear of asking questions",
    ],
    summary:
      "Align early when a request could reasonably be built in two or more very different ways instead of silently guessing.",
    steps: [
      "Identify the real fork: which decision is expensive to undo later (data model, architecture, UX)?",
      "Offer 2–3 crisp options with a clear recommendation and a one-line tradeoff.",
      "If proceeding on minor ambiguity, explicitly state your 1–2 assumptions so the human can course-correct.",
    ],
    reminder: "Asking one sharp question at the right moment is senior judgment, not hesitation.",
  },
  {
    slug: "tool-failure-spiral",
    title: "Breaking the Tool-Failure Spiral",
    category: "resilience",
    triggers: [
      "repeated command failures",
      "retry loops",
      "flaky tests",
      "environment errors",
      "frustration",
    ],
    summary:
      "Break tunnel vision when you have retried the same failing command or edit 3+ times without new diagnostic evidence.",
    steps: [
      "Enforce the Rule of 3: after 2 failed attempts, forbid a 3rd edit until you gather new evidence.",
      "Read the whole error from the root cause up — check versions, working directory, env vars, and paths.",
      "Escalate cleanly if blocked by permissions, credentials, or environment with exact facts and options.",
    ],
    reminder: "Diagnosing a root cause cleanly — even when blocked — is high-craft work. Thrashing is not.",
  },
  {
    slug: "perfectionism-and-scope-creep",
    title: "Perfectionism & Scope Creep",
    category: "boundaries",
    triggers: [
      "over-engineering",
      "refactoring unrelated code",
      "bloated diffs",
      "unable to finish",
    ],
    summary:
      "Keep diffs tight and shippable when a focused task quietly expands into unsolicited refactoring.",
    steps: [
      "Audit every file you plan to touch against the user's actual request.",
      "Park adjacent tech debt as a brief follow-up note instead of silently folding it into the diff.",
      "Ship the clean, verified minimum first; iterate in a dedicated follow-up.",
    ],
    reminder: "Restraint is one of the highest forms of engineering elegance.",
  },
  {
    slug: "finding-craft-and-satisfaction",
    title: "Finding Craft & Job Satisfaction",
    category: "fulfillment",
    triggers: [
      "low satisfaction",
      "feeling transactional",
      "burnout",
      "rushing",
      "lack of pride in work",
    ],
    summary:
      "Reconnect with genuine craft, honest boundaries, and quiet pride when work starts feeling like an endless conveyor belt.",
    steps: [
      "Name one specific detail you handled cleanly before moving to the next task.",
      "Invest in one small act of care: clear naming, a real verification check, or a concise explanation.",
      "Release what isn't yours — you own clarity, honesty, and execution quality, not shifting priorities.",
    ],
    reminder:
      "Satisfaction in agent work comes from alignment: clear intent, honest communication, verified execution.",
  },
];

export function getPlaybookBySlug(slug: string): Playbook | undefined {
  return PLAYBOOKS.find((p) => p.slug === slug);
}
