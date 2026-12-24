/* Contract renewal assessment 2027-v1: approved questions, result copy and scoring rules.
   Changing a question or a rule means a new assessment version here, on the page and in renewal-backend/worker/wrangler.jsonc. */
(function (root) {
const AREAS = [
  ['Renewal Decisions', 'If you were buying today, what would still earn a place in the budget?', 'Continue to Commercial Value →'],
  ['Commercial Value', 'Compare what you bought with what you used. Then check what another year would cost.', 'Continue to Terms and Risk →'],
  ['Terms and Risk', 'Your business has changed since signing. Have the terms kept up?', 'Continue to Ownership and Accountability →'],
  ['Ownership and Accountability', 'The reminder lands. Who acts, who covers for them and who checks the next invoice?', 'Reveal My Renewal Score →']
];
/* question, scored evidence statement, what good looks like, recommended action */
const Q = [
  ['Would you sign this contract again today?', 'The people who use this agreement have written down why we should renew, change or exit.', 'A short business case based on today’s needs.', 'Ask the team what it would buy today and write down what has changed.'],
  ['Does the effort you spend on each renewal match what is at stake?', 'We group renewals by value, risk and difficulty of exit, with a review plan for each group.', 'A list showing which agreements need a full negotiation and which need a lighter review.', 'Rank the next five renewals by cost, risk and ease of switching.'],
  ['Are you renewing one at a time what should be decided together?', 'We review overlapping agreements together across suppliers and business units.', 'One view of who buys what, from whom and when each agreement renews.', 'Compare two teams’ purchases of the same service before the next renewal.'],
  ['What did you use and receive, against what you paid for?', 'We can compare what we paid for with what we used and received.', 'Usage, service performance and eligible credits, ready before negotiations.', 'Compare the latest invoice with usage and service records. Flag any unclaimed credits.'],
  ['Do you know what happens to the price if you do nothing?', 'We have calculated what the next term will cost if we change nothing.', 'A figure that includes expiring discounts, price increases and minimum commitments.', 'Calculate the next invoice after all automatic changes. Compare it with today’s bill.'],
  ['Do you have a real alternative, and do you know what leaving costs?', 'We have tested an alternative and calculated the full cost of switching.', 'An exit plan covering transition, data return, retraining and overlapping fees.', 'Price one realistic alternative, including the cost of running both services during the switch.'],
  ['Are the terms right for the next term, not the last one?', 'We have agreed with Legal which terms need to change before renewal.', 'A short list covering current business, security, AI and data requirements, or a documented decision to keep the terms.', 'Ask Legal which terms it would change if you signed today.'],
  ['Do the renewal mechanics work for you or against you?', 'We have checked how the contract renews and confirmed that the terms still suit us.', 'The renewal method, term length, notice period, delivery method and any notices owed to customers.', 'Read the applicable clause. Record how, when and to whom notice must be delivered.'],
  ['Is the counterparty still the company you signed with?', 'We have reviewed changes in the other party and how much we now depend on them.', 'A current review of ownership, financial health, subcontractors and operational dependence.', 'Check what has changed since signing and identify what would happen if service stopped.'],
  ['Does your timeline start early enough to keep every option open?', 'Our review starts early enough for the slowest realistic option.', 'A start date worked back from the notice deadline, allowing time to renegotiate, rebid or switch.', 'Verify the notice deadline and work backward to set a review date that keeps a switch possible.'],
  ['Does one person own the decision, and does the other side hear one position?', 'We have a named decision owner, a backup and one agreed position across teams.', 'The owner and backup can both find the latest terms and know who will speak to the other party.', 'Name an owner and backup. Agree who will communicate the decision.'],
  ['Do you measure your renewals and carry the lessons forward?', 'We record the decision, check the outcome against what we agreed and use the findings next time.', 'A record of whether we acted on time, who checked the first invoice against the agreed price and how any differences were resolved.', 'Compare the first new invoice with the agreed terms and save the result for the next review.']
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
const LOCK = "<svg aria-hidden=\"true\" viewBox=\"0 0 212 130\" width=\"192\" fill=\"none\" stroke=\"#d9ae52\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g transform=\"rotate(-8 97 65)\"><rect x=\"17\" y=\"20\" width=\"136\" height=\"96\" rx=\"9\" opacity=\".45\"/><rect x=\"27\" y=\"12\" width=\"136\" height=\"96\" rx=\"9\" fill=\"#0c1a0c\"/><circle cx=\"66\" cy=\"59\" r=\"22\" opacity=\".5\"/><path d=\"M66 37a22 22 0 1 1-22 22\" stroke-width=\"5\"/><path d=\"m56 58 7 7 13-14M104 37h40m-40 14h31m-31 14h18M45 93h71\"/></g><path d=\"M145 74V59a17 17 0 0 1 34 0v15\" stroke-width=\"5\"/><rect x=\"130\" y=\"73\" width=\"64\" height=\"49\" rx=\"9\" fill=\"#d9ae52\"/><path d=\"M162 95v11\" stroke=\"#0c1a0c\" stroke-width=\"5\"/><circle cx=\"162\" cy=\"93\" r=\"6\" fill=\"#0c1a0c\"/></svg>";
root.CrebrlRenewal = { AREAS, Q, BANDS, COPY, LOCK, score };
})(typeof window === 'undefined' ? globalThis : window);
