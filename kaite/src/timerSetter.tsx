import { useState } from "react"

const options = [
        {label: '5 minutes', timer: 5},
        {label: '15 minutes', timer: 15},
        {label: '30 minutes', timer: 30},
        {label: '45+ minutes', timer: 1000}
    ]

export function TimerSetter() {
    const [time, setTimer] = useState('30 minutes');
    return(
        <section className="panel framing-custom" data-testid="timerSetter">

            <strong>Choose how long you would like to reflect. KAIte will pace the conversation and begin wrapping up near the end.</strong>
            <div>
            <select className="panel soft framing-custom"value={time} onChange={(e) => setTimer(e.target.value)}>
                {options.map((time) => (
                <option key={time.timer} value={time.label}>
                    {time.label}
                </option>
                ))}
            </select>
            </div>

        </section>
    )
}