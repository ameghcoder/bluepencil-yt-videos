// Runs the real agent against a stand-in for the model, so it costs nothing and needs no key.
// It works on copies of the data files.
import { execFile } from "node:child_process";
import { copyFile, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

export const use = (name: string, input: unknown) => ({
  finish_reason: "tool_calls",
  message: { role: "assistant", content: null, tool_calls: [{ id: `call_${name}`, type: "function", function: { name, arguments: JSON.stringify(input) } }] },
});
export const done = { finish_reason: "stop", message: { role: "assistant", content: "I found an Air India flight for ₹4,500 and added it to your calendar." } };
export const search = use("search_flights", { from: "Jaipur", to: "Delhi", date: "2027-01-08" });
export const add = use("create_calendar_event", { title: "Air India to Delhi", date: "2027-01-08", time: "10:30" });

export async function play(replies: object[]) {
  const cwd = await mkdtemp(join(tmpdir(), "agent-"));
  await copyFile("flights.json", join(cwd, "flights.json"));
  await writeFile(join(cwd, "calendar.json"), "[]");
  const requests: any[] = [];
  const server = createServer(async (req, res) => {
    let body = "";
    for await (const part of req) body += part;
    requests.push(JSON.parse(body));
    res.setHeader("content-type", "application/json");
    const reply = replies[Math.min(requests.length, replies.length) - 1];
    res.end(JSON.stringify({ id: "chat_1", object: "chat.completion", created: 0, model: "stand-in", choices: [{ index: 0, ...reply }] }));
  }).listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  const { port } = server.address() as { port: number };
  const run = await new Promise<{ code: number; out: string }>((r) =>
    execFile(process.execPath, [resolve("src/agent.ts")], {
      cwd, env: { ...process.env, OPENAI_BASE_URL: `http://127.0.0.1:${port}/v1`, OPENAI_API_KEY: "stand-in" },
    }, (error, out, err) => r({ code: error ? 1 : 0, out: out + err })));
  server.close();
  return { ...run, requests, calendar: JSON.parse(await readFile(join(cwd, "calendar.json"), "utf8")) };
}
