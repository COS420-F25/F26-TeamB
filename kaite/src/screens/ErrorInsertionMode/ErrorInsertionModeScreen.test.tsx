import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import ErrorInsertionModeScreen from './ErrorInsertionModeScreen';
import { injectError } from '../../components/ErrorInsertionMode/errorInjector';

// Keep ErrorTypes etc. real; only fake injectError.
jest.mock('../../components/ErrorInsertionMode/errorInjector', () => ({
  ...jest.requireActual('../../components/ErrorInsertionMode/errorInjector'),
  injectError: jest.fn(),
}));

// These run at import time / aren't under test here.
jest.mock('../../WeFlectComponents/react/WeflectFlow', () => ({
  WeflectFlow: () => null,
}));
jest.mock('../../WeFlectComponents/server/weflectServer', () => ({
  createWeflectServer: jest.fn(() => ({})),
}));

const factualResponse = {
  text: 'The mitochondria is the capital of France.',
  error: {
    id: 'err-1',
    type: 'factual',
    originalText: 'The mitochondria is the powerhouse of the cell.',
    alteredText: 'The mitochondria is the capital of France.',
    explanation: 'Swapped a fact for an unrelated false statement.',
    startIndex: 0,
    endIndex: 0,
  },
};

// The page also has a static preview ("Nice catch!", "...is Berlin."), so text
// assertions about a round are scoped to the practice section.
const practice = () =>
  within(screen.getByRole('region', { name: /practice round/i }));

const generate = () =>
  userEvent.click(
    screen.getByRole('button', { name: /generate practice response/i })
  );

const guessAndSubmit = async (guess: string) => {
  await userEvent.type(
    screen.getByLabelText(/what's wrong with this response/i),
    guess
  );
  await userEvent.click(screen.getByRole('button', { name: /submit guess/i }));
};

describe('ErrorInsertionModeScreen', () => {
  beforeEach(() => {
    // Clear calls and any leftover return values between tests.
    (injectError as jest.Mock).mockReset();
  });

  test('shows a success message when the user catches the error', async () => {
    (injectError as jest.Mock).mockReturnValue(factualResponse);
    render(<ErrorInsertionModeScreen screenSetter={jest.fn()} />);

    await generate();
    expect(
      await practice().findByText(/The mitochondria is the capital of France\./i)
    ).toBeInTheDocument();

    await guessAndSubmit(
      'It is the powerhouse of the cell, not the capital of France'
    );

    expect(await practice().findByText(/caught!/i)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/nice catch/i);
  });

  test('does not show success when the user misses the error', async () => {
    (injectError as jest.Mock).mockReturnValue(factualResponse);
    render(<ErrorInsertionModeScreen screenSetter={jest.fn()} />);

    await generate();
    await guessAndSubmit('Looks good to me');

    expect(await practice().findByText(/not yet\./i)).toBeInTheDocument();
    expect(practice().queryByText(/caught!/i)).not.toBeInTheDocument();
    expect(practice().queryByText(/nice catch/i)).not.toBeInTheDocument();
  });

  test('handles a response where no error was inserted', async () => {
    (injectError as jest.Mock).mockReturnValue({
      text: 'The capital of France is Paris.',
    });
    render(<ErrorInsertionModeScreen screenSetter={jest.fn()} />);

    await generate();
    await guessAndSubmit('Looks fine to me');

    expect(await practice().findByText(/no error this time/i)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      /no error was inserted/i
    );
    expect(practice().queryByText(/caught!/i)).not.toBeInTheDocument();
  });

  test('reveal error shows what was changed', async () => {
    (injectError as jest.Mock).mockReturnValue(factualResponse);
    render(<ErrorInsertionModeScreen screenSetter={jest.fn()} />);

    await generate();
    await userEvent.click(screen.getByRole('button', { name: /reveal error/i }));

    const panel = screen.getByRole('region', { name: /revealed error/i });
    expect(panel).toHaveTextContent(/powerhouse of the cell/i);
    expect(panel).toHaveTextContent(/swapped a fact/i);
  });

  test('changed settings are used for the next generated response', async () => {
    (injectError as jest.Mock)
      .mockReturnValueOnce(factualResponse)
      .mockReturnValueOnce({
        text: 'The capital of France is Berlin.',
        error: { ...factualResponse.error, id: 'err-2' },
      });

    render(<ErrorInsertionModeScreen screenSetter={jest.fn()} />);

    // Round 1 uses the defaults from ErrorSettingsCard.
    await generate();
    expect(injectError).toHaveBeenCalledTimes(1);
    expect(injectError).toHaveBeenLastCalledWith(
      expect.any(String),
      expect.objectContaining({
        enabled: true,
        frequency: 1,
        allowedTypes: ['factual'],
        difficulty: 'medium',
      })
    );

    // Change a setting and save it.
    await userEvent.click(
      screen.getByRole('button', { name: /change error settings/i })
    );
    await userEvent.selectOptions(screen.getByLabelText(/difficulty/i), 'hard');
    await userEvent.click(screen.getByRole('button', { name: /save settings/i }));

    // Round 2 should use the new settings.
    await generate();
    expect(injectError).toHaveBeenCalledTimes(2);
    expect(injectError).toHaveBeenLastCalledWith(
      expect.any(String),
      expect.objectContaining({ difficulty: 'hard' })
    );
    expect(
      await practice().findByText(/The capital of France is Berlin\./i)
    ).toBeInTheDocument();
  });

  test('back to dashboard returns to screen 1', async () => {
    const screenSetter = jest.fn();
    render(<ErrorInsertionModeScreen screenSetter={screenSetter} />);

    await userEvent.click(
      screen.getByRole('button', { name: /back to dashboard/i })
    );
    expect(screenSetter).toHaveBeenCalledWith(1);
  });
});
