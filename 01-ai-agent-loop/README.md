# 01: What an AI Agent Actually Does

A small AI agent. You ask it for the cheapest flight to Delhi on Friday, and it adds that flight to a calendar.

The flights are made up and the calendar is just a file. Nothing gets booked.

## Run it

You need [Node.js](https://nodejs.org) 22.18 or newer.

**Without an API key.** This runs the same loop with a pretend model, so it's free:

```sh
npm install
npm test
```

**With a real model.** You need an OpenAI API key, and each run costs a little:

1. Copy `.env.example` to a new file called `.env`, and put your key in it.
2. Run `npm start`.
3. Open `calendar.json`. The flight should be there.

`npm run reset` empties the calendar so you can try again.

## Where to look

| File | What it does |
| --- | --- |
| `src/agent.ts` | The loop: ask the model, run the tool, add the result, go again. It stops after 6 steps |
| `src/tools.ts` | The two tools, what the model is told about them, and the check before they run |
| `flights.json` | The made-up flights |
| `calendar.json` | Where the event gets written |
| `test/` | The pretend model, and the tests |

## If something goes wrong

- **"Missing credentials":** there's no key in `.env`.
- **The calendar stays empty:** `calendar.json` must contain at least `[]`. Run `npm run reset`.
- **The model isn't found:** OpenAI plans to switch off `gpt-4o-mini` on 14 January 2027. After that, change the model name in `src/agent.ts` to one from [OpenAI's list](https://developers.openai.com/api/docs/deprecations).

The model can word things a little differently each time, so your run may not look exactly like the video.
