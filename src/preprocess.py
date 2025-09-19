import re

def clean_text(text: str) -> str:
    if not isinstance(text, str):
        return ""
    text = re.sub(r"\s+", " ", text)  # remove multiple spaces
    text = re.sub(r"http\S+", "", text)  # remove URLs
    return text.strip()
