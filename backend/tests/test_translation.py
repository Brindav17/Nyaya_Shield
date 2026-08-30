"""Translation service tests. The MarianMT model itself is never loaded in
tests (no network, no torch download) — _translate_batch is mocked so the
tests cover the app's own logic: line/paragraph handling, disabled-mode and
failure fallback to the original English text.
"""
import services.translation_service as translation_service


def test_translate_text_returns_original_for_english(monkeypatch):
    called = {"n": 0}
    monkeypatch.setattr(translation_service, "_translate_batch", lambda *a, **k: called.update(n=1) or [])
    assert translation_service.translate_text("hello", "en") == "hello"
    assert called["n"] == 0


def test_translate_text_returns_original_when_disabled(monkeypatch):
    monkeypatch.setattr(translation_service, "TRANSLATION_ENABLED", False)
    assert translation_service.translate_text("hello", "hi") == "hello"


def test_translate_text_preserves_blank_lines(monkeypatch):
    def fake_batch(texts, model_name, target_token):
        assert model_name == translation_service.EN_HI_MODEL
        return [f"[hi]{t}" for t in texts]

    monkeypatch.setattr(translation_service, "_translate_batch", fake_batch)
    result = translation_service.translate_text("Line one.\n\nLine two.", "hi")
    assert result == "[hi]Line one.\n\n[hi]Line two."


def test_translate_text_splits_long_line_into_sentences(monkeypatch):
    # A single un-newlined paragraph (how chat/legal-qa answers are built)
    # must be split into per-sentence chunks before translating — MarianMT
    # quality drops sharply on long multi-sentence input.
    captured = {}

    def fake_batch(texts, model_name, target_token):
        captured["texts"] = texts
        return [f"[hi]{t}" for t in texts]

    monkeypatch.setattr(translation_service, "_translate_batch", fake_batch)
    result = translation_service.translate_text("First sentence. Second sentence! Third?", "hi")
    assert captured["texts"] == ["First sentence.", "Second sentence!", "Third?"]
    assert result == "[hi]First sentence. [hi]Second sentence! [hi]Third?"


def test_translate_text_uses_kannada_target_token(monkeypatch):
    captured = {}

    def fake_batch(texts, model_name, target_token):
        captured["model_name"] = model_name
        captured["target_token"] = target_token
        return texts

    monkeypatch.setattr(translation_service, "_translate_batch", fake_batch)
    translation_service.translate_text("hello", "kn")
    assert captured["model_name"] == translation_service.EN_KN_MODEL
    assert captured["target_token"] == ">>kan<<"


def test_translate_text_falls_back_to_original_on_failure(monkeypatch):
    def boom(*a, **k):
        raise RuntimeError("model unavailable")

    monkeypatch.setattr(translation_service, "_translate_batch", boom)
    assert translation_service.translate_text("hello world", "hi") == "hello world"


def test_translate_list_batches_items(monkeypatch):
    def fake_batch(texts, model_name, target_token):
        return [f"[kn]{t}" for t in texts]

    monkeypatch.setattr(translation_service, "_translate_batch", fake_batch)
    result = translation_service.translate_list(["a", "b"], "kn")
    assert result == ["[kn]a", "[kn]b"]


def test_translate_list_returns_original_on_failure(monkeypatch):
    def boom(*a, **k):
        raise RuntimeError("model unavailable")

    monkeypatch.setattr(translation_service, "_translate_batch", boom)
    assert translation_service.translate_list(["a", "b"], "hi") == ["a", "b"]
