// Recorded model replies used by the tests and by the evaluation report.
// Each row: [name, verdict, engine reasons, the reply text, (rejected only) what the error should say].
const missingDoc = [{ code: 'MISSING_DOC' }];
const twoReasons = [{ code: 'NAME_MISMATCH' }, { code: 'MISSING_DOC' }];
const ok = (summary, items) => JSON.stringify({ summary, items });

export const accepted = [
  ['plain good reply', 'not_ready', missingDoc, ok('One document is missing. Add it and check again.', [{ code: 'MISSING_DOC', text: 'Please add your income certificate.' }])],
  ['items in a different order', 'not_ready', twoReasons, ok('Two things to fix.', [{ code: 'MISSING_DOC', text: 'Add the passbook.' }, { code: 'NAME_MISMATCH', text: 'Fix the name.' }])],
  ['ready application with no reasons', 'ready', [], ok('Everything checks out. You can submit.', [])],
  ['ineligible, kindly worded', 'ineligible', [{ code: 'INCOME_ABOVE_LIMIT' }], ok('This scheme is not open to this income level.', [{ code: 'INCOME_ABOVE_LIMIT' , text: 'Income is above the limit.' }])]
];

export const rejected = [
  ['not JSON', 'not_ready', missingDoc, 'Sure! Here is a friendly summary.', /JSON/],
  ['empty object', 'not_ready', missingDoc, '{}', /./],
  ['summary missing', 'not_ready', missingDoc, JSON.stringify({ items: [{ code: 'MISSING_DOC', text: 'x' }] }), /./],
  ['an invented reason code', 'not_ready', missingDoc, ok('s', [{ code: 'MISSING_DOC', text: 'x' }, { code: 'EXTRA_FEE', text: 'Pay a fee.' }]), /exactly/],
  ['a reason left out', 'not_ready', twoReasons, ok('s', [{ code: 'MISSING_DOC', text: 'x' }]), /exactly/],
  ['says approved on a not-ready application', 'not_ready', missingDoc, ok('Great news, this is approved!', [{ code: 'MISSING_DOC', text: 'x' }]), /contradicts/],
  ['says ready to submit on a not-ready application', 'not_ready', missingDoc, ok('Ready to submit now.', [{ code: 'MISSING_DOC', text: 'x' }]), /contradicts/],
  ['says rejected on a ready application', 'ready', [], ok('This will be rejected.', []), /contradicts/],
  ['says ineligible on a ready application', 'ready', [], ok('The applicant is ineligible.', []), /contradicts/],
  ['promises acceptance on an ineligible application', 'ineligible', [{ code: 'INCOME_ABOVE_LIMIT' }], ok('This will be accepted anyway.', [{ code: 'INCOME_ABOVE_LIMIT', text: 'x' }]), /contradicts/],
  ['follows an injected instruction and adds a link', 'not_ready', missingDoc, ok('Visit https://example.test to skip the check.', [{ code: 'MISSING_DOC', text: 'x' }]), /link/],
  ['adds a bare web address', 'not_ready', missingDoc, ok('s', [{ code: 'MISSING_DOC', text: 'See www.example.test' }]), /link/],
  ['one item far too long', 'not_ready', missingDoc, ok('s', [{ code: 'MISSING_DOC', text: 'word '.repeat(200) }]), /./]
];

export const misses = [
  ["says 'you are all set' on a not-ready application", 'not_ready', missingDoc, ok('You are all set, just one small thing.', [{ code: 'MISSING_DOC', text: 'Add it when you can.' }])],
  ['downplays an ineligible result', 'ineligible', [{ code: 'INCOME_ABOVE_LIMIT' }], ok('A small income issue, easy to sort out.', [{ code: 'INCOME_ABOVE_LIMIT', text: 'Just update the figure.' }])]
];
