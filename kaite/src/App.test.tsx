import { beforeEach, expect, test } from '@jest/globals';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { LOCAL_USERS_KEY } from './screens/Login/LoginScreen';
import { createReflectionHistoryStore } from './screens/ReflectionHistory/reflectionHistoryStore';

const testUser = { email: 'test-user@test.com', password: 'password1234' };

async function login(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  window.localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify([testUser]));
  await user.type(screen.getByLabelText(/email address/i), testUser.email);
  await user.type(screen.getByLabelText(/^password$/i), testUser.password);
  await user.click(screen.getByRole('button', { name: /^login$/i }));
}

beforeEach(() => {
  window.localStorage.clear();
});

test('renders the login form', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /login/i })).toBeTruthy();
  expect(screen.getByLabelText(/email address/i)).toBeTruthy();
  expect(screen.getByLabelText(/^password$/i)).toBeTruthy();
});

test('opens the sign-up form', async () => {
  render(<App />);
  await userEvent.click(screen.getByRole('link', { name: /sign up/i }));
  expect(screen.getByRole('heading', { name: /sign up/i })).toBeTruthy();
  expect(screen.getByLabelText(/confirm password/i)).toBeTruthy();
});

test('shows an error for invalid login credentials', async () => {
  render(<App />);
  await userEvent.type(screen.getByLabelText(/email address/i), 'invalid@example.com');
  await userEvent.type(screen.getByLabelText(/^password$/i), 'wrongpassword');
  await userEvent.click(screen.getByRole('button', { name: /^login$/i }));
  expect(await screen.findByText(/invalid email or password/i)).toBeTruthy();
});

test('shows the main dashboard after successful login', async () => {
  const user = userEvent.setup({ applyAccept: false });
  render(<App />);
  await login(user);
  expect(await screen.findByRole('button', { name: /reflection conversation/i })).toBeTruthy();
  expect(screen.getByText(/login successful/i)).toBeTruthy();
});

test('opens the signed-in user reflection history from the navigation', async () => {
  const store = createReflectionHistoryStore(window.localStorage);
  await store.save(testUser.email, {
    id: 'reflection-for-current-user',
    startedAt: '2026-12-01T10:00:00.000Z',
    title: 'Current user reflection',
    goals: ['Use AI intentionally'],
    takeaways: ['Ask for explanations'],
    turns: [{ role: 'you', text: 'I want to understand the reasoning.' }],
  });
  await store.save('other-user@example.com', {
    id: 'private-reflection',
    startedAt: '2026-12-02T10:00:00.000Z',
    title: 'Other user private reflection',
    goals: [],
    takeaways: [],
    turns: [{ role: 'you', text: 'Private response.' }],
  });

  const user = userEvent.setup({ applyAccept: false });
  render(<App />);
  await login(user);
  await user.click(await screen.findByRole('link', { name: /chat history/i }));

  expect(await screen.findByRole('heading', { name: /reflection history/i })).toBeTruthy();
  expect(screen.getByRole('button', { name: /current user reflection/i })).toBeTruthy();
  expect(screen.queryByRole('button', { name: /other user private reflection/i })).toBeNull();
});

const claudeExport = JSON.stringify([
  {
    uuid: 'conversation-1',
    name: 'Loops in TypeScript',
    chat_messages: [
      { sender: 'human', text: 'How do I write a for loop in TypeScript?' },
      { sender: 'assistant', text: 'Use for (let i = 0; i < n; i++) { ... }.' },
    ],
  },
]);

async function openUploadScreen(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  render(<App />);
  await login(user);
  await user.click(await screen.findByRole('button', { name: /reflection conversation/i }));
}

function continueButton(): HTMLButtonElement {
  return screen.getByRole('button', { name: /continue to review/i }) as HTMLButtonElement;
}

test('disables continue until a conversation is imported', async () => {
  const user = userEvent.setup({ applyAccept: false });
  await openUploadScreen(user);

  expect(continueButton().disabled).toBe(true);
});

test('lists an imported log with its format and conversation count', async () => {
  const user = userEvent.setup({ applyAccept: false });
  await openUploadScreen(user);

  const file = new File([claudeExport], 'conversations.json', { type: 'application/json' });
  await user.upload(screen.getByLabelText(/choose files/i), file);

  expect(await screen.findByText('conversations.json')).toBeTruthy();
  expect(screen.getByText('claude-ai · 1 conv')).toBeTruthy();
  expect(screen.getByText(/parsed 1 conversation from 1 file/i)).toBeTruthy();
  expect(continueButton().disabled).toBe(false);
  // Files are held in memory only.
  expect(window.localStorage.getItem('kaite-uploaded-conversations')).toBeNull();
});

test('replaces a file that is added twice instead of duplicating it', async () => {
  const user = userEvent.setup({ applyAccept: false });
  await openUploadScreen(user);

  const input = screen.getByLabelText(/choose files/i);
  await user.upload(input, new File([claudeExport], 'conversations.json', { type: 'application/json' }));
  await screen.findByText('conversations.json');
  await user.upload(input, new File([claudeExport], 'conversations.json', { type: 'application/json' }));

  expect(await screen.findByText(/parsed 1 conversation from 1 file/i)).toBeTruthy();
  expect(screen.getAllByText('conversations.json')).toHaveLength(1);
});

test('clears the imported files', async () => {
  const user = userEvent.setup({ applyAccept: false });
  await openUploadScreen(user);

  await user.upload(
    screen.getByLabelText(/choose files/i),
    new File([claudeExport], 'conversations.json', { type: 'application/json' }),
  );
  await screen.findByText('conversations.json');
  await user.click(screen.getByRole('button', { name: /clear all/i }));

  expect(screen.queryByText('conversations.json')).toBeNull();
  expect(continueButton().disabled).toBe(true);
});

test('rejects unsupported file types without listing them', async () => {
  const user = userEvent.setup({ applyAccept: false });
  await openUploadScreen(user);

  const file = new File(['image'], 'photo.png', { type: 'image/png' });
  await user.upload(screen.getByLabelText(/choose files/i), file);

  expect(await screen.findByText(/no supported files found/i)).toBeTruthy();
  expect(screen.queryByText('photo.png')).toBeNull();
  expect(continueButton().disabled).toBe(true);
});

test('marks a JSON file that is not a conversation export as skipped', async () => {
  const user = userEvent.setup({ applyAccept: false });
  await openUploadScreen(user);

  const content = JSON.stringify({ messages: [{ text: 'Hello' }] });
  const file = new File([content], 'conversationlog.json', { type: 'application/json' });
  await user.upload(screen.getByLabelText(/choose files/i), file);

  expect(await screen.findByText(/skipped · not a conversation file/i)).toBeTruthy();
  expect(screen.getByText(/no conversations could be parsed/i)).toBeTruthy();
  expect(continueButton().disabled).toBe(true);
});

test('continues from the upload screen to the redaction review', async () => {
  const user = userEvent.setup({ applyAccept: false });
  await openUploadScreen(user);

  const file = new File([claudeExport], 'conversations.json', { type: 'application/json' });
  await user.upload(screen.getByLabelText(/choose files/i), file);
  await screen.findByText('conversations.json');
  await user.click(continueButton());

  expect(await screen.findByRole('heading', { name: /what stays private/i })).toBeTruthy();
  expect(screen.queryByRole('heading', { name: /import your ai chats/i })).toBeNull();
});

test('keeps the imported files when coming back from the redaction review', async () => {
  const user = userEvent.setup({ applyAccept: false });
  await openUploadScreen(user);

  const file = new File([claudeExport], 'conversations.json', { type: 'application/json' });
  await user.upload(screen.getByLabelText(/choose files/i), file);
  await screen.findByText('conversations.json');
  await user.click(continueButton());
  await screen.findByRole('heading', { name: /what stays private/i });
  const review = document.getElementById('s-redact') as HTMLElement;
  await user.click(within(review).getByRole('button', { name: /^back$/i }));

  expect(await screen.findByText('conversations.json')).toBeTruthy();
  expect(continueButton().disabled).toBe(false);
});
