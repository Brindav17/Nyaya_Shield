"""RAG legal Q&A tests. The success path is mocked (never hits the real
Groq/OpenAI API or downloads embeddings in tests); the failure/fallback
paths are the safety-critical ones and are tested directly against the
real code paths.
"""
import services.rag_service as rag_service


def test_answer_with_rag_falls_back_when_no_chat_provider_configured(monkeypatch):
    monkeypatch.setattr(rag_service, "GROQ_API_KEY", "")
    monkeypatch.setattr(rag_service, "OPENAI_API_KEY", "")
    monkeypatch.setattr(
        rag_service,
        "_retrieve",
        lambda q, k: [({"id": "x", "title": "x", "text": "x", "source_url": None, "source_label": "x"}, 0.9)],
    )
    result = rag_service.answer_with_rag("what does POSH act say")
    assert result.success is False


def test_answer_with_rag_falls_back_when_index_empty(monkeypatch):
    monkeypatch.setattr(rag_service, "_load_index", lambda: [])
    result = rag_service.answer_with_rag("what does POSH act say")
    assert result.success is False


def test_answer_with_rag_falls_back_on_low_similarity(monkeypatch):
    def fake_retrieve(query, k):
        return [({"id": "x", "title": "x", "text": "x", "source_url": None, "source_label": "x"}, 0.01)]

    monkeypatch.setattr(rag_service, "_retrieve", fake_retrieve)
    result = rag_service.answer_with_rag("completely unrelated question about pizza")
    assert result.success is False


def test_answer_with_rag_falls_back_when_generation_raises(monkeypatch):
    def fake_retrieve(query, k):
        return [({"id": "x", "title": "POSH Act", "text": "...", "source_url": "https://example.com", "source_label": "x"}, 0.9)]

    monkeypatch.setattr(rag_service, "_retrieve", fake_retrieve)
    monkeypatch.setattr(rag_service, "GROQ_API_KEY", "gsk-fake-key-for-test")

    def boom(*args, **kwargs):
        raise RuntimeError("simulated provider failure")

    monkeypatch.setattr(rag_service, "_chat_client_and_model", boom)

    result = rag_service.answer_with_rag("what does POSH act say")
    assert result.success is False


def test_answer_with_rag_success_with_mocked_groq(monkeypatch):
    fake_doc = {
        "id": "legal_section:posh",
        "title": "POSH Act 2013 — Prevention of Sexual Harassment at Workplace",
        "text": "Every organisation with 10+ employees must have an ICC.",
        "source_url": "https://www.indiacode.nic.in/handle/123456789/2104",
        "source_label": "Sexual Harassment of Women at Workplace Act, 2013 — India Code",
    }

    def fake_retrieve(query, k):
        return [(fake_doc, 0.87)]

    monkeypatch.setattr(rag_service, "_retrieve", fake_retrieve)

    class FakeMessage:
        content = "Based on [1], the POSH Act requires an Internal Committee. This is informational, not legal advice."

    class FakeChoice:
        message = FakeMessage()

    class FakeCompletion:
        choices = [FakeChoice()]

    captured_kwargs = {}

    class FakeCompletions:
        def create(self, **kwargs):
            captured_kwargs.update(kwargs)
            return FakeCompletion()

    class FakeChat:
        completions = FakeCompletions()

    class FakeClient:
        pass

    fake_client = FakeClient()
    fake_client.chat = FakeChat()

    monkeypatch.setattr(rag_service, "_chat_client_and_model", lambda: (fake_client, "openai/gpt-oss-20b", "groq"))

    result = rag_service.answer_with_rag("what does POSH act say about my workplace situation")
    assert result.success is True
    assert result.provider == "groq"
    assert "POSH" in result.answer
    assert len(result.sources) == 1
    # Default language (en) shouldn't force a translation instruction that
    # would look silly for English.
    assert "Write your entire answer in English" in captured_kwargs["messages"][0]["content"]


def test_answer_with_rag_tells_the_model_which_language_to_answer_in(monkeypatch):
    fake_doc = {
        "id": "x", "title": "x", "text": "x",
        "source_url": "https://example.com", "source_label": "x",
    }
    monkeypatch.setattr(rag_service, "_retrieve", lambda q, k: [(fake_doc, 0.9)])

    captured_kwargs = {}

    class FakeMessage:
        content = "answer"

    class FakeChoice:
        message = FakeMessage()

    class FakeCompletion:
        choices = [FakeChoice()]

    class FakeCompletions:
        def create(self, **kwargs):
            captured_kwargs.update(kwargs)
            return FakeCompletion()

    class FakeChat:
        completions = FakeCompletions()

    fake_client = type("C", (), {})()
    fake_client.chat = FakeChat()
    monkeypatch.setattr(rag_service, "_chat_client_and_model", lambda: (fake_client, "m", "groq"))

    rag_service.answer_with_rag("what does POSH act say", language="hi")
    system_prompt = captured_kwargs["messages"][0]["content"]
    assert "Hindi" in system_prompt
    assert "language code: hi" in system_prompt


def test_legal_qa_endpoint_falls_back_gracefully_when_rag_unavailable(app_client, monkeypatch):
    # Real-world current state: no chat provider configured — every
    # /api/legal-qa call should still return a sensible, sourced answer.
    import services.rag_service as rs
    monkeypatch.setattr(rs, "GROQ_API_KEY", "")
    monkeypatch.setattr(rs, "OPENAI_API_KEY", "")

    resp = app_client.post("/api/legal-qa", json={"question": "what does the POSH Act say"})
    assert resp.status_code == 200
    body = resp.json()
    assert body["mode"] == "fallback"
    assert body["answer"]
    assert "legal advice" in body["disclaimer"].lower()
