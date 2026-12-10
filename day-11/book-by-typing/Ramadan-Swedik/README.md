# Day 11: book by typing, Ramadan-Swedik

On 360 Space's `/book` page, a member types a sentence ("Roof meeting room for 8 next Tuesday from 10 to 12") and the booking form fills in. The AI only drafts: the member checks the form and presses Book, and `POST /api/bookings` checks the space, the hours and the capacity as always.

- The work: [space-360 #25](https://github.com/Ramadan-Swedik/space-360/pull/25) (its commits are listed in [#19](https://github.com/Ramadan-Swedik/space-360/pull/19)), and the OpenRouter comparison in [#26](https://github.com/Ramadan-Swedik/space-360/pull/26). Both are on `main`.
- The decision note: [docs/ai-decision.md](https://github.com/Ramadan-Swedik/space-360/blob/main/docs/ai-decision.md)
- The evaluation: [docs/ai-eval.md](https://github.com/Ramadan-Swedik/space-360/blob/main/docs/ai-eval.md)

## Cycle 1: the Claude Agent SDK

| Exercise | Where | Proof |
|---|---|---|
| `query()` with structured output from a Zod schema, checked with Zod; the prompt has today's date and the spaces | `packages/ai/src/draft.ts`, `draft-schema.ts`, `prompt.ts` | A draft that doesn't fit the schema is refused with its own error (tests) |
| The "type your booking" box: the draft fills the form, the member confirms | `apps/web/src/features/bookings/type-booking.tsx`, `draft.ts` | Fills only what the sentence said and lists what's still to choose; nothing is booked until Book is pressed |
| Hardened: temporary home, an exact list of environment variables, no tools, a 60 s timeout, the token scrubbed from every error | `packages/ai/src/draft.ts` | No token: the box says drafting is off (503). Too slow: its own message. Both in Arabic and English |
| Stretch: tokens per run | `POST /api/bookings/draft` logs model, tokens in and out, cost and time, never the sentence | The eval prints the same after each run |

## Cycle 2: judging the output

The ten sentences from `booking-requests-10.json`, scored per field: **wrong** (a different value), **guess** (a value the sentence didn't give) and **missed** (a value it gave, left out).

| Run | Prompt change | Errors |
|---|---|---|
| baseline | today's date, the spaces, "fill only what the sentence says" | **4** (4 missed) |
| v1 | a desk, a hot desk or a seat (مكتب) means the open area | 2 |
| v2 | one desk with no number of people is for 1 person | 1 (a guess) |
| v3 | an end at or before the start stays empty; never swap them | 0, then 1 on a repeat |
| v4 | a bare hour is read as the venue's day: from 10 to 1 is 10:00 to 13:00 | **0, twice** |

One prompt change per commit, each with its counts. The decision note covers why the AI never books on its own, why it runs only locally (the token is a personal subscription), and what a public version needs: an API key, a spend cap and a limit per person, abuse protection, a privacy line, and hiding the box when it's off.

## Stretch: OpenRouter

The same prompt and schema through OpenRouter with `openai/gpt-6.2-sol`, picked on vals.ai (Vals Index rank 9 of 47; vals.ai has no extraction benchmark, so it's a rough guide).

| | Claude (subscription, Agent SDK) | OpenRouter `openai/gpt-6.2-sol` |
|---|---|---|
| Errors over 10 sentences | 0 | 0 |
| Time for 10 | 36.5 s | 20.9 s |
| Cost for 10 | $0.045 | $0.016 |

The first OpenRouter run failed all ten with 402: without `max_tokens`, OpenRouter reserves the model's whole output against the credit. Capping it at 2,000 fixed it. One run each on ten sentences shows an API key wouldn't lose accuracy on these sentences, not which model is better on what people really type.

## Found along the way

The production build bundled the Agent SDK, which then couldn't find its CLI, so every draft on a built server would have failed. It was found by a check before merging; the SDK is now kept out of the bundle, and a built server drafted a sentence through the API.
