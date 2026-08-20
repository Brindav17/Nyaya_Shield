def test_chat_classifies_ambiguous_followup_using_conversation_context(app_client):
    first = app_client.post(
        "/api/chat",
        json={"message": "my coworker is sexually assaulting me and threatens to get me fired if I complain"},
    )
    assert first.status_code == 200
    assert first.json()["category"] == "assault"
    session_id = first.json()["session_id"]

    # On its own, this has no keyword signal at all.
    followup = app_client.post(
        "/api/chat", json={"session_id": session_id, "message": "but can they fire me?"}
    )
    assert followup.status_code == 200
    assert followup.json()["category"] != "general"


def test_chat_does_not_drag_a_genuine_topic_change_back_to_prior_context(app_client):
    first = app_client.post("/api/chat", json={"message": "my husband hit me again last night"})
    assert first.json()["category"] == "domestic"
    session_id = first.json()["session_id"]

    # A message with its own clear, different signal should classify on
    # its own merits, not get stuck on the earlier topic.
    second = app_client.post(
        "/api/chat",
        json={"session_id": session_id, "message": "someone hacked my account and shared my morphed photo online"},
    )
    assert second.json()["category"] == "cyber"
