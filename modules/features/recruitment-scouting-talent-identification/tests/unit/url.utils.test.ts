import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isAllowedVideoUrl, videoUrlError } from "../../utils/url.utils.ts";

describe("videoUrlError", () => {
  it("accepts HTTPS URLs on approved provider domains", () => {
    assert.equal(videoUrlError("https://drive.google.com/file/d/abc/view"), null);
    assert.equal(videoUrlError("https://www.youtube.com/watch?v=x"), null);
    assert.equal(videoUrlError("https://player.vimeo.com/video/123"), null);
    assert.equal(isAllowedVideoUrl("https://youtu.be/abc"), true);
  });

  it("rejects non-HTTPS schemes", () => {
    assert.match(videoUrlError("http://drive.google.com/x")!, /HTTPS/);
    assert.match(videoUrlError("javascript:alert(1)")!, /HTTPS|valid URL/);
    assert.match(videoUrlError("data:text/html;base64,xxx")!, /HTTPS|valid URL/);
    assert.match(videoUrlError("ftp://example.com/v.mp4")!, /HTTPS/);
  });

  it("rejects localhost and private-network addresses", () => {
    assert.match(videoUrlError("https://localhost/video")!, /local or private/);
    assert.match(videoUrlError("https://127.0.0.1/video")!, /local or private/);
    assert.match(videoUrlError("https://192.168.1.10/video")!, /local or private/);
    assert.match(videoUrlError("https://10.0.0.5/video")!, /local or private/);
    assert.match(videoUrlError("https://[::1]/video")!, /local or private/);
  });

  it("rejects unapproved public hosts", () => {
    assert.match(videoUrlError("https://evil.example.com/video")!, /not an approved/);
    // Subdomain spoofing is not allowed either.
    assert.match(videoUrlError("https://drive.google.com.evil.com/x")!, /not an approved/);
  });

  it("rejects malformed URLs", () => {
    assert.match(videoUrlError("not a url")!, /not a valid URL/);
  });
});
