"""Find passages that share words with a question, with BM25 ranking.

This helps with exact words such as "UPI" or a medicine name, which embeddings can miss.
"""
import math
import re
from collections import Counter

# common BM25 values: how much repeating a word helps, and how much long passages are held back
REPEAT = 1.5
LENGTH = 0.75

IGNORED = set(
    "a an the is are was be been am do does did i my me you your we our it its of to in on at for "
    "and or if can could should will would what when where who how which that this with as by "
    "from have has had there not no im s t u".split()
)


class KeywordIndex:
    def __init__(self, passages: dict[str, str]):
        """passages: {id: text}"""
        self.found_in: dict[str, list[tuple[str, int]]] = {}  # word -> passages that have it
        self.lengths = {}
        for passage_id, text in passages.items():
            words = Counter(_words(text))
            self.lengths[passage_id] = sum(words.values())
            for word, count in words.items():
                self.found_in.setdefault(word, []).append((passage_id, count))
        self.average_length = sum(self.lengths.values()) / max(len(self.lengths), 1)

    def search(self, question: str, limit: int) -> list[str]:
        """Return the ids of the best matches, best first. Empty if no word matches."""
        scores = Counter()
        for word in set(_words(question)):
            passages = self.found_in.get(word, [])
            # a word that few passages have says more about them
            rarity = math.log(1 + (len(self.lengths) - len(passages) + 0.5) / (len(passages) + 0.5))
            for passage_id, count in passages:
                length = self.lengths[passage_id] / self.average_length
                scores[passage_id] += (
                    rarity * count * (REPEAT + 1)
                    / (count + REPEAT * (1 - LENGTH + LENGTH * length))
                )
        return [passage_id for passage_id, _ in scores.most_common(limit)]


def _words(text: str) -> list[str]:
    words = [word for word in re.findall(r"[a-z0-9]+", text.lower()) if word not in IGNORED]
    # a simple plural rule, so "tablets" also finds "tablet"
    return [
        word[:-1] if len(word) > 3 and word.endswith("s") and not word.endswith("ss") else word
        for word in words
    ]
