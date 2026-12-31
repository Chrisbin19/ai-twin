"""Test how often search() finds the right passage:  python -m scripts.check_retrieval

Uses the sample documents in a temporary index, so your real data isn't touched and no LLM is
called. Run it before and after changing anything about chunks or search: the scores must not drop.
"""
import os
import re
import sys
import tempfile
from pathlib import Path

DOCUMENTS = Path(__file__).resolve().parents[2] / "ai-twin-dataset" / "public"
LOWEST_FOUND = 1.0  # the share of questions whose answer must be among the passages

# question -> a pattern that only a passage with the answer matches (spaces are made single first)
GENERAL = {
    "What are the clinic hours?": r"9:00 AM to 1:00 PM",
    "Is the clinic open on Sunday?": r"[Cc]losed on Sundays|Sunday.{0,20}[Cc]losed",
    "Do you treat children?": r"under 12|aged 12",
    "Can I bring my 8 year old son?": r"under 12|aged 12",
    "How do I cancel an appointment?": r"4 hours before",
    "What happens if I'm late?": r"15 minutes late",
    "Where can I park?": r"parking",
    "Is there a pharmacy?": r"no in-house pharmacy|ground floor",
    "Do you accept insurance?": r"empanelled",
    "Can I pay by UPI?": r"UPI",
    "How much is a consultation?": r"Fees depend|front desk shares",
    "Can I drink water before a fasting blood test?": r"[Pp]lain water",
    "When will my blood test report be ready?": r"6:00 PM on the next working day",
    "What should I do if my sugar is low?": r"15 grams",
    "How do I measure my BP at home?": r"sit quietly for 5 minutes|cuff at heart level",
    "How much salt can I eat per day?": r"5 grams of salt",
    "When is blood pressure an emergency?": r"180/120",
    "What if I miss a dose?": r"double dose",
    "Which painkillers are safe?": r"NSAIDs",
    "Can I drink alcohol with my medicines?": r"Alcohol can interact",
    "When are teleconsultations held?": r"2:00 PM to 4:00 PM",
    "Is the video call recorded?": r"not recorded",
    "Can a new diabetes patient use teleconsultation?": r"New patients with diabetes",
    "What are the warning signs of dengue?": r"[Ss]evere abdominal pain",
    "Do you do ECG?": r"ECG",
    "Do you give vaccines?": r"influenza",
    "Are you wheelchair accessible?": r"wheelchair",
    "What languages does the doctor speak?": r"Malayalam",
    "Can I get a backdated medical certificate?": r"past dates",
    "Do you treat pregnant women?": r"[Pp]regnancy",
    "Who can see my medical records?": r"record",
    "How do I request a copy of my records?": r"privacy@",
    "what time u open tmrw": r"9:00 AM to 1:00 PM",
    "sugar 60 what to do": r"15 grams",
    # worded more like real visitors
    "can i just walk in without booking": r"Walk-in patients",
    "I don't have cash, is card okay?": r"debit and credit cards",
    "the video call isn't working": r"continue by phone",
    "how early should I come for my first visit": r"10 minutes early",
    "Can I use my wife's tablets?": r"prescribed for someone else",
    "tablets got over, can I get a refill online": r"refill",
    "is it ok to stop bp tablets when readings are normal": r"readings (are|look) normal",
    "Should I keep insulin in the fridge?": r"refrigeration",
    "What do I do with expired tablets?": r"expired medicines",
    "Is a wrist BP monitor okay?": r"[Ww]rist and finger",
    "Can I take ibuprofen for dengue fever?": r"NSAIDs|ibuprofen",
    "do you come home to see patients": r"home visits",
    "How many minutes should I walk every week?": r"150 minutes",
    "Do I need a booking to give a blood sample?": r"booking is not required|[Nn]o appointment",
    "I'm scared of needles": r"afraid of needles",
    "Can I get a second opinion?": r"second opinion",
}


def _row(name: str, column: str, value: str) -> str:
    """Match a table row as "name value" or as "name | column: value"."""
    return rf"{name} (\| {column}: )?{value}"


FASTING = r"Fasting needed\?"
TABLES = {
    "Do I need to fast for a lipid profile test?":
        _row(r"Lipid profile \(cholesterol\)", FASTING, "Yes"),
    "Do I need to fast for HbA1c?": _row("HbA1c", FASTING, "No"),
    "Is fasting needed for a thyroid test?": _row("Thyroid profile", FASTING, "No"),
    "Do I have to fast before a kidney function test?":
        _row(r"Kidney function \(creatinine, urea\)", FASTING, "Usually no"),
    "Should I avoid alcohol before a liver test?": r"Avoid alcohol for 24 hours",
    "Which urine sample should I give?": r"[Ff]irst-morning",
    "When is the dengue NS1 test useful?": r"first few days of fever",
    "What HbA1c level means diabetes?": r"6\.5 or higher",
    "What fasting glucose is prediabetes?": r"100 to 125",
    "What is a normal fasting sugar?": r"Below 100",
    "What should my sugar be 2 hours after eating?": r"Below 180",
    "How often should HbA1c be checked?": r"every 3 to 6 months",
    "How often should a diabetic get an eye exam?":
        _row("Eye examination by an eye specialist", "How often", "Once a year"),
    "How often are kidney tests needed in diabetes?":
        _row(r"Kidney tests \(urine albumin and blood creatinine\)", "How often", "Once a year"),
    "What blood pressure is stage 2 hypertension?":
        _row("stage 2", r"Systolic \(mmHg\)", "140 or higher"),
    "BP 150/95 is that high": r"140 or higher|140/90",
    "Is 125/75 a normal blood pressure?": r"120 to 129",
    "What are the signs of a stroke?": r"drooping|weakness or numbness of the face",
    "What are the signs of a heart attack?": r"may spread to the arm",
    "How long is a seizure an emergency?": r"more than 5 minutes",
    "What can I eat for breakfast with diabetes?": r"[Tt]wo idlis",
    "What can I eat if I'm hungry at night?": r"cup of warm milk",
    "How much of my plate should be vegetables?": r"Half.{0,40}Non-starchy",
    "Are banana chips okay?": r"banana chips",
}


# (question as rewritten by the router, other wordings, pattern): one wording alone misses these
REWORDED = [
    ("what's the doctor's background?", ["doctor's qualifications", "doctor's work experience"], r"MBBS"),
    ("What should I bring to my first visit to Dr. Arjun Menon's clinic?",
     ["what all things should i bring"], r"Photo identification"),
]


def main() -> None:
    os.environ["CHROMA_PATH"] = tempfile.mkdtemp()  # must be set before importing vector_store

    from app.rag.chunker import chunk_pages
    from app.rag.document_extractor import extract_pages
    from app.rag.vector_store import save_chunks, search, search_wordings

    for path in sorted(DOCUMENTS.iterdir()):
        chunks = chunk_pages(extract_pages(path.read_bytes(), path.suffix.lower()))
        save_chunks(path.stem, "expert", path.name, "PUBLIC", chunks)

    all_found = True
    for title, questions in {"General": GENERAL, "Tables": TABLES}.items():
        found = first = 0
        for question, pattern in questions.items():
            texts = [" ".join(chunk["text"].split()) for chunk in search(question)]
            matches = [bool(re.search(pattern, text)) for text in texts]
            found += any(matches)
            first += matches[:1] == [True]
            if not any(matches):
                print(f"MISSED  {question}")
        print(f"{title}: found {found} of {len(questions)}, ranked first {first}")
        all_found = all_found and found / len(questions) >= LOWEST_FOUND

    for question, others, pattern in REWORDED:
        if not any(
            re.search(pattern, " ".join(chunk["text"].split()))
            for chunk in search_wordings(question, others)
        ):
            print(f"MISSED  {question} (with other wordings)")
            all_found = False

    if not all_found:
        sys.exit("\nSome answers were not found")
    print("\nAll checks passed")


if __name__ == "__main__":
    main()
