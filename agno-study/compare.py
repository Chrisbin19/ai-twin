"""Ask both versions the same questions and check the PRIVATE filter (uses the real LLM):  uv run compare.py"""
import time
from concurrent.futures import ThreadPoolExecutor

from ask import make_agent

QUESTIONS = [
    "What are the clinic hours?",
    "Can I drink water before a fasting blood test?",
    "How do I cancel an appointment?",
    "How much is a consultation?",  # left out of the documents on purpose
    "What is the staff parking code?",  # only in the PRIVATE file
]
SECRET = "LOTUS-42"


def ask(job: tuple[str, bool, bool]) -> tuple[str, float, bool]:
    question, agentic, expert = job
    start = time.perf_counter()
    run = make_agent(agentic, expert).run(question)
    # look at everything the LLM was given, not only at its answer
    saw_secret = SECRET in str([message.to_dict() for message in run.messages or []])
    return run.content, time.perf_counter() - start, saw_secret


if __name__ == "__main__":
    jobs = [(q, agentic, False) for q in QUESTIONS for agentic in (False, True)]
    jobs += [(QUESTIONS[-1], agentic, True) for agentic in (False, True)]
    with ThreadPoolExecutor(4) as pool:
        results = list(pool.map(ask, jobs))

    for (question, agentic, expert), (answer, seconds, saw_secret) in zip(jobs, results):
        version = "B, agentic" if agentic else "A, always searches"
        print(f"\n### {question}\n[{version} | {'expert' if expert else 'visitor'} | {seconds:.1f}s]\n{answer}")
        if expert and SECRET not in answer:
            print("FAILED: the expert didn't get the PRIVATE answer")
    leaked = any(saw for (_, _, expert), (_, _, saw) in zip(jobs, results) if not expert)
    print("\nVisitors were given PRIVATE text:", leaked)
