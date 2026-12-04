import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { FramingChoicesScreen } from "./FramingChoicesScreen";
import userEvent from '@testing-library/user-event';
import { FramingPreferences } from "./Logic/framingIndex";
import exp from 'constants';


//Test for rendering framing choices component
test('renders framing choices', () => {
    render(<FramingChoicesScreen onStart={function (framing: FramingPreferences): void {
        throw new Error('Function not implemented.');
    } } onBack={function (): void {
        throw new Error('Function not implemented.');
    } } />)

    //Verify a framing choices component renderd
    expect(screen.getAllByTestId('framingChoices')).toHaveLength(6);
})
//Test for rendering timer component 
test('renders timerSetter component', () => {
    render(<FramingChoicesScreen onStart={function (framing: FramingPreferences): void {
        throw new Error('Function not implemented.');
    } } onBack={function (): void {
        throw new Error('Function not implemented.');
    } } />)

    //Verify a timerSetter component renderd
    expect(screen.getByTestId('timerSetter')).toBeInTheDocument();
})
//Test for rendering goals components
test('renders goalSetter components', () => {
    render(<FramingChoicesScreen onStart={function (framing: FramingPreferences): void {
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
    render(<FramingChoicesScreen onStart={function (framing: FramingPreferences): void {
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

//Test for framing choices example 
test('Screen displays framing choices example', async () => {
    render(<FramingChoicesScreen onStart={function (framing: FramingPreferences): void {
        throw new Error('Function not implemented.');
    } } onBack={function (): void {
        throw new Error('Function not implemented.');
    } } />)

    const exampleTexts: string[] = [
    "You put real work into your writing this week. One thing I noticed: AI helped draft 5 of your 6 essay outlines. Want to look at that together?",
    "AI drafted 5 of your 6 essay outlines this week. That saved time, but it may also mean less practice shaping your own arguments.",
    "You had AI draft 5 of your 6 essay outlines this week. That means you are skipping the part of writing where you figure out what you actually think.",
    "What made you turn to AI for 5 of your 6 essay outlines this week? What do you think would have been different if you had outlined them yourself?",
    "AI drafted 5 of your 6 essay outlines this week, mostly right before deadlines. Does that match how the week felt to you?",
    "AI drafted 5 of your 6 essay outlines this week. My read: outlining is the step you hand off most, likely because it lands closest to the deadline.",
    "You said using AI for 5 of your 6 essay outlines saved you time this week. That makes sense - what did you do with the extra time?",
    "You called the AI outlines a time-saver. I noticed you rewrote a few of them afterward - how did that part go?",
    "You called using AI for 5 of your 6 essay outlines this week a time-saver, but you rewrote most of them afterward. Did it actually save you time?",
    "This week, AI drafted 5 of your 6 essay outlines, across 3 courses, all within 24 hours of the due date.",
    "AI drafted 5 of your 6 essay outlines this week, almost always the night before. It looks like you reach for it most when time is short.",
    "AI drafted 5 of your 6 essay outlines this week. Next week, try sketching your own outline first and using AI only to check it.",
    "Let's look at your AI use this week. AI drafted 5 of your 6 essay outlines - which of those felt most useful to you?",
    "AI drafted 5 of your 6 essay outlines this week, mostly late at night. How has your study schedule been working for you lately?",
    "AI drafted 5 of your 6 essay outlines this week. We can start there, or is there something else about your week you would rather talk through?",
    "Quick takeaway: AI drafted 5 of your 6 essay outlines this week, so outlining is where you lean on it most. Let's move on to the next pattern.",
    "AI drafted 5 of your 6 essay outlines this week. Let's stay on that for a few minutes - what made outlining the step you handed off?",
    "Let's dig into outlining. Walk me through the last one AI drafted for you: when did you decide to use it, and what were you hoping it would solve?",
    ];

    for(const item of exampleTexts) {
        expect(screen.getByText(item)).toBeInTheDocument();
    }
    })

//Test for 


