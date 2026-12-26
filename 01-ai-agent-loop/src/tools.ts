import { readFile, writeFile } from "node:fs/promises";
import type OpenAI from "openai";
import { z } from "zod";

type Flight = { from: string; to: string; date: string };

const load = async (name: string) =>
  JSON.parse(await readFile(name, "utf8"));
const save = (name: string, data: unknown) =>
  writeFile(name, `${JSON.stringify(data, null, 2)}\n`);

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("YYYY-MM-DD");

// The rules for each tool's inputs: its schema.
const inputs = {
  search_flights: z.strictObject({
    from: z.string(),
    to: z.string(),
    date,
  }),
  create_calendar_event: z.strictObject({
    title: z.string(),
    date,
    time: z.string().regex(/^\d\d:\d\d$/).describe("HH:MM, 24-hour"),
  }),
};
type Event = z.infer<typeof inputs.create_calendar_event>;

// The two functions that do the real work.
async function search_flights(trip: Flight) {
  const flights: Flight[] = await load("flights.json");
  return flights.filter((f) => f.from === trip.from
    && f.to === trip.to && f.date === trip.date);
}

async function create_calendar_event(event: Event) {
  const events = await load("calendar.json");
  await save("calendar.json", [...events, event]);
  return "Event created";
}

/** The same rules as JSON, which is how the model reads them. */
function asJson(rules: z.ZodType) {
  const { $schema, ...schema } = z.toJSONSchema(rules);
  return schema;
}

// What the model is told about them. It never sees the code above.
export const descriptions: OpenAI.ChatCompletionFunctionTool[] = [
  {
    type: "function",
    function: {
      name: "search_flights",
      description: "Find flights between two cities on one date, with prices in rupees.",
      parameters: asJson(inputs.search_flights),
    },
  },
  {
    type: "function",
    function: {
      name: "create_calendar_event",
      description: "Add one event to the user's calendar. This does not buy a ticket.",
      parameters: asJson(inputs.create_calendar_event),
    },
  },
];

/** Checks a request from the model, and gives back a function that runs it. */
export function check(name: string, input: unknown) {
  switch (name) {
    case "search_flights": {
      const trip = inputs.search_flights.parse(input);
      return () => search_flights(trip);
    }
    case "create_calendar_event": {
      const event = inputs.create_calendar_event.parse(input);
      return () => create_calendar_event(event);
    }
    default:
      throw new Error(`"${name}" is not allowed`);
  }
}
