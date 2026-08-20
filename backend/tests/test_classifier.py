from logic.classifier import classify, classify_legal_section, get_guidance, source_for_law, CATEGORIES

SAMPLES = {
    "dowry": "My in-laws keep demanding dowry and gold from my family after the marriage",
    "domestic": "My husband hit me again last night and I am scared to go home",
    "cyber": "Someone hacked my account and is sharing my morphed photo online",
    "stalking": "A man keeps following me home every day and it feels like stalking",
    "workplace": "My boss keeps harassing me at the office in front of everyone",
    "blackmail": "He is threatening me and demanding money or he'll leak my photos",
    "assault": "I was assaulted and someone touched me in a wrong way on the bus",
}


def test_classify_returns_expected_category_for_each_sample():
    for expected_category, text in SAMPLES.items():
        category, confidence = classify(text)
        assert category == expected_category, f"{text!r} -> {category}, expected {expected_category}"
        assert 0.0 <= confidence <= 1.0


def test_classify_falls_back_to_general_for_unrelated_text():
    category, confidence = classify("What time does the library close today?")
    assert category == "general"
    assert confidence < 0.5


def test_classify_handles_empty_string():
    category, confidence = classify("")
    assert category == "general"


def test_get_guidance_returns_laws_and_steps_for_every_category():
    for category in CATEGORIES:
        guidance = get_guidance(category)
        assert guidance["category"] == category
        assert guidance["applicable_laws"]
        assert isinstance(guidance["steps"], list)


def test_get_guidance_unknown_category_falls_back_to_general():
    guidance = get_guidance("not-a-real-category")
    assert guidance["category"] == "general"


def test_get_guidance_law_sources_are_all_https_and_verified():
    for category in CATEGORIES:
        for src in get_guidance(category)["law_sources"]:
            assert src["url"].startswith("https://")
            assert src["law"]
            assert src["label"]


def test_source_for_law_returns_none_for_unknown_law():
    assert source_for_law("Some Made Up Act 1999") is None


def test_source_for_law_matches_known_acts():
    assert source_for_law("PWDVA 2005")["url"].startswith("https://www.indiacode.nic.in")
    assert source_for_law("Section 498A IPC")["url"].startswith("https://www.indiacode.nic.in")
    assert source_for_law("POSH Act 2013") is not None


def test_classify_legal_section_detects_posh():
    assert classify_legal_section("whats the POSH Act say according to my situation") == "posh"
    assert classify_legal_section("what does POSH act do") == "posh"


def test_classify_legal_section_detects_named_sections():
    assert classify_legal_section("what is section 498a") == "498a"
    assert classify_legal_section("explain section 354d stalking") == "354d"
    assert classify_legal_section("I need free legal aid") == "nalsa"


def test_classify_legal_section_returns_none_for_narrative_text():
    assert classify_legal_section("my husband hit me last night") is None


def test_classify_tolerates_a_realistic_typo():
    # Reproduces a real user report: "asssaulting" (extra 's') broke the
    # exact "assault" keyword match and the message fell through to "general".
    msg = (
        "my coworker is sexually asssaulting me and threatens to get me fired "
        "if i complain of it to my boss, since my boss and him are close friends. "
        "is it safe for me to file a compaint?"
    )
    category, _ = classify(msg)
    assert category == "assault"


def test_classify_fuzzy_matching_does_not_false_positive_on_unrelated_text():
    category, confidence = classify("I need to buy groceries and pick up my kids from school")
    assert category == "general"
    assert confidence < 0.5


def test_workplace_guidance_covers_retaliation():
    guidance = get_guidance("workplace")
    combined = " ".join(guidance["steps"]).lower()
    assert "retaliation" in combined or "fired" in combined
