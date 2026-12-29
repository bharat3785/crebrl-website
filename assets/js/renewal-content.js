/* Contract renewal assessment 2027-v10: approved questions, result copy and scoring rules.
   Changing a question or a rule means a new assessment version here, on the page and in renewal-backend/worker/wrangler.jsonc. */
(function (root) {
const AREAS = [
  ['Renewal Decisions', 'If you were buying today, what would still earn a place in the budget?'],
  ['Commercial Value', 'Compare what you bought with what you used. Then check what another year would cost.'],
  ['Terms and Risk', 'Your business has changed since signing. Have the terms kept up?'],
  ['Ownership and Accountability', 'The reminder lands. Who acts, who covers for them and who checks the next invoice?']
];
/* question, scored evidence statement, recommended action */
const Q = [
  ['Would you sign this contract again today?', 'The people who use this agreement have written down why we should renew, change or exit.', 'Ask the team what it would buy today and write down what has changed.'],
  ['Does the effort you spend on each renewal match what is at stake?', 'We group renewals by value, risk and difficulty of exit, with a review plan for each group.', 'Rank the next five renewals by cost, risk and ease of switching.'],
  ['Are you renewing one at a time what should be decided together?', 'We review overlapping agreements together across suppliers and business units.', 'Compare two teams’ purchases of the same service before the next renewal.'],
  ['What did you use and receive, against what you paid for?', 'We can compare what we paid for with what we used and received.', 'Compare the latest invoice with usage and service records. Flag any unclaimed credits.'],
  ['Do you know what happens to the price if you do nothing?', 'We have calculated what the next term will cost if we change nothing.', 'Calculate the next invoice after all automatic changes. Compare it with today’s bill.'],
  ['Do you have a real alternative, and do you know what leaving costs?', 'We have tested an alternative and calculated the full cost of switching.', 'Price one realistic alternative, including the cost of running both services during the switch.'],
  ['Are the terms right for the next term, not the last one?', 'We have agreed with Legal which terms need to change before renewal.', 'Ask Legal which terms it would change if you signed today.'],
  ['Do the renewal mechanics work for you or against you?', 'We have checked how the contract renews and confirmed that the terms still suit us.', 'Read the applicable clause. Record how, when and to whom notice must be delivered.'],
  ['Is the counterparty still the company you signed with?', 'We have reviewed changes in the other party and how much we now depend on them.', 'Check what has changed since signing and identify what would happen if service stopped.'],
  ['Does your timeline start early enough to keep every option open?', 'Our review starts early enough for the slowest realistic option.', 'Verify the notice deadline and work backward to set a review date that keeps a switch possible.'],
  ['Does one person own the decision, and does the other side hear one position?', 'We have a named decision owner, a backup and one agreed position across teams.', 'Name an owner and backup. Agree who will communicate the decision.'],
  ['Do you measure your renewals and carry the lessons forward?', 'We record the decision, check the outcome against what we agreed and use the findings next time.', 'Compare the first new invoice with the agreed terms and save the result for the next review.']
];
const BANDS = {
  Reactive: ['Every great renewal process starts somewhere.', 'Help Me Get Started →'],
  Managed: ['You’re in control. Mostly.', 'Let’s Fix the “Mostly” →'],
  Strategic: ['Your contracts have answers. Your team knows where to find them.', 'Find My Blind Spots →']
};
/* first paragraph, second paragraph, next-step intro, line under the button */
const COPY = {
  zero: ['A zero doesn’t mean nothing is working. It may simply mean the evidence is scattered across inboxes, spreadsheets and people’s memories.', 'You’ve already taken the first step by identifying what needs attention.', 'Start small. Focus on your next renewal and build from there.', 'Bring one upcoming renewal. We’ll help you figure out what to check, who should own it and where to begin.'],
  Reactive: ['Somewhere between handovers, spreadsheets and a heroic number of emails, your calendar may have taken charge of renewals.', 'The good news? You don’t need to fix everything today. One upcoming contract, one clear deadline and one accountable owner are enough to get started.', 'Small changes can make a big difference. Here’s where your team can start building a more reliable renewal process.', 'Bring one upcoming renewal. We’ll help you figure out what to check, who should own it and where to begin.'],
  Managed: ['Your team has the fundamentals covered. But an expiring discount, an unused license or a missed amendment could still change the economics of your next renewal.', 'That’s where the “mostly” gets expensive.', 'Your answers highlight where a little more attention could make your next renewal a better deal.', 'Let’s take a closer look at the gaps between what your contracts promise and what your business actually receives.'],
  Strategic: ['You’ve built a renewal process grounded in evidence and accountability.', 'But here’s an interesting question. If you asked your AI assistant about an upcoming renewal, would its answers match yours?', 'Put your contract data to the test. See where human judgment and AI agree, and where they need a closer look.', 'A fresh pair of eyes can uncover opportunities that even an experienced team might overlook.'],
  perfect: ['Twelve out of twelve. Your calendar can officially return to scheduling meetings.', 'Your team has every assessment item covered. Now let’s see how well the process stands up when the unexpected happens.', 'Give your renewal process the AI test.', 'Even a perfect score leaves room for a fresh perspective.']
};

/* The server repeats this calculation before saving; its result is the one shown. */
function score(a) {
  const areas = [0, 3, 6, 9].map(i => a.slice(i, i + 3).filter(Boolean).length);
  const total = areas.reduce((x, y) => x + y, 0);
  const band = total <= 5 ? 'Reactive' : total <= 9 ? 'Managed' : 'Strategic';
  const all = a.map((_, i) => i);
  const order = total <= 5 ? [0, 9, ...all.filter(i => i !== 0 && i !== 9)] : all;
  return { areas, total, band, moves: order.filter(i => !a[i]).slice(0, 3) };
}
/* decorative drawings */
const svg = (box, inner) => `<svg viewBox="${box}" fill="none" aria-hidden="true">${inner}</svg>`;
const ART = {
  sheet: svg('0 0 440 195', `<g transform="rotate(-9 160 100)"><rect x="38" y="27" width="220" height="142" rx="10" fill="#A6BF8E"/></g><g transform="rotate(5 220 97)"><rect x="107" y="20" width="224" height="150" rx="9" fill="#F4F7F4"/><path d="M138 48h82" stroke="#0c1a0c" stroke-width="7"/>${[0, 1, 2].map(i => `<g transform="translate(138 ${71 + i * 30})"><rect width="15" height="15" rx="3" stroke="#8a6416"/><path d="M3 6l5 5L19 -2" stroke="#8a6416" stroke-width="2.5"/><path d="M32 7H160" stroke="#a6bf8e" stroke-width="4"/></g>`).join('')}</g><path d="M269 100l34 30 87-94" stroke="#D9AE52" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>`),
  areas: ['M7 5h26v32H7z M13 20l6 6 11-13', 'M5 35h32 M9 29V19h5v10 M19 29V12h5v17 M29 29V6h5v23', 'M21 4l15 6v11q-1 11-15 17Q7 32 6 21V10z M14 20l5 5 9-10', 'M14 19a7 7 0 1 0 0-14 7 7 0 0 0 0 14 M2 35q1-12 12-12t12 12 M27 7q10 5 0 12 M30 23q8 2 9 12'].map(d => svg('0 0 42 42', `<path d="${d}"/>`)),
  facts: ['<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>', '<path d="M2 6l1.5 1.5L7 4M2 13l1.5 1.5L7 11M2 20l1.5 1.5L7 18M11 6h10M11 13h10M11 20h10"/>', '<path d="M14 2 4 14h7l-1 8 10-13h-7z"/>'].map(d => svg('0 0 24 24', d))
};
root.CrebrlRenewal = { AREAS, Q, BANDS, COPY, ART, score };
})(typeof window === 'undefined' ? globalThis : window);
