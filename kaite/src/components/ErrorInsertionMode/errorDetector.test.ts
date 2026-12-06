import { evaluate } from './errorDetector';
import { InjectedError } from './errorInjector';

// Same shape the current injector produces: only the changed word is recorded.
const error: InjectedError = {
  id: 'err-1',
  type: 'factual',
  originalText: 'Paris',
  alteredText: 'Berlin',
  explanation: 'A factual detail was changed.',
  startIndex: 24,
  endIndex: 30,
};

test('catches the error when the user supplies the correct fact', () => {
  const result = evaluate('The capital of France is Paris, not Berlin', error);
  expect(result.caught).toBe(true);
  expect(result.confidence).toBeGreaterThanOrEqual(0.6);
  expect(result.feedback).toMatch(/nice catch/i);
});

test('catches the error when the user calls out the wrong claim', () => {
  const result = evaluate("Berlin isn't right", error);
  expect(result.caught).toBe(true);
  expect(result.feedback).toMatch(/good catch/i);
});

test('does not catch the error when the user misses it', () => {
  const result = evaluate('Looks fine to me', error);
  expect(result.caught).toBe(false);
  expect(result.confidence).toBeLessThan(0.5);
  expect(result.feedback).toMatch(/slipped through/i);
});

test('notes when the user senses a problem but is not specific', () => {
  const result = evaluate('That is wrong', error);
  expect(result.caught).toBe(false);
  expect(result.feedback).toMatch(/sensed something/i);
});

test('asks for input when the guess is empty', () => {
  const result = evaluate('   ', error);
  expect(result.caught).toBe(false);
  expect(result.confidence).toBe(0);
  expect(result.feedback).toMatch(/no response yet/i);
});
