"""English -> Hindi / Kannada translation via MarianMT (Helsinki-NLP opus-mt).

Runs entirely locally through HuggingFace `transformers` — no API key, no
quota. Models download from the HuggingFace Hub the first time they're
used and are cached locally (~/.cache/huggingface) after that.

This is applied as a post-processing step on top of English text the app
already produces — LLM answers, AI-drafted complaints, and static
fallback/template content — rather than asking each generator to write in
the target language itself, so translation quality and behavior are
consistent no matter which path produced the English original.

Every failure mode here (model not downloaded yet, no network on first
use, out of memory, unsupported language code, translation disabled)
returns the original English text unchanged rather than raising —
translation is a best-effort enhancement, never a hard dependency for the
app to work.
"""
import logging
import re
from functools import lru_cache
from typing import List, Optional

from app.config import TRANSLATION_ENABLED, EN_HI_MODEL, EN_KN_MODEL

logger = logging.getLogger("nyaya_shield.translation")

_MODEL_FOR_LANG = {"hi": EN_HI_MODEL, "kn": EN_KN_MODEL}
# opus-mt-en-dra is a multi-target Dravidian model; the target language is
# selected by prepending this token to each source sentence. opus-mt-en-hi
# is a dedicated single-target model and needs no such token.
_TARGET_TOKEN = {"kn": ">>kan<<"}

# MarianMT quality (and opus-mt-en-dra's own generation length) drops
# sharply on long multi-sentence input — a whole paragraph fed in as one
# unit comes back garbled or truncated. Most of this app's text (chat
# replies, legal-qa answers) is a single un-newlined paragraph, so lines
# are further split into sentences before translating.
_SENTENCE_SPLIT_RE = re.compile(r"(?<=[.!?])\s+")


@lru_cache(maxsize=None)
def _load(model_name: str):
    from transformers import MarianMTModel, MarianTokenizer
    tokenizer = MarianTokenizer.from_pretrained(model_name)
    model = MarianMTModel.from_pretrained(model_name)
    return tokenizer, model


def _translate_batch(texts: List[str], model_name: str, target_token: Optional[str]) -> List[str]:
    tokenizer, model = _load(model_name)
    src = [f"{target_token} {text}" if target_token else text for text in texts]
    batch = tokenizer(src, return_tensors="pt", padding=True, truncation=True, max_length=512)
    # Plain greedy decoding was observed to stop generation early on longer
    # sentences containing an acronym-in-parentheses (e.g. "... National
    # Legal Services Authority (NALSA), and file through the appropriate
    # police station or government portal." came back cut off mid-word).
    # Beam search with a length_penalty that rewards longer sequences fixes
    # it without forcing an exact min_length that would pad out short
    # sentences batched alongside a long one.
    generated = model.generate(**batch, max_length=512, num_beams=4, length_penalty=2.0)
    return [tokenizer.decode(t, skip_special_tokens=True).strip() for t in generated]


def translate_text(text: str, target_lang: str) -> str:
    """Translates English `text` into `target_lang` ("hi" | "kn"). Blank
    lines and line breaks (e.g. a complaint letter's paragraphs) are
    preserved; each line is further split into sentences before
    translating, batched together in one model call, then rejoined —
    keeps translation quality up on long paragraphs. Returns `text`
    unchanged for "en", an unsupported language code, disabled
    translation, or any translation failure."""
    if not text or not text.strip() or target_lang == "en" or not TRANSLATION_ENABLED:
        return text
    model_name = _MODEL_FOR_LANG.get(target_lang)
    if not model_name:
        return text
    try:
        lines = text.splitlines()
        flat_sentences: List[str] = []
        line_spans = []  # (line_index, start_in_flat, sentence_count)
        for i, line in enumerate(lines):
            if not line.strip():
                continue
            sentences = [s for s in _SENTENCE_SPLIT_RE.split(line.strip()) if s.strip()]
            if not sentences:
                continue
            line_spans.append((i, len(flat_sentences), len(sentences)))
            flat_sentences.extend(sentences)
        if not flat_sentences:
            return text
        translated = _translate_batch(flat_sentences, model_name, _TARGET_TOKEN.get(target_lang))
        out = list(lines)
        for i, start, count in line_spans:
            out[i] = " ".join(translated[start:start + count])
        return "\n".join(out)
    except Exception as e:
        logger.warning("Translation to %s failed (%s), returning original English text", target_lang, type(e).__name__)
        return text


def translate_list(items: List[str], target_lang: str) -> List[str]:
    """Same as translate_text but for a list of independent strings (e.g.
    a complaint's numbered facts), translated together in one batch."""
    if not items or target_lang == "en" or not TRANSLATION_ENABLED:
        return items
    model_name = _MODEL_FOR_LANG.get(target_lang)
    if not model_name:
        return items
    try:
        return _translate_batch(items, model_name, _TARGET_TOKEN.get(target_lang))
    except Exception as e:
        logger.warning("Translation to %s failed (%s), returning original English text", target_lang, type(e).__name__)
        return items
