'use client'

/**
 * "Type your booking": one sentence becomes a draft (POST
 * /api/bookings/draft) that the page uses to fill its own form. It never
 * books: its button is not a submit button, and Enter in its field drafts
 * instead of sending the booking form. The customer checks the form, chooses
 * how to pay and presses Book; POST /api/bookings still checks everything.
 *
 * Used on /book/desk and /book/room, inside their forms, above the fields.
 */

import { useMutation } from '@tanstack/react-query'
import { type ReactNode, useId, useRef, useState } from 'react'
import {
  type BookingDraft,
  bookingCopy,
  fetchDraft,
  formatDay,
} from '@/lib/forms/booking-form'
import styles from './customer.module.css'
import ui from './ui.module.css'

const copy = bookingCopy.draft

type Props = {
  /** Fill the page's form from the draft. */
  onDraft: (draft: BookingDraft) => void
  /** The page's own word on the draft, e.g. when it is for the other page. */
  note?: ReactNode
}

export function BookingDraftBox({ onDraft, note }: Props) {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')
  const [required, setRequired] = useState(false)
  const [draft, setDraft] = useState<BookingDraft | null>(null)

  const read = useMutation({
    mutationFn: fetchDraft,
    onMutate: () => setDraft(null),
    onSuccess: (result) => {
      setDraft(result)
      onDraft(result)
    },
  })

  function run() {
    if (read.isPending) return
    if (!text.trim()) {
      setRequired(true)
      inputRef.current?.focus()
      return
    }
    setRequired(false)
    read.mutate(text)
  }

  const error = required
    ? copy.required
    : read.error
      ? read.error.message || bookingCopy.failed
      : undefined
  const shown = (value: string | number | null) =>
    value === null ? copy.notSaid : String(value)

  return (
    <div className={styles.step}>
      <div className={ui.field} data-invalid={error ? '' : undefined}>
        <label htmlFor={id} className={ui.label}>
          {copy.label}
        </label>
        <input
          ref={inputRef}
          id={id}
          type="text"
          className={ui.input}
          value={text}
          maxLength={500}
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : `${id}-hint`}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              run()
            }
          }}
        />
        {error ? null : (
          <p id={`${id}-hint`} className={ui.hint}>
            {copy.hint}
          </p>
        )}
        <p id={`${id}-error`} className={ui.error} role="alert">
          {error}
        </p>
      </div>
      <button
        type="button"
        className={styles.plainButton}
        disabled={read.isPending}
        onClick={run}
      >
        {read.isPending ? copy.working : copy.button}
      </button>

      <div aria-live="polite">
        {draft ? (
          <>
            <h2 className={styles.stepHeading}>{copy.heading}</h2>
            <dl className={styles.details}>
              <div>
                <dt>{copy.space}</dt>
                <dd>{shown(draft.space)}</dd>
              </div>
              <div>
                <dt>{copy.date}</dt>
                <dd>{draft.date ? formatDay(draft.date) : copy.notSaid}</dd>
              </div>
              <div>
                <dt>{copy.start}</dt>
                <dd>{shown(draft.start)}</dd>
              </div>
              <div>
                <dt>{copy.end}</dt>
                <dd>{shown(draft.end)}</dd>
              </div>
              <div>
                <dt>{copy.people}</dt>
                <dd>{shown(draft.people)}</dd>
              </div>
              {draft.missing.length > 0 ? (
                <div>
                  <dt>{copy.missing}</dt>
                  <dd>{draft.missing.join(', ')}</dd>
                </div>
              ) : null}
            </dl>
            {draft.start || draft.end || draft.people ? (
              <p className={styles.notice}>{copy.wholeDay}</p>
            ) : null}
            {note ? <p className={styles.notice}>{note}</p> : null}
            <p className={styles.notice}>{copy.check}</p>
          </>
        ) : null}
      </div>
    </div>
  )
}
