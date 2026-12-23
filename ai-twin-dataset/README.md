# AI Twin Dataset: Lakeview Family & Diabetes Clinic

Synthetic data for the AI Twin project. The expert is a fictional general physician and diabetologist, Dr. Arjun Menon, who runs a family clinic in Kochi, Kerala.

**Everything here is fictional.** The clinic, the doctor, the address, phone numbers, email addresses and website are invented for a software project. The health content follows general public guidance, but it is sample material and must not be used as medical advice. Have a doctor review it if it is shown outside the team.

## Contents

| Path | What it holds |
| --- | --- |
| `public/` | 15 public documents (8 DOCX, 6 PDF, 1 TXT), about 8,700 words in total |
| `manifest.csv` | One row per document: ID, file name, title, format, visibility, category, key topics and word count |
| `reference/00_Clinic_Fact_Sheet.md` | The single set of facts every document follows. Use it to write test questions and expected answers. Do not ingest it |

## How to use it

1. Upload the files in `public/` as **public** documents. The manifest records the intended visibility of each file.
2. Use the fact sheet to check answers. For example, the consultation hours, the cancellation window and the emergency numbers are the same in every document that mentions them.
3. The set is designed so that some answers need information from more than one document (for example, blood test preparation and report timing).

## Built-in test conditions

- **No fee amounts appear in any public document.** Documents only say that fees are shared by the front desk. A visitor who asks "how much is a consultation?" should be declined or forwarded.
- **Medical advice limits are stated.** The documents say that the clinic gives no diagnosis or personal advice without a consultation.
- **Mixed formats and layouts:** tables, numbered steps, question-and-answer lists, a plain text file and PDFs.
- **Some topics overlap on purpose** (for example, PUB-10, PUB-12 and PUB-13 all touch on diabetes care), which tests retrieval.

## Still to come

- The private document set (patient case notes, lab reports, fee structure, internal drafts, SOPs and others), written to overlap with these public topics.
- The test question set, with the expected outcome for each question.
