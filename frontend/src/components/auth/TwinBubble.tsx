// The logo drawn large: one bubble, half the doctor's words and half the twin's.
// The left side is quoted from the sample guide PUB-13, Preparing for Blood Tests. Styles are in index.css.
function TwinBubble() {
    return (
        <aside aria-label="Example question" className="twin">
            <p className="twin-question">Can I drink water before a fasting test?</p>
            <div className="twin-bubble">
                <div className="twin-half twin-doctor">
                    <h2>The doctor wrote</h2>
                    <p>Fasting means no food or drink other than plain water for 8 to 10 hours before the sample.</p>
                </div>
                <div className="twin-half twin-reply">
                    <h2>AI Twin answers</h2>
                    <p>Yes, plain water is fine. Avoid food and all other drinks for 8 to 10 hours before your test.</p>
                </div>
            </div>
        </aside>
    );
}

export default TwinBubble;
