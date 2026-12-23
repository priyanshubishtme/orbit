import assert from "node:assert/strict";
import { youtubeId } from "./youtube.js";
const id = "abcDEF123_-";
assert.equal(youtubeId(id), id);
assert.equal(youtubeId("https://www.youtube.com/watch?v=abcDEF123_-&t=45"), id);
assert.equal(youtubeId("https://youtu.be/abcDEF123_-?t=45"), id);
assert.equal(youtubeId("https://m.youtube.com/shorts/abcDEF123_-"), id);
assert.equal(
  youtubeId("https://www.youtube-nocookie.com/embed/abcDEF123_-"),
  id,
);
assert.equal(
  youtubeId("https://youtube.com.evil.test/watch?v=abcDEF123_-"),
  null,
);
assert.equal(
  youtubeId("https://youtube.com@evil.test/watch?v=abcDEF123_-"),
  null,
);
assert.equal(youtubeId("http://youtu.be/abcDEF123_-"), null);
assert.equal(youtubeId("https://youtu.be/abcDEF123_-/extra"), null);
assert.equal(youtubeId(null), null);
assert.equal(youtubeId("https://www.youtube.com/watch?v=too-short"), null);
