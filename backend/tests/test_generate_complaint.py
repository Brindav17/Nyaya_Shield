import services.ai_service as ai_service


def test_generate_complaint_falls_back_to_template_when_key_missing(monkeypatch):
    monkeypatch.setattr(ai_service, "GROQ_API_KEY", "")
    monkeypatch.setattr(ai_service, "OPENAI_API_KEY", "")
    structured, generated_by = ai_service.generate_complaint(
        {"category": "domestic", "victimName": "Test", "description": "It happened at home."}
    )
    assert generated_by == "template"
    assert structured["full_text"]
    assert structured["category"] == "domestic"


def test_build_complaint_prompt_always_drafts_in_english():
    # Drafting always happens in English; a requested language is applied
    # afterwards via MarianMT translation in generate_complaint().
    system_prompt, _ = ai_service._build_complaint_prompt(
        {"category": "domestic", "description": "x", "language": "hi"}
    )
    assert "Write in English" in system_prompt


def test_generate_complaint_translates_result_when_language_requested(monkeypatch):
    monkeypatch.setattr(ai_service, "GROQ_API_KEY", "")
    monkeypatch.setattr(ai_service, "OPENAI_API_KEY", "")

    captured = {}

    def fake_translate_text(text, target_lang):
        captured.setdefault("text_calls", []).append((text, target_lang))
        return f"[{target_lang}] {text}"

    def fake_translate_list(items, target_lang):
        captured["list_call"] = (items, target_lang)
        return [f"[{target_lang}] {i}" for i in items]

    monkeypatch.setattr(ai_service, "translate_text", fake_translate_text)
    monkeypatch.setattr(ai_service, "translate_list", fake_translate_list)

    structured, generated_by = ai_service.generate_complaint(
        {"category": "domestic", "victimName": "Test", "description": "It happened at home.", "language": "kn"}
    )
    assert generated_by == "template"
    assert structured["full_text"].startswith("[kn] ")
    assert structured["title"].startswith("[kn] ")
    assert all(target == "kn" for _, target in captured["text_calls"])


def test_generate_complaint_endpoint_passes_language_through(app_client, monkeypatch):
    import services.ai_service as ai_service_module

    captured = {}

    def fake_generate(data):
        captured.update(data)
        return {
            "title": "x", "category": data.get("category", "general"), "applicable_laws": [],
            "authority": "x", "facts": [], "prayer": "x", "full_text": "x",
        }, "groq"

    monkeypatch.setattr("routes.generate_complaint.generate_complaint", fake_generate)

    chat_resp = app_client.post("/api/chat", json={"message": "my husband hit me and I am scared"})
    session_id = chat_resp.json()["session_id"]

    app_client.post("/api/generate-complaint", json={"session_id": session_id, "language": "kn"})
    assert captured["language"] == "kn"


def test_generate_complaint_falls_back_when_openai_call_raises(monkeypatch):
    monkeypatch.setattr(ai_service, "GROQ_API_KEY", "")
    monkeypatch.setattr(ai_service, "OPENAI_API_KEY", "sk-fake-key-for-test")

    def _boom(data):
        raise RuntimeError("simulated OpenAI outage")

    monkeypatch.setattr(ai_service, "_openai_generate", _boom)

    structured, generated_by = ai_service.generate_complaint(
        {"category": "cyber", "victimName": "Test", "description": "Someone hacked my account."}
    )
    assert generated_by == "template"
    assert structured["full_text"]


def test_generate_complaint_prefers_groq_when_configured(monkeypatch):
    monkeypatch.setattr(ai_service, "GROQ_API_KEY", "gsk-fake-key-for-test")

    fake_structured = {
        "title": "x", "category": "cyber", "applicable_laws": [], "authority": "x",
        "facts": [], "prayer": "x", "full_text": "generated via groq",
    }
    monkeypatch.setattr(ai_service, "_groq_generate", lambda data: fake_structured)

    structured, generated_by = ai_service.generate_complaint(
        {"category": "cyber", "victimName": "Test", "description": "Someone hacked my account."}
    )
    assert generated_by == "groq"
    assert structured["full_text"] == "generated via groq"


def test_generate_complaint_falls_back_to_openai_when_groq_fails(monkeypatch):
    monkeypatch.setattr(ai_service, "GROQ_API_KEY", "gsk-fake-key-for-test")
    monkeypatch.setattr(ai_service, "OPENAI_API_KEY", "sk-fake-key-for-test")

    monkeypatch.setattr(ai_service, "_groq_generate", lambda data: (_ for _ in ()).throw(RuntimeError("groq down")))

    fake_structured = {
        "title": "x", "category": "cyber", "applicable_laws": [], "authority": "x",
        "facts": [], "prayer": "x", "full_text": "generated via openai",
    }
    monkeypatch.setattr(ai_service, "_openai_generate", lambda data: fake_structured)

    structured, generated_by = ai_service.generate_complaint(
        {"category": "cyber", "victimName": "Test", "description": "Someone hacked my account."}
    )
    assert generated_by == "openai"
    assert structured["full_text"] == "generated via openai"


def test_generate_complaint_endpoint_end_to_end_fallback(app_client, monkeypatch):
    import services.ai_service as ai_service_module

    monkeypatch.setattr(ai_service_module, "GROQ_API_KEY", "")
    monkeypatch.setattr(ai_service_module, "OPENAI_API_KEY", "")

    chat_resp = app_client.post(
        "/api/chat", json={"message": "My husband hit me and I am scared to go home"}
    )
    assert chat_resp.status_code == 200
    session_id = chat_resp.json()["session_id"]
    assert chat_resp.json()["category"] == "domestic"

    complaint_resp = app_client.post(
        "/api/generate-complaint", json={"session_id": session_id}
    )
    assert complaint_resp.status_code == 200
    body = complaint_resp.json()
    assert body["generated_by"] == "template"
    assert body["category"] == "domestic"
    assert body["structured_text"]
    assert "not legal advice" in body["disclaimer"].lower()

    fetch_resp = app_client.get(f"/api/complaints/{body['id']}")
    assert fetch_resp.status_code == 200
    assert fetch_resp.json()["structured_text"] == body["structured_text"]
