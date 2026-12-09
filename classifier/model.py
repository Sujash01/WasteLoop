"""A small versioned text classifier trained on WasteLoop category examples."""
from collections import Counter
from math import exp, log
import re

VERSION = "1.0.0"
EXAMPLES = {
    "Plastic Waste": ["plastic bottle", "polythene bag", "plastic wrapping film", "plastic container packaging", "PET bottle cap"],
    "Paper Waste": ["old newspaper", "paper notebook pages", "cardboard box", "magazine paper", "paper envelope carton"],
    "Metal Waste": ["aluminium soda can", "steel tin", "copper pipe", "iron scrap", "metal foil and wire"],
    "Wet Waste": ["banana peel", "food leftovers", "vegetable scraps", "fruit compost", "tea leaves coffee grounds"],
    "Dry Waste": ["broken glass jar", "old clothes fabric", "textile cloth", "wooden scraps", "glass bottle and ceramics"],
    "E-Waste": ["broken mobile phone", "old computer keyboard", "electronic charger cable", "laptop circuit board", "monitor and earbuds"],
    "Hazardous Waste": ["paint thinner solvent", "chemical pesticide", "leaking battery", "expired medication", "bleach and fluorescent bulb"],
}


def tokens(text):
    return re.findall(r"[a-z0-9]+", text.lower())


MODEL = {label: Counter(tokens(" ".join(examples))) for label, examples in EXAMPLES.items()}
VOCABULARY = set().union(*(set(counts) for counts in MODEL.values()))


def predict(text):
    known = [token for token in tokens(text) if token in VOCABULARY]
    if not known:
        return {"category": None, "confidence": 0.0, "modelVersion": VERSION}

    scores = {}
    for label, counts in MODEL.items():
        denominator = counts.total() + len(VOCABULARY)
        scores[label] = sum(log((counts[word] + 1) / denominator) for word in known)
    best = max(scores, key=scores.get)
    confidence = 1 / sum(exp(score - scores[best]) for score in scores.values())
    return {
        "category": best if confidence >= 0.4 else None,
        "confidence": round(confidence, 3),
        "modelVersion": VERSION,
    }
