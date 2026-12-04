
const options = [
        {label: '5 minutes', timer: 5, whatToExpect: 'A very quick review of one conversation.'},
        {label: '15 minutes', timer: 15, whatToExpect: 'A short review of one to two conversations.'},
        {label: '30 minutes', timer: 30, whatToExpect: 'A focused review of a few recent conversations and one or two emerging patterns.'},
        {label: '45+ minutes', timer: 1000, whatToExpect: 'A indepth review of one to many conversation.'}
    ]
    
function whatToExpect(minutes: number){
        for (const item of options){
            if (item.timer === minutes){
                return item.whatToExpect;
            }
        }
    }


export interface TimerSetterProps {
    value: number;
    onChange: (minutes: number) => void;
}

export function TimerSetter({ value, onChange }: TimerSetterProps) {
    return(
        <section className="panel framing-custom" data-testid="timerSetter">
            <label>
                <strong>Choose how long you would like to reflect. KAIte will pace the conversation and begin wrapping up near the end.</strong>
            </label>
            <div className="panel timer-custom">
                <select className="panel soft timer-sub-custom" value={value} onChange={(e) => onChange(Number(e.target.value))}>
                    {options.map((option) => (
                    <option key={option.timer} value={option.timer}>
                        {option.label}
                    </option>
                    ))}
                </select>
                <div className="panel soft timer-sub-custom">
                    {whatToExpect(value)}
                </div>
            </div>

        </section>
    )
}