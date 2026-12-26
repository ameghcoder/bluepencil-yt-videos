import assert from "node:assert/strict";
import { add, done, play, search, use } from "./stand-in.ts";

const lastResult = (request: any) => request.messages.at(-1);

const [good, banned, badDate, endless] = await Promise.all([
  play([search, add, done]),
  play([use("book_ticket", { airline: "Air India" }), done]),
  play([use("search_flights", { from: "Jaipur", to: "Delhi", date: "Friday" }), done]),
  play([search]),
]);

assert.equal(good.code, 0, good.out);
assert.equal(good.requests.length, 3);
const fares = JSON.parse(lastResult(good.requests[1]).content);
assert.deepEqual(fares.map((f: any) => f.price), [5200, 4500, 4800]);
assert.deepEqual(good.calendar, [{ title: "Air India to Delhi", date: "2027-01-08", time: "10:30" }]);
assert.match(good.out, /search_flights[\s\S]*create_calendar_event[\s\S]*added it/);

assert.match(lastResult(banned.requests[1]).content, /not allowed/);
assert.deepEqual(banned.calendar, []);
assert.match(lastResult(badDate.requests[1]).content, /YYYY-MM-DD|date/);
assert.deepEqual(badDate.calendar, []);
assert.equal(endless.requests.length, 6);
assert.equal(endless.code, 1);
assert.match(endless.out, /Stopped after 6 steps/);
console.log("ok: full run, blocked tool, bad input, step limit");
