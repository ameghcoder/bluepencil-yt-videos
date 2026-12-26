import OpenAI from "openai";
import { check, descriptions } from "./tools.ts";

const client = new OpenAI();
const MAX_STEPS = 6;

const system =
  "The user is leaving from Jaipur. Friday means 2027-01-08. " +
  "Do what was asked with the tools, then reply in one sentence.";

const messages: OpenAI.ChatCompletionMessageParam[] = [
  { role: "system", content: system },
  {
    role: "user",
    content:
      "Find the cheapest flight to Delhi on Friday " +
      "and put it in my calendar.",
  },
];

type Call = OpenAI.ChatCompletionMessageToolCall;

async function answer(call: Call) {
  const result = { role: "tool", tool_call_id: call.id } as const;
  try {
    if (call.type !== "function") throw new Error("Unknown call");

    const input = JSON.parse(call.function.arguments);
    const run = check(call.function.name, input);
    const output = await run();

    return { ...result, content: JSON.stringify(output) };
  } catch (error) {
    return { ...result, content: String(error) };
  }
}

async function loop() {
  for (let step = 1; step <= MAX_STEPS; step++) {
    const reply = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages,
      tools: descriptions,
      // One at a time: the event needs the flight's real time.
      parallel_tool_calls: false,
    });

    const choice = reply.choices[0];
    if (!choice) throw new Error("The model sent no reply");

    const { message, finish_reason } = choice;
    messages.push(message);

    const calls = message.tool_calls ?? [];
    if (finish_reason === "stop" && !calls.length) return message;

    if (!calls.length || finish_reason === "length")
      throw new Error(`Stopped: ${finish_reason}`);

    for (const call of calls)
      if (call.type === "function")
        console.log(`${step}  ${call.function.name}`, call.function.arguments);
    const results = await Promise.all(calls.map(answer));
    messages.push(...results);
  }
  throw new Error(`Stopped after ${MAX_STEPS} steps`);
}

const reply = await loop();
console.log(`\n${reply.content}`);
