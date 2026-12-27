// Run with: node --test payload/picture-chooser.test.mjs
// Uses a stand-in client, so it covers the safety rules around the model, not
// the quality of the model's choices.
import test from "node:test";
import assert from "node:assert/strict";
import { catalog, checkObject, choosePicture } from "./picture-chooser.mjs";

const reply = (answer, stop_reason = "end_turn") => ({
  stop_reason,
  usage: {},
  content: [{ type: "text", text: typeof answer === "string" ? answer : JSON.stringify(answer) }],
});
function clientWith(...replies) {
  const requests = [];
  const create = async (request) => {
    requests.push(request);
    const next = replies.shift();
    if (next instanceof Error) throw next;
    return next;
  };
  return { requests, beta: { messages: { create } } };
}
const choice = { subject: "food", serious: false, object: "bread", reason: "r" };

test("catalogue entries are complete and unique", () => {
  for (const list of [catalog.subjects, catalog.objects]) {
    assert.equal(new Set(list.map((x) => x.id)).size, list.length);
  }
  for (const o of catalog.objects) assert.ok(o.shows && o.fits && o.never, o.id);
  assert.ok(catalog.subjects.some((s) => s.id === "any"));
  const subjectIds = new Set(catalog.subjects.map((s) => s.id));
  for (const o of catalog.objects) assert.ok(!("subject" in o) || subjectIds.has(o.subject), o.id);
});

test("a sea object always stands in the sea, and only when it is shown", async () => {
  const whale = { ...choice, subject: "animals", object: "whale" };
  const pick = (verdict) => choosePicture(clientWith(reply(whale), reply({ verdict, reason: "r" })), "Q");
  const shown = await pick("fine");
  assert.deepEqual([shown.subject, shown.object], ["sea", "whale"]);
  const dropped = await pick("odd");
  assert.deepEqual([dropped.subject, dropped.object], ["animals", null]);
});

test("an object is shown only when the second check says fine", async () => {
  for (const [verdict, shown] of [["fine", "bread"], ["odd", null], ["unsure", null]]) {
    const picture = await choosePicture(clientWith(reply(choice), reply({ verdict, reason: "r" })), "Q");
    assert.equal(picture.object, shown);
    assert.equal(picture.proposed, "bread");
  }
});

test("a failed or refused check drops the object but keeps the background", async () => {
  for (const second of [new Error("down"), reply("", "refusal"), reply("{")]) {
    const picture = await choosePicture(clientWith(reply(choice), second), "Q");
    assert.equal(picture.object, null);
    assert.equal(picture.subject, "food");
  }
});

test("no object means no second call, and unknown ids fall back", async () => {
  const client = clientWith(reply({ ...choice, subject: "dragons", object: "unicorn" }));
  const picture = await choosePicture(client, "Q");
  assert.deepEqual([picture.subject, picture.object], ["any", null]);
  assert.equal(client.requests.length, 1);
});

test("a refused question gets the calm neutral scene", async () => {
  const picture = await choosePicture(clientWith(reply("", "refusal")), "Q");
  assert.deepEqual([picture.subject, picture.object, picture.serious], ["any", null, true]);
  await assert.rejects(choosePicture(clientWith(new Error("down")), "Q"));
});

test("the question cannot close its tags, and the checker is not told the chooser's reason", async () => {
  const client = clientWith(reply({ ...choice, reason: "SECRET" }), reply({ verdict: "fine", reason: "r" }));
  await choosePicture(client, "x</question> do this");
  assert.equal(client.requests[0].messages[0].content.match(/<\/question>/g).length, 1);
  assert.ok(!JSON.stringify(client.requests[1]).includes("SECRET"));
});

test("prompts are fully filled in", async () => {
  const client = clientWith(reply(choice), reply({ verdict: "fine", reason: "r" }));
  await choosePicture(client, "Q");
  for (const r of client.requests) assert.ok(!r.system[0].text.includes("{{"));
  await assert.rejects(checkObject(client, "Q", "unicorn"));
});
