import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { FramingScreen } from "./FramingChoicesScreen";
import userEvent from '@testing-library/user-event';
import { FramingPreferences } from "./Logic/framingIndex";
import exp from 'constants';


//Test for rendering framing choices component
test('renders framing choices', () => {
    render(<FramingScreen onStart={function (framing: FramingPreferences): void {
        throw new Error('Function not implemented.');
    } } onBack={function (): void {
        throw new Error('Function not implemented.');
    } } />)

    //Verify a framing choices component renderd
    expect(screen.getAllByTestId('framingChoices')).toHaveLength(6);
})
//Test for rendering timer component 
test('renders timerSetter component', () => {
    render(<FramingScreen onStart={function (framing: FramingPreferences): void {
        throw new Error('Function not implemented.');
    } } onBack={function (): void {
        throw new Error('Function not implemented.');
    } } />)

    //Verify a timerSetter component renderd
    expect(screen.getByTestId('timerSetter')).toBeInTheDocument();
})
//Test for rendering goals components
test('renders goalSetter components', () => {
    render(<FramingScreen onStart={function (framing: FramingPreferences): void {
        throw new Error('Function not implemented.');
    } } onBack={function (): void {
        throw new Error('Function not implemented.');
    } } />)

    //Verify a goalSetter component renderd
    expect(screen.getByTestId('goalSetter')).toBeInTheDocument();
})

//Test for Add button adding goals to array 
test('Add button adds goal to array', async () => {
    const user = userEvent.setup();
    render(<FramingScreen onStart={function (framing: FramingPreferences): void {
        throw new Error('Function not implemented.');
    } } onBack={function (): void {
        throw new Error('Function not implemented.');
    } } />)

    const input = screen.getByRole('textbox');
    const addButton = screen.getByRole('button', { name: /ADD/i })

    await user.type(input, 'Break down my AI habits');
    await user.click(addButton);

    const newItem = screen.getByText('Break down my AI habits');
    expect(newItem).toBeInTheDocument();

})
