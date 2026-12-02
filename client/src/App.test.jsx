import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from './App.jsx';
import { installFetch, ineligibleResult, notReadyResult, readyResult, recheckHistory, recheckResult, signedIn } from './test/fakeApi.js';

const open = async (routes, role = 'applicant') => {
  const calls = installFetch(routes);
  signedIn(role);
  const user = userEvent.setup();
  render(<App />);
  if (role === 'applicant') await screen.findByRole('radio', { name: /Elder Care Pension/ });
  return { user, calls };
};

describe('check and submit flow', () => {
  it('a sample fills the form, a ready result can be submitted, and the status changes', async () => {
    const { user, calls } = await open({
      'POST /api/applications/check': () => [201, readyResult],
      'POST /api/applications/a1/submit': () => [200, { ...readyResult, status: 'submitted' }]
    });
    await user.click(screen.getByRole('button', { name: 'Ready to submit' }));
    expect(screen.getByLabelText('Full name')).toHaveValue('Meera Nair');
    expect(screen.getByText(/7 of 7 details filled in/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Check application' }));
    expect(await screen.findByRole('heading', { name: 'Ready to submit' })).toBeInTheDocument();
    expect(calls.find((c) => c.key === 'POST /api/applications/check').body).toMatchObject({ nationalId: '100000000001', annualIncome: 96000 });

    await user.click(screen.getByRole('button', { name: 'Submit application' }));
    expect(await screen.findByRole('heading', { name: 'Submitted' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Submit application' })).not.toBeInTheDocument();
  });

  it('a not-ready result lists what to fix, cites the policy, and offers no submit button', async () => {
    const { user } = await open({ 'POST /api/applications/check': () => [201, notReadyResult] });
    await user.click(screen.getByRole('button', { name: 'Missing documents' }));
    await user.click(screen.getByRole('button', { name: 'Check application' }));
    expect(await screen.findByRole('heading', { name: 'Not ready yet' })).toBeInTheDocument();
    expect(screen.getByText('Bank passbook is missing.')).toBeInTheDocument();
    expect(screen.getByText(/Policy ECP-5/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Submit application' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Copy summary/ })).toBeInTheDocument();
  });

  it('an ineligible result explains why and offers no submit button', async () => {
    const { user } = await open({ 'POST /api/applications/check': () => [201, ineligibleResult] });
    await user.click(screen.getByRole('button', { name: 'Ready to submit' }));
    await user.click(screen.getByRole('button', { name: 'Check application' }));
    expect(await screen.findByRole('heading', { name: 'Not eligible' })).toBeInTheDocument();
    expect(screen.getByText(/above the limit of 1,50,000/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Submit application' })).not.toBeInTheDocument();
  });

  it('server validation errors show under the fields, mark them invalid and move focus to the first one', async () => {
    const { user } = await open({
      'POST /api/applications/check': () => [400, { error: 'Check the highlighted fields', fields: { name: 'Enter the full name', nationalId: 'ID must be exactly 12 digits' } }]
    });
    await user.click(screen.getByRole('button', { name: 'Check application' }));
    expect(await screen.findByText('Enter the full name')).toBeInTheDocument();
    const name = screen.getByLabelText('Full name');
    expect(name).toHaveAttribute('aria-invalid', 'true');
    expect(name).toHaveAccessibleDescription('Enter the full name');
    await waitFor(() => expect(name).toHaveFocus());
    expect(screen.getByRole('alert')).toHaveTextContent('Check the highlighted fields');
  });

  it('shows a plain message when the server cannot be reached', async () => {
    const { user } = await open();
    globalThis.fetch = async () => { throw new Error('network down'); };
    await user.click(screen.getByRole('button', { name: 'Check application' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Cannot reach the server/);
  });
});

describe('live hints while typing', () => {
  it('flips the income rule and the slider state when income passes the limit', async () => {
    const { user } = await open();
    const income = screen.getByLabelText('Annual household income');
    await user.type(income, '100000');
    expect(screen.getByText('Within the income limit.')).toBeInTheDocument();
    await user.clear(income);
    await user.type(income, '400000');
    expect(screen.getByText(/Above the limit of 1,50,000/)).toBeInTheDocument();
    const rules = screen.getByRole('region', { name: /rules at a glance/ });
    expect(within(rules).getByText('Income').closest('li')).toHaveAttribute('data-state', 'fail');
  });

  it('shows the age rule from the date of birth and counts ticked documents', async () => {
    const { user } = await open();
    await user.type(screen.getByLabelText('Date of birth'), '1990-01-01');
    expect(screen.getByText(/Meets the rule|Needs 60 or over/)).toBeInTheDocument();
    await user.click(screen.getByLabelText('Identity proof'));
    const rules = screen.getByRole('region', { name: /rules at a glance/ });
    expect(within(rules).getByText('1 of 4 in hand')).toBeInTheDocument();
  });

  it('asks for the certificate date only when an income certificate is ticked', async () => {
    const { user } = await open();
    expect(screen.queryByLabelText('Income certificate issue date')).not.toBeInTheDocument();
    await user.click(screen.getByLabelText('Income certificate'));
    expect(screen.getByLabelText('Income certificate issue date')).toBeInTheDocument();
  });

  it('the residency stepper adds and removes years and cannot go below zero', async () => {
    const { user } = await open();
    const years = screen.getByLabelText('Years in the scheme area');
    await user.click(screen.getByRole('button', { name: 'One year more' }));
    await user.click(screen.getByRole('button', { name: 'One year more' }));
    expect(years).toHaveValue(2);
    await user.click(screen.getByRole('button', { name: 'One year less' }));
    await user.click(screen.getByRole('button', { name: 'One year less' }));
    expect(years).toHaveValue(0);
    expect(screen.getByRole('button', { name: 'One year less' })).toBeDisabled();
  });
});

describe('keyboard use', () => {
  it('scheme tiles follow the radio pattern: one tab stop, arrow keys change the choice', async () => {
    const { user } = await open();
    const [elder, merit] = screen.getAllByRole('radio');
    expect(elder).toHaveAttribute('tabindex', '0');
    expect(merit).toHaveAttribute('tabindex', '-1');
    elder.focus();
    await user.keyboard('{ArrowRight}');
    await waitFor(() => expect(merit).toHaveAttribute('aria-checked', 'true'));
    await waitFor(() => expect(merit).toHaveFocus());
    await user.keyboard('{ArrowLeft}');
    await waitFor(() => expect(elder).toHaveAttribute('aria-checked', 'true'));
  });

  it('documents can be toggled with the keyboard', async () => {
    const { user } = await open();
    const box = screen.getByLabelText('Identity proof');
    box.focus();
    await user.keyboard(' ');
    expect(box).toBeChecked();
  });
});

describe('saved applications', () => {
  it('lists saved checks, filters by result, and opens a row to show its findings', async () => {
    const { user } = await open();
    await user.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('button', { name: /Saved applications/ }));
    expect(await screen.findByText('Saved applications', { selector: 'h1' })).toBeInTheDocument();
    await screen.findAllByText('Meera Nair');
    expect(screen.getByRole('button', { name: /All\s*3/ })).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: /Not eligible\s*1/ }));
    expect(screen.queryByText('Not ready yet', { selector: '.pill' })).not.toBeInTheDocument();
    expect(screen.getByText('Not eligible', { selector: '.pill' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /All/ }));
    const toggles = screen.getAllByRole('button', { expanded: false });
    await user.click(toggles[1]);
    expect(await screen.findByText('Bank passbook is missing.')).toBeVisible;
  });
});

describe('theme switch', () => {
  it('Dark and Light set the theme and remember it, Auto goes back to following the device', async () => {
    const { user } = await open();
    const group = screen.getByRole('group', { name: 'Colour theme' });
    const dark = within(group).getByRole('button', { name: /Dark/ });
    const light = within(group).getByRole('button', { name: /Light/ });
    const auto = within(group).getByRole('button', { name: /Auto/ });
    expect(auto).toHaveAttribute('aria-pressed', 'true');

    await user.click(dark);
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(localStorage.getItem('schemecheck-theme')).toBe('dark');
    expect(dark).toHaveAttribute('aria-pressed', 'true');

    await user.click(light);
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');

    await user.click(auto);
    expect(document.documentElement).not.toHaveAttribute('data-theme');
    expect(localStorage.getItem('schemecheck-theme')).toBeNull();
  });

  it('starts with the saved choice', async () => {
    localStorage.setItem('schemecheck-theme', 'dark');
    await open();
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(screen.getByRole('button', { name: /Dark/ })).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('sign-in and roles', () => {
  it('asks who you are first, and an applicant can continue without a PIN', async () => {
    installFetch();
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Welcome to SchemeCheck' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Continue as an applicant' }));
    expect(await screen.findByRole('radio', { name: /Elder Care Pension/ })).toBeInTheDocument();
    expect(screen.getByText('Applicant desk')).toBeInTheDocument();
  });

  it('a reviewer needs the PIN, then sees the read-only review queue', async () => {
    installFetch();
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Reviewer sign-in' }));
    await user.type(screen.getByLabelText('Reviewer PIN'), 'wrong');
    await user.click(screen.getByRole('button', { name: 'Sign in as reviewer' }));
    expect(await screen.findByText('That PIN is not right.')).toBeInTheDocument();

    await user.clear(screen.getByLabelText('Reviewer PIN'));
    await user.type(screen.getByLabelText('Reviewer PIN'), 'review-demo');
    await user.click(screen.getByRole('button', { name: 'Sign in as reviewer' }));
    expect(await screen.findByRole('heading', { name: 'Review queue' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Check application' })).not.toBeInTheDocument();
    expect(screen.getByText('Reviewer (read-only)')).toBeInTheDocument();
  });

  it('a rejected token sends the person back to sign in', async () => {
    const { user } = await open({ 'GET /api/applications': () => [401, { error: 'Sign in first' }] });
    await user.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('button', { name: /Saved applications/ }));
    expect(await screen.findByRole('heading', { name: 'Welcome to SchemeCheck' })).toBeInTheDocument();
  });
});

describe('fix helper, undo and shortcuts', () => {
  it('"I have it" ticks the missing document, marks the result out of date and blocks submitting until rechecked', async () => {
    const { user } = await open({ 'POST /api/applications/check': () => [201, notReadyResult] });
    await user.click(screen.getByRole('button', { name: 'Missing documents' }));
    await user.click(screen.getByRole('button', { name: 'Check application' }));
    await screen.findByRole('heading', { name: 'Not ready yet' });
    expect(screen.getByLabelText('Bank passbook')).not.toBeChecked();
    await user.click(screen.getByRole('button', { name: 'I have it' }));
    expect(screen.getByLabelText('Bank passbook')).toBeChecked();
    expect(screen.getByText(/You changed the form after this check/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Check again' })).toBeInTheDocument();
  });

  it('a ready result cannot be submitted once the form has been edited', async () => {
    const { user } = await open({ 'POST /api/applications/check': () => [201, readyResult] });
    await user.click(screen.getByRole('button', { name: 'Ready to submit' }));
    await user.click(screen.getByRole('button', { name: 'Check application' }));
    const submit = await screen.findByRole('button', { name: 'Submit application' });
    expect(submit).toBeEnabled();
    await user.type(screen.getByLabelText('Full name'), 'x');
    expect(submit).toBeDisabled();
  });

  it('Clear can be undone from the toast', async () => {
    const { user } = await open();
    await user.click(screen.getByRole('button', { name: 'Ready to submit' }));
    expect(screen.getByLabelText('Full name')).toHaveValue('Meera Nair');
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByLabelText('Full name')).toHaveValue('');
    expect(screen.getByText('Form cleared.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(screen.getByLabelText('Full name')).toHaveValue('Meera Nair'));
  });

  it('? opens the shortcuts list and Ctrl+Enter checks the application', async () => {
    const { user, calls } = await open({ 'POST /api/applications/check': () => [201, readyResult] });
    await user.keyboard('?');
    expect(document.querySelector('dialog')).toHaveAttribute('open');
    expect(screen.getByText('Keyboard shortcuts', { selector: 'h2' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close' }));

    await user.click(screen.getByRole('button', { name: 'Ready to submit' }));
    await user.keyboard('{Control>}{Enter}{/Control}');
    await screen.findByRole('heading', { name: 'Ready to submit', level: 2 });
    expect(calls.some((c) => c.key === 'POST /api/applications/check')).toBe(true);
  });
});

describe('language', () => {
  it('Hindi translates the interface and the findings, and remembers the choice', async () => {
    const { user } = await open({ 'POST /api/applications/check': () => [201, notReadyResult] });
    await user.click(screen.getByRole('button', { name: 'हिन्दी' }));
    expect(screen.getByRole('heading', { name: 'आवेदन जाँचें', level: 1 })).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('lang', 'hi');
    expect(localStorage.getItem('schemecheck-lang')).toBe('hi');

    await user.click(screen.getByRole('button', { name: 'दस्तावेज़ अधूरे' }));
    await user.click(within(screen.getByRole('form', { name: 'आवेदन का विवरण' })).getByRole('button', { name: 'आवेदन जाँचें' }));
    expect(await screen.findByText('बैंक पासबुक नहीं है।')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'अभी तैयार नहीं' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'English' }));
    expect(localStorage.getItem('schemecheck-lang')).toBeNull();
    expect(await screen.findByText('Bank passbook is missing.')).toBeInTheDocument();
  });
});

describe('history of rechecks', () => {
  it('shows what was fixed since the earlier check', async () => {
    const { user } = await open({
      'GET /api/applications': () => [200, [recheckResult]],
      'GET /api/applications/a4/history': () => [200, recheckHistory]
    });
    await user.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('button', { name: /Saved applications/ }));
    await user.click(await screen.findByRole('button', { name: /Meera Nair/ }));
    expect(await screen.findByText(/Fixed since check 1: Bank passbook is missing\./)).toBeInTheDocument();
  });
});
