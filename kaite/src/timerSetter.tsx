import { useState } from "react"

const options = [
        {label: '5 minutes', timer: 5, whatToExpect: 'A very quick review of one conversation.'},
        {label: '15 minutes', timer: 15, whatToExpect: 'A short review of one to two conversations.'},
        {label: '30 minutes', timer: 30, whatToExpect: 'A focused review of a few recent conversations and one or two emerging patterns.'},
        {label: '45+ minutes', timer: 1000, whatToExpect: 'A indepth review of one to many conversation.'}
    ]
function whatToExpect(time: string){
        for (const item of options){
            if (item.label === time){
                return item.whatToExpect;
            }
        }
    }


export function TimerSetter() {
    const [time, setTimer] = useState('30 minutes');
    return(
        <section className="panel framing-custom" data-testid="timerSetter">
            <label>
                <strong>Choose how long you would like to reflect. KAIte will pace the conversation and begin wrapping up near the end.</strong>
            </label>
            <div className="panel timer-custom">
                <select className="panel soft timer-sub-custom" value={time} onChange={(e) => setTimer(e.target.value)}>
                    {options.map((time) => (
                    <option key={time.timer} value={time.label}>
                        {time.label}
                    </option>
                    ))}
                </select>
                <div className="panel soft timer-sub-custom">
                    {whatToExpect(time)}
                </div>
            </div>

        </section>
    )
}