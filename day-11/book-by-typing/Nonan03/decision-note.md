# Decision note: book by typing (Day 11)

**Date:** 2026-12-10 · **Feature:** a "Type your booking" box on `/book/desk` and `/book/room`

A subscriber types one sentence, such as "Room 1 for 8 people next Tuesday from 10 to 12". A model turns it into a booking draft, and the draft fills the booking form. This note records three decisions and the evaluation behind them.

## 1. The AI drafts; the subscriber books

The AI never books on its own. It only fills the form, and a person decides.

- `POST /api/bookings/draft` (`server/routers/bookings.ts`) returns a draft and nothing else. It never writes to the database, and it is open to signed-in customers only.
- Every draft is checked with Zod (`BookingDraft`, `server/ai/booking-draft-schema.ts`) before it leaves the server. The app never trusts raw model text.
- The draft fills only what the form has: the date, and on `/book/room` the room. A room is chosen only when it exists, is free that day and has a price; otherwise the subscriber is told and chooses. The times, the number of people and what is missing are shown for the subscriber to check.
- The subscriber chooses how to pay and presses the existing **Book this day** button. `POST /api/bookings` still applies every rule, including capacity (409 when no desk is free or the room is taken).

**Why:** a draft can look right and be wrong (14 people read as 4, or a room the subscriber never named). A wrong booking costs the business a seat, and it costs the subscriber money and trust. Keeping a person in charge turns a model error into a correction on screen, not a wrong booking.

## 2. Why it runs locally for now

The draft uses the Claude Agent SDK with a token from `claude setup-token`. That token belongs to the trainee's own Claude subscription, which is for their own use only. It is not meant to serve other people's requests. So the feature runs on the trainee's machine, for testing and for this course.

Running locally also keeps the token in one place: it is server only, read from a git-ignored `.env`, and never sent to the browser. Each call is hardened:

- a new temporary home folder per call, deleted afterwards;
- an exact list of environment variables for the Claude process;
- a 60-second timeout that ends the process and answers with a clear message;
- the token scrubbed from every error;
- a clear message when the token is missing.

## 3. What a public version needs

Before real subscribers could use it:

- **An API key, not the subscription token.** A provider API key billed per call, stored securely in server-side secrets.
- **A cost limit.** A spending cap on the key, and a model chosen on evidence: the cheapest one that passes the ten test sentences (see vals.ai for benchmarks). Logging the tokens used per run would show the real cost; that is not built yet.
- **Abuse protection.** The route already requires a signed-in customer and limits a sentence to 500 characters. Still needed: a rate limit per customer and per address, a monthly cap per customer, and monitoring for unusual use.

## 4. Evaluation

**Method:** the ten test sentences in `day-11/booking-requests-10.json` (the course file, unchanged), with today fixed to 2026-12-09, run by `lib/scripts/eval-drafts.ts`. The script scores five fields: space, date, start, end and people. A wrong value is one error, and a value the sentence never gave is one error (a guess). The wording of `missing` is ignored.

The test file is kept byte for byte identical to the course's copy. Biome would reformat its layout, so it is the one file left out of the Biome check; every changed code file passes.

| Run | Prompt change | Wrong | Guesses | Errors |
|---|---|---|---|---|
| Baseline | none | 2 | 1 | **3** |
| Change 1 | "one desk means 1 person"; "an end before the start is null" | 2 | 0 | **2** |
| Change 2 | bare-hour ranges ("10 to 1", "9 till 5") end in the afternoon; explicit 24-hour times are kept | 0 | 0 | **0** |

- **Baseline errors:**
  - R02 and R09 left `people` empty for a single desk.
  - R10 guessed an end time (11:00) that was earlier than the start.
- **Change 1** fixed those three but broke R03 ("10 to 1") and R09 ("9 till 5"). The model compared the bare numbers and cleared the end time. It was kept because the count went down (3 to 2).
- **Change 2** fixed R03 and R09 and kept R10 correct.

**The schema did not change.** Only the prompt in `server/ai/draft.ts` did.

**Limits of this result:**

- The new rules target wording that is in the test set: "10 to 1" and "9 till 5" are R03 and R09. So 0 errors on these ten does not show the prompt handles new sentences as well. New sentences, not seen while changing the prompt, would be a fairer test.
- Each sentence was run only once per prompt, and the model's answers can vary between runs. Repeating each run several times would show how stable the count is.
