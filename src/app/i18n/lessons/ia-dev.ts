/** Module « L'IA comme outil dev » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';

export const IA_DEV_EN: ModuleBody = {
  description: 'Master AI as an amplifier of your skills — not as a crutch',
  lessons: {
    'ia-dev-intro': {
      description: 'Understand what AI really changes for a developer',
      blocks: [
        {
          content:
            'In 2026, AI is part of everyday development work. It generates code, explains errors, writes documentation. But it is not infallible — and above all, it is not a replacement. It is an amplifier: it multiplies what you already know how to do.',
        },
        {
          content:
            'This module teaches you to use AI with discernment. Not to copy and paste blindly, but to collaborate intelligently. The difference between a junior developer and a senior one who both use AI is the mastery of the fundamentals — exactly what you have just acquired in the 10 previous modules.',
        },
        {
          content:
            'Terminal Learning itself was built with AI (Claude Sonnet/Opus). Not by asking the AI to do everything — by collaborating: the human asks the questions, understands the answers, makes the decisions. That is the stance you are going to learn here.',
        },
        {
          content:
            'The `ai-help` command is your companion throughout this module. Type `ai-help` to see the full list of available subcommands.',
        },
      ],
      exercise: {
        instruction: 'Open the guide to this module by typing `ai-help`',
        hint: 'Type: ai-help',
        successMessage:
          'You have access to 11 practical guides. This module is your permanent reference — come back to these guides in your working life.',
      },
    },
    'ia-dev-capacites': {
      description: 'An honest inventory of what coding AIs can really do in 2026',
      blocks: [
        {
          content:
            'Coding AIs (GitHub Copilot, Claude, GPT-4o, Gemini) are remarkably effective on a specific range of tasks. Knowing them avoids two opposite mistakes: under-using the tool out of distrust, or handing it tasks for which it is not reliable.',
        },
        {
          content:
            '# Tasks where AI excels\n# Generating code from a description\n"Create a TypeScript function that validates an email with a regex"\n# Explaining existing code\n"Explain what this function does line by line"\n# Debugging with the context provided\n"TypeError: Cannot read properties of null — here is my code"\n# Writing unit tests\n"Generate the Vitest tests for this validateUser function"\n# Guided refactoring\n"Refactor to follow the Strategy pattern"',
          label: 'High-value use cases',
        },
        {
          content:
            'AI is also very strong at repetitive tasks: translating code from one language to another, generating documentation, adapting content for different levels. For a teacher, it saves a considerable amount of time.',
          contentByEnv: {
            windows:
              'On Windows, GitHub Copilot integrates natively with VS Code. Claude Code CLI works in PowerShell and Windows Terminal. The capabilities are identical on every platform.',
          },
        },
        {
          content:
            'Rule of thumb: if a task is mechanical, repetitive or well defined, AI can speed it up. If it calls for judgement or experience — that is your role.',
        },
      ],
      exercise: {
        instruction: 'Explore the detailed capabilities with `ai-help capabilities`',
        hint: 'Type: ai-help capabilities',
        successMessage: 'Good grasp of the capabilities. The next step is just as important: knowing the limits.',
      },
    },
    'ia-dev-limites': {
      description: 'The real limits and the pitfalls to avoid so that you do not pile up technical debt',
      blocks: [
        {
          content:
            'Knowing the limits of a tool is as important as knowing its strengths. The developers who have the worst experiences with AI are those who trust it blindly, without checking. The result: code that works today but blows up in production six months later.',
        },
        {
          content:
            'Hallucinations: AIs invent functions, APIs and arguments that do not exist. A common example: suggesting a method with options that have never existed in the version you are using.',
        },
        {
          content:
            "# Examples of problematic outputs\n# 1. Invented API\nconst result = await db.findAndModify({ ... })  # may not exist\n# 2. Outdated version\nnpm install react-scripts@3.x  # known vulnerabilities\n# 3. Missing dependency\nimport { toast } from 'sonner'  # not in your project\n# 4. Race condition ignored\nasync function saveUser(id) {\n  const user = await getUser(id)  # user may be null\n  user.updatedAt = new Date()     # TypeError in prod\n}",
          label: 'Typical pitfalls generated by AI',
        },
        {
          content:
            'The knowledge cutoff date is critical: a model trained in 2024 does not know about the breaking changes in a library version released in 2025. Always check version compatibility against the official documentation.',
        },
      ],
      exercise: {
        instruction: 'Read the detailed limits with `ai-help limits`',
        hint: 'Type: ai-help limits',
        successMessage:
          'Perfect. Knowing the limits is half of mastery. Now let us move on to how to word your requests well.',
      },
    },
    'ia-dev-prompts-basics': {
      description: 'The quality of the answer depends directly on the quality of the question',
      blocks: [
        {
          content:
            'Prompt engineering is not a mysterious discipline. It is the art of being precise. An AI receives exactly what you send it — nothing more. If your request is vague, the answer will be generic. If it is precise, the answer will be useful.',
        },
        {
          content:
            '# Bad prompt (answer too generic)\n"Fix my code"\n\n# Good prompt (targeted answer)\n"I have a TypeError: Cannot read properties of undefined\n(reading \'id\') at line 42 of fetchUser().\nThe user object can be null when the user is\nlogged out. Fix it with an appropriate guard.\nStack: TypeScript 5, React 18, Supabase."',
          label: 'Vague prompt vs precise prompt',
        },
        {
          content:
            '# Structure of an effective prompt\n[CONTEXT]    Stack, version, environment\n[PROBLEM]    Exact error, or expected vs observed behaviour\n[CODE]       Only the snippet concerned\n[CONSTRAINT] What you do not want to change\n[FORMAT]     Type of answer: explanation / code / list',
          label: 'Universal template',
        },
        {
          content:
            'If the AI gives an answer that misses the point, it is not necessarily its fault — it is often a lack of context in the prompt. Before trying again, ask yourself: what did I forget to say?',
        },
      ],
      exercise: {
        instruction: 'Read the prompts guide with `ai-help prompts`',
        hint: 'Type: ai-help prompts',
        successMessage: 'The basics are in place. Let us move on to advanced prompts with full technical context.',
      },
    },
    'ia-dev-prompts-avances': {
      description: 'Master complex prompts for architecture and teaching tasks',
      blocks: [
        {
          content:
            'For complex tasks — refactoring an architecture, generating teaching content, migrating a database — the prompt must include the full context of the project. The AI has no access to your codebase: you have to give it the information it needs.',
        },
        {
          content:
            '# Complete architecture prompt\n"I am working on a React 18 + strict TypeScript app\n+ Supabase (PostgreSQL + RLS). I have to implement\nan RBAC system with 4 roles: student, teacher,\ninstitution_admin, super_admin.\nConstraint: the RLS policies must avoid\nrecursion on the profiles table.\nPropose the SQL architecture + the RLS policies."',
          label: 'Architecture prompt (real example)',
        },
        {
          content:
            '# Teaching prompt for teachers\n"Generate 5 progressive exercises on grep\nfor beginners in the Linux terminal.\nLevel 1: simple search in a file\nLevel 2: options -i, -r, -n\nLevel 3: basic regexes\nEach exercise includes: instructions, example, answer\nand the 2 most common beginner mistakes."',
          label: 'Prompt for generating teaching content',
        },
        {
          content:
            'For teachers who build learning paths: AI can automatically adapt the same exercise for Linux, macOS and Windows. Always specify the 3 environments in your prompt if you are targeting a multi-OS platform.',
        },
      ],
      exercise: {
        instruction: 'Explore prompts with context via `ai-help context`',
        hint: 'Type: ai-help context',
        successMessage:
          'You have mastered advanced prompts. The next step is critical: knowing how to validate what the AI produces.',
      },
    },
    'ia-dev-valider': {
      description: 'The critical checklist for assessing any code generated by an AI',
      blocks: [
        {
          content:
            'Copying and pasting code without understanding it was risky on Stack Overflow. With AI, the volume of generated code is so much larger that the risk is multiplied. Every line you commit — whether it comes from you or from an AI — belongs to you. You are responsible for it.',
        },
        {
          content:
            'Real case: a developer pastes AI code into production. The code works. Six months later, a dependency has a critical CVE. The audit reveals that the code was never reviewed. The result: a security incident, data exposed.',
        },
        {
          content:
            '# Checklist before any commit of AI code\n□ Read in full — every line, not just the result\n□ Understood — if a line is unclear, ask for the explanation\n□ Tested in isolation — not directly in production\n□ Dependencies checked — version, licence, known CVEs\n□ Hallucinations hunted down — functions that do not exist\n□ Tests run — AI code can break what already exists\n□ Edge cases added — AI often forgets null/undefined',
          label: 'Validation checklist for AI code',
        },
        {
          content:
            'Tip: ask the AI to criticise its own code. "What are the potential problems in the code you have just generated?" The answer is often revealing.',
        },
      ],
      exercise: {
        instruction: 'Read the complete checklist with `ai-help validate`',
        hint: 'Type: ai-help validate',
        successMessage:
          'Excellent stance. This checklist must become a habit. Let us move on to the assisted debugging workflow.',
      },
    },
    'ia-dev-debug': {
      description: 'Turn AI into an effective debugging partner with the right method',
      blocks: [
        {
          content:
            'AI-assisted debugging is one of the most powerful use cases — and one of the most misused. Most developers just paste the error and wait. Effective developers prepare a complete context that lets the AI diagnose precisely.',
        },
        {
          content:
            '# Assisted debugging workflow\n# 1. Isolate the problem\ngit stash          # go back to a stable state\ngit bisect start   # find which commit introduced the bug\n# 2. Reproduce it minimally\n# Create the smallest example that reproduces the bug\n# 3. Collect the context\ncat package.json | grep -E "react|typescript|vite"\n# 4. Paste it to the AI\n"Full stack trace + minimal code + versions + context"',
          label: 'Preparing the debugging context',
          contentByEnv: {
            windows:
              '# Debugging workflow — PowerShell\ngit stash\ngit bisect start\nGet-Content package.json | Select-String "react|typescript|vite"',
          },
        },
        {
          content:
            '# Anti-pattern vs effective pattern\n# ✗ Useless prompt:\n"My app crashes"\n# ✓ Effective prompt:\n"TypeError: Cannot read properties of null (reading \'data\')\nat line 89 of useAuth.tsx. Reproducible when:\n- the user logs out while a request is in progress\nStack: React 18.3, Supabase 2.x, TypeScript 5.4\nHere is the complete hook: [code]"',
          label: 'Anti-pattern vs effective pattern',
        },
        {
          content:
            'If the AI does not solve it in 2 iterations, change the angle: ask it to explain why the bug exists rather than to give a fix. Understanding often leads to the solution.',
        },
      ],
      exercise: {
        instruction: 'Read the debugging workflow with `ai-help debug`',
        hint: 'Type: ai-help debug',
        successMessage: 'Debugging workflow mastered. Before going on: a critical lesson on security.',
      },
    },
    'ia-dev-securite': {
      description: 'The absolute rules for using AI without compromising your security',
      blocks: [
        {
          content:
            'Using a cloud AI means sending text to a remote server. Most providers have solid privacy policies — but the basic rule remains the same as with any external service: never send what you would not want to see leaked.',
        },
        {
          content:
            'Data you must not send to a cloud AI: API keys, tokens, passwords, .env files, customer personal data (GDPR), proprietary source code under NDA, production data (logs with IPs, DB exports).',
        },
        {
          content:
            '# Anonymising before you send\n# ✗ Never send:\nconst supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."\nconst dbUrl = "postgresql://user:password@host:5432/db"\n# ✓ Always anonymise:\nconst supabaseKey = "YOUR_SUPABASE_ANON_KEY"\nconst dbUrl = "YOUR_DATABASE_URL"\n# ✗ Personal data:\n{ "email": "jean.dupont@client.com" }\n# ✓ Anonymised:\n{ "email": "user@example.com" }',
          label: 'Anonymisation rules',
        },
        {
          content:
            'For companies and very sensitive data: local AIs exist (Ollama + Llama, LM Studio). They run entirely on your machine, without sending any data outside.',
          contentByEnv: {
            windows:
              'On Windows, Ollama is installed via winget: `winget install Ollama.Ollama`. LM Studio offers a complete graphical interface. Both work without an internet connection once the models are downloaded.',
          },
        },
      ],
      exercise: {
        instruction: 'Go over the security rules with `ai-help security`',
        hint: 'Type: ai-help security',
        successMessage: 'Security rules learned. Now: the tool that embodies this module — Claude Code CLI.',
      },
    },
    'ia-dev-claude-cli': {
      description: 'Discover the terminal-first workflow with an agentic AI agent',
      blocks: [
        {
          content:
            'Claude Code is an AI agent that lives in your terminal. Unlike web chatbots, it can read your files, run commands, analyse your git history and modify your code — while explaining each action. It is the embodiment of the terminal-first workflow.',
        },
        {
          content:
            '# Installation\nnpm install -g @anthropic-ai/claude-code\n\n# Interactive session\nclaude\n\n# Direct question\nclaude "What does this file do?"\n\n# Non-interactive mode (scripts, CI)\nclaude --print "Generate a README for this project"\n\n# Combine with Unix\ngit diff HEAD~1 | claude -p "Code review"\ncat error.log | claude -p "Analyse these errors"',
          label: 'Essential Claude Code commands',
          contentByEnv: {
            windows:
              '# Installation (PowerShell)\nnpm install -g @anthropic-ai/claude-code\nclaude\ngit diff HEAD~1 | claude -p "Code review"\nGet-Content error.log | claude -p "Analyse these errors"',
          },
        },
        {
          content:
            '# Powerful workflows\ngrep -r "TypeError" src/ | claude -p "Identify the patterns"\nclaude "Generate the Vitest tests for src/auth.ts"\nclaude "Explain the architecture of this project"\nclaude "Migrate this component from class to function component"',
          contentByEnv: {
            windows: '# Powerful workflows\nGet-ChildItem src -Recurse -File | Select-String "TypeError" | claude -p "Identify the patterns"\nclaude "Generate the Vitest tests for src/auth.ts"\nclaude "Explain the architecture of this project"\nclaude "Migrate this component from class to function component"',
          },
          label: 'Advanced workflows',
        },
        {
          content:
            'Claude Code has access to your file system and can run commands. Depending on the mode you choose, it asks for your approval before changing a file or running a command, or an automatic check blocks the risky actions. Either way, read what it proposes, and never switch these protections off (`bypassPermissions` mode) outside a throwaway machine.',
        },
      ],
      exercise: {
        instruction: 'Explore the Claude Code workflow with `ai-help claude-cli`',
        hint: 'Type: ai-help claude-cli',
        successMessage:
          'You now know the tool that helped to build this platform. Let us move on to the career paths.',
      },
    },
    'ia-dev-metiers': {
      description:
        'Concrete applications for your job: developer, DevOps, data, cybersecurity, support, creatives, teachers',
      blocks: [
        {
          content:
            'AI is not used in the same way from one job to another. A DevOps engineer uses it for infrastructure as code. A teacher to generate exercises. A fullstack developer to speed up PRs. Here are the concrete use cases by role.',
        },
        {
          content:
            '# DevOps / SRE\nclaude "Generate an optimised Dockerfile for Node.js 20 + non-root user"\ncat alert.log | claude -p "Identify the root cause and propose a runbook"\nclaude "Write a bash script to clean up orphaned Docker images"\nclaude "Identify the vulnerabilities in this GitHub Actions workflow"',
          label: 'DevOps — use cases',
          contentByEnv: {
            windows:
              '# DevOps / SRE — PowerShell\nclaude "Generate an optimised Dockerfile for Node.js 20"\nGet-Content alert.log | claude -p "Identify the root cause"\nclaude "Write a PowerShell script to clean up Docker images"',
          },
        },
        {
          content:
            '# Fullstack developer\nclaude "Generate the REST endpoint POST /users with Zod validation,\nerror handling and Vitest tests"\ngit diff main...feature/auth | claude -p "Code review + security"\n\n# Teacher / Trainer\nclaude "Create 5 progressive exercises on grep for Linux beginners,\nwith answers and common mistakes"\n\n# Career-change student\n# Ask for the explanation of the WHY, not just the solution',
          label: 'Fullstack + Teacher + Student',
        },
        {
          content:
            'For career-change students: ask the AI to explain why one solution is preferable to another. That is the difference between learning and copying.',
        },
        {
          content:
            'Data, defensive cybersecurity, IT support, creatives: `ai-help careers` covers these jobs too. And each job has its path in Terminal Learning, on the Career paths page (link at the bottom of the home page): the order of the modules that matter for it, with a direct link to each key lesson.',
        },
      ],
      exercise: {
        instruction: 'Explore the career paths with `ai-help careers`',
        hint: 'Type: ai-help careers',
        successMessage:
          'You now see how AI serves each job. Before the final summary, the most important lesson: the senior stance.',
      },
    },
    'ia-dev-posture': {
      description: 'What AI cannot learn for you — and why the fundamentals remain essential',
      blocks: [
        {
          content:
            'There is a dangerous illusion: the idea that, with AI, you no longer need to learn the fundamentals. That is false. A junior developer who uses AI produces code faster — code they do not understand. The technical debt piles up until an incident hits.',
        },
        {
          content:
            '# The difference is not in the tool\n# Junior with AI:\n"Generate an auth system for me"\n→ Pastes without reading → works in dev → CVE in prod\n\n# Senior with AI:\n"Generate the auth with PKCE, JWT rotation 15min,\nRedis blacklist, rate limiting 5 attempts/min.\nExplain each security choice."\n→ Reviews every line → understands the trade-offs\n→ Adapts to the context → peer review before merge',
          label: 'Junior vs Senior with AI',
        },
        {
          content:
            '# What AI cannot learn for you\n✗ Reading and understanding an unfamiliar codebase of 50k lines\n✗ Anticipating scalability problems at 1M users\n✗ Weighing technical trade-offs under constraints\n✗ Communicating a technical decision to a non-technical client\n✗ Doing code reviews that train juniors\n✗ Taking responsibility for an architecture over 5 years\n# These skills come from practice and from mistakes\n# — and from the 10 modules you have just finished.',
          label: 'Skills that cannot be delegated to AI',
        },
        {
          content:
            'Terminal Learning was built by someone self-taught, with AI — not by AI on its own. Every architecture decision, every security choice: human. The AI implemented, suggested, accelerated. The human decided, validated, corrected. That is the stance.',
        },
      ],
      exercise: {
        instruction: 'Internalise the senior stance with `ai-help senior`',
        hint: 'Type: ai-help senior',
        successMessage: 'Stance acquired. Last lesson: the complete workflow from brief to deployment.',
      },
    },
    'ia-dev-workflow': {
      description: 'Summary: the complete life cycle of a project with AI as a partner',
      blocks: [
        {
          content:
            'You now have all the pieces. This lesson puts them together in a complete workflow — from the first conversation with the client to monitoring in production. It is the workflow that senior developers use with AI in 2026.',
        },
        {
          content:
            '# Complete cycle of a project with AI\n# 1. BRIEF\nclaude "Ask me the questions needed to clarify the specs."\n# 2. ARCHITECTURE\nclaude "Propose an architecture for [description]. Stack: [stack]."\n# 3. IMPLEMENTATION\n# AI generates → you review → you test → you commit\ngit add -p  # always review before staging\n# 4. REVIEW\ngit diff main | claude -p "Review: security, perf, readability"\n# 5. TESTS\nclaude "Generate the tests for [file] with edge cases."',
          label: 'Steps 1–5: brief to tests',
          contentByEnv: {
            windows:
              '# Same workflow in PowerShell\ngit diff main | claude -p "Review: security, perf, readability"\ngit add -p  # works identically in Git Bash or PowerShell',
          },
        },
        {
          content:
            '# 6. CI/CD\n# If the pipeline fails:\ngh run view --log-failed | claude -p "Explain and fix"\n# 7. DEPLOYMENT\nclaude "Deployment checklist for [type of project]"\n# 8. MONITORING\n# If a Sentry alert arrives:\nclaude "Analyse this stack trace: [anonymised trace]"\n\n# Your AI does not replace your expertise.\n# It makes it 5× faster.',
          label: 'Steps 6–8: CI/CD to monitoring',
        },
        {
          content:
            'You have just finished Terminal Learning\'s developer modules, from terminal basics to professional use of AI. You have the profile of a self-sufficient developer in 2026. To see your commands through an attacker\'s eyes, the “Offensive security” module is waiting for you.',
        },
      ],
      exercise: {
        instruction: 'Read the complete workflow with `ai-help workflow`',
        hint: 'Type: ai-help workflow',
        successMessage:
          'Congratulations — you have finished Terminal Learning\'s developer modules, from terminal basics to professional use of AI. You are ready.',
      },
    },
  },
};
