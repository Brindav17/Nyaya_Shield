import hashlib


def test_upload_evidence_hash_matches_local_sha256(app_client):
    content = b"this is a fake screenshot of harassing messages, used only for testing"
    expected_hash = hashlib.sha256(content).hexdigest()

    resp = app_client.post(
        "/api/upload-evidence",
        files={"file": ("evidence.png", content, "image/png")},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["hash"] == expected_hash
    assert body["size"] == len(content)
    assert body["filename"] == "evidence.png"
    assert "uploaded_at" in body


def test_upload_evidence_rejects_disallowed_extension(app_client):
    resp = app_client.post(
        "/api/upload-evidence",
        files={"file": ("malware.exe", b"MZ\x00\x00fake-exe-bytes", "application/x-msdownload")},
    )
    assert resp.status_code == 400


def test_upload_evidence_rejects_oversized_file(app_client, monkeypatch):
    import routes.evidence as evidence_routes

    monkeypatch.setattr(evidence_routes, "_MAX_BYTES", 10)  # 10 bytes for this test
    resp = app_client.post(
        "/api/upload-evidence",
        files={"file": ("big.png", b"0123456789ABCDEF", "image/png")},
    )
    assert resp.status_code == 413
