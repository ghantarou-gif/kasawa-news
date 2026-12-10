import assert from "node:assert/strict";
import test from "node:test";
import { SHORT_BUFFER, SHORT_QUEUE, cardToPost, jstDay, nextShortCard, shortTopUpCount } from "./short-stock.ts";

const noon = new Date("2026-12-09T03:00:00.000Z");

test("a full unused shelf adds nothing", () => {
  assert.equal(shortTopUpCount({ unused: SHORT_BUFFER, addedToday: false, queueLeft: 3 }), 0);
  assert.equal(shortTopUpCount({ unused: 0, addedToday: true, queueLeft: 3 }), 0);
  assert.equal(shortTopUpCount({ unused: 2, addedToday: false, queueLeft: 0 }), 0);
  assert.equal(shortTopUpCount({ unused: 2, addedToday: false, queueLeft: 1 }), 1);
});

test("the first short card is the only one added on an empty day", () => {
  const card = nextShortCard([], noon);
  assert.equal(card?.id, SHORT_QUEUE[0].id);
  assert.equal(jstDay(noon), "2026-12-09");
});

test("the queue holds at least eight stories and a full shelf stops", () => {
  assert.ok(SHORT_QUEUE.length >= 16);
  assert.equal(SHORT_BUFFER, 16);
  for (const card of SHORT_QUEUE) {
    const post = cardToPost(card, noon);
    assert.match(post.text, /Different eyes/);
    assert.match(post.text, new RegExp(card.second.split("\n")[0].slice(0, 24).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
  const posts = SHORT_QUEUE.map((card, index) => ({
    id: card.id,
    shelf: "short",
    lane: "short",
    copiedAt: null,
    createdAt: new Date(Date.UTC(2026, 11, index + 1)).toISOString(),
  }));
  assert.equal(nextShortCard(posts, noon), null);
});

test("a card already stored is not inserted again the next day", () => {
  const first = SHORT_QUEUE[0];
  const card = nextShortCard(
    [
      {
        id: first.id,
        shelf: "short",
        lane: "short",
        copiedAt: "2026-12-08T00:00:00.000Z",
        createdAt: "2026-12-01T00:00:00.000Z",
      },
    ],
    noon,
  );
  assert.equal(card?.id, SHORT_QUEUE[1].id);
});

test("one card today blocks a second card the same Tokyo day", () => {
  const first = SHORT_QUEUE[0];
  assert.equal(
    nextShortCard(
      [
        {
          id: first.id,
          shelf: "short",
          lane: "short",
          copiedAt: null,
          createdAt: noon.toISOString(),
        },
      ],
      new Date("2026-12-09T12:00:00.000Z"),
    ),
    null,
  );
});
