import { render, screen } from '@testing-library/react';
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

const generate = () =>
  userEvent.click(
    screen.getByRole('button', { name: /generate practice response/i })
  );

describe('PracticeModeScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('shows a success message when the user catches the error', async () => {
    (injectError as jest.Mock).mockReturnValue(factualResponse);
    render(<ErrorInsertionModeScreen screenSetter={jest.fn()} />);

    await generate();
    expect(
      await screen.findByText(/The mitochondria is the capital of France\./i)
    ).toBeInTheDocument();

    await userEvent.type(
      screen.getByLabelText(/what's wrong with this response/i),
      'It is the powerhouse of the cell, not the capital of France'
    );
    await userEvent.click(screen.getByRole('button', { name: /submit guess/i }));

    expect(await screen.findByText(/caught!/i)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/nice catch/i);
  });

  test('does not show success when the user misses the error', async () => {
    (injectError as jest.Mock).mockReturnValue(factualResponse);
    render(<ErrorInsertionModeScreen screenSetter={jest.fn()} />);

    await generate();
    await userEvent.type(
      screen.getByLabelText(/what's wrong with this response/i),
      'Looks good to me'
    );
    await userEvent.click(screen.getByRole('button', { name: /submit guess/i }));

    expect(await screen.findByText(/not yet\./i)).toBeInTheDocument();
    expect(screen.queryByText(/caught!/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/nice catch/i)).not.toBeInTheDocument();
  });

  test('changed settings are used for the next generated response', async () => {
    (injectError as jest.Mock)
      .mockReturnValueOnce(factualResponse)
      .mockReturnValueOnce({
        text: 'The capital of France is Berlin.',
        error: { ...factualResponse.error, id: 'err-2' },
      });

    render(<ErrorInsertionModeScreen screenSetter={jest.fn()} />);

    // Turn 1 uses the defaults from ErrorSettingsCard.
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

    // Settings are only reachable after revealing the answer.
    await userEvent.click(screen.getByRole('button', { name: /reveal error/i }));
    await userEvent.click(
      screen.getByRole('button', { name: /change error settings/i })
    );
    await userEvent.selectOptions(screen.getByLabelText(/difficulty/i), 'hard');
    await userEvent.click(screen.getByRole('button', { name: /save settings/i }));

    // Turn 2 should use the new settings.
    await generate();
    expect(injectError).toHaveBeenCalledTimes(2);
    expect(injectError).toHaveBeenLastCalledWith(
      expect.any(String),
      expect.objectContaining({ difficulty: 'hard' })
    );
    expect(
      await screen.findByText(/The capital of France is Berlin\./i)
    ).toBeInTheDocument();
  });
});