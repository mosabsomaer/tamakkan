'use client'

import { useMutation, useQuery } from '@tanstack/react-query'
import { type FormEvent, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { api } from '@/lib/api-client'
// The same "today" the server checks, so the date picker and the API agree
import { todayAtSpace } from '@/server/validation/bookings'

type BookingInput = {
  spaceId: string
  date: string
  email: string
  name: string
}
type FieldName = keyof BookingInput
type FieldErrors = Partial<Record<FieldName, string[]>>

// A refused booking: the status code and, for a 400, the server's field errors
class BookingError extends Error {
  constructor(
    readonly status: number,
    readonly fields: FieldErrors = {}
  ) {
    super(`Booking failed with HTTP ${status}`)
  }
}

function errorsFor(messages?: string[]) {
  return messages?.map((message) => ({ message }))
}

// The brand frame: a red bar along the top of every card, square title type
const brandCard = 'border-t-4 border-brand shadow-sm'
const brandTitle = 'text-xl font-bold tracking-tight'
// White fields with a taller touch target, so text and errors stay easy to read
const fieldBox = 'h-10 bg-white'

export function BookingForm() {
  const [spaceId, setSpaceId] = useState('')
  const [date, setDate] = useState('')
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  // This page is prerendered at build time, so "today" must be read in the
  // browser after it loads. Read during render, it would stay the build day.
  const [minDate, setMinDate] = useState<string>()
  useEffect(() => setMinDate(todayAtSpace()), [])

  const spacesQuery = useQuery({
    queryKey: ['spaces'],
    queryFn: async () => {
      const res = await api.spaces.$get()
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return (await res.json()).spaces
    },
  })

  const booking = useMutation({
    mutationFn: async (input: BookingInput) => {
      const res = await api.bookings.$post({ json: input })
      if (res.status === 201) return (await res.json()).booking
      const body = (await res.json().catch(() => ({}))) as {
        fields?: FieldErrors
      }
      throw new BookingError(res.status, body.fields)
    },
    onMutate: () => setFieldErrors({}),
    onError: (error) => {
      if (error instanceof BookingError && error.status === 400) {
        setFieldErrors(error.fields)
      }
    },
  })

  // Editing a field clears the server's complaint about that field
  function edit(field: FieldName, setter: (value: string) => void) {
    return (value: string) => {
      setter(value)
      setFieldErrors(({ [field]: _, ...rest }) => rest)
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    booking.mutate({ spaceId, date, email, name })
  }

  function bookAnother() {
    booking.reset()
    setDate('')
  }

  const spaces = spacesQuery.data ?? []
  const formError = (() => {
    const error = booking.error
    if (!error) return null
    if (!(error instanceof BookingError)) {
      return 'Could not reach the server. Check your connection and try again.'
    }
    if (error.status === 400) return null // shown next to each field
    if (error.status === 409) {
      return 'This space is full on that date. Pick another day or space.'
    }
    return 'Something went wrong on our side. Please try again.'
  })()

  if (booking.isSuccess) {
    const space = spaces.find((s) => s.id === booking.data.spaceId)
    return (
      <Card className={brandCard}>
        <CardHeader className="grid-cols-[auto_1fr] items-center gap-x-3">
          <span
            aria-hidden
            className="row-span-2 grid size-10 place-items-center bg-brand text-lg font-bold text-white"
          >
            ✓
          </span>
          <CardTitle className={brandTitle}>Booked!</CardTitle>
          <CardDescription>See you at reception.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 border-l-3 border-brand text-sm">
          {booking.data.name && (
            <p>
              <span className="text-muted-foreground">Name:</span>{' '}
              {booking.data.name}
            </p>
          )}
          <p>
            <span className="text-muted-foreground">Space:</span>{' '}
            {space?.name ?? 'Your space'}
          </p>
          <p>
            <span className="text-muted-foreground">Date:</span>{' '}
            {booking.data.date}
          </p>
          <p>
            <span className="text-muted-foreground">Confirmation to:</span>{' '}
            {booking.data.email}
          </p>
        </CardContent>
        <CardFooter>
          <Button
            variant="outline"
            onClick={bookAnother}
            className="h-10 w-full border-brand font-semibold text-brand hover:bg-accent hover:text-brand-deep"
          >
            Book another
          </Button>
        </CardFooter>
      </Card>
    )
  }

  return (
    <Card className={brandCard}>
      <CardHeader>
        <p className="text-[0.65rem] font-bold tracking-[0.2em] text-brand uppercase">
          360 · Reception
        </p>
        <CardTitle className={brandTitle}>Book a space</CardTitle>
        <CardDescription>
          Choose a space and a day. Reception sees your booking right away.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          id="booking-form"
          onSubmit={onSubmit}
          noValidate
          aria-busy={booking.isPending}
        >
          <FieldGroup>
            <Field data-invalid={!!fieldErrors.name}>
              <FieldLabel htmlFor="name">
                Full name
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </FieldLabel>
              <Input
                id="name"
                className={fieldBox}
                autoComplete="name"
                placeholder="So reception can greet you"
                maxLength={100}
                value={name}
                onChange={(e) => edit('name', setName)(e.target.value)}
                aria-invalid={!!fieldErrors.name}
              />
              <FieldError errors={errorsFor(fieldErrors.name)} />
            </Field>

            <Field data-invalid={!!fieldErrors.email}>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                id="email"
                className={fieldBox}
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => edit('email', setEmail)(e.target.value)}
                aria-invalid={!!fieldErrors.email}
              />
              <FieldError errors={errorsFor(fieldErrors.email)} />
            </Field>

            <Field data-invalid={!!fieldErrors.spaceId}>
              <FieldLabel htmlFor="spaceId">Space</FieldLabel>
              <Select
                items={spaces.map((s) => ({ value: s.id, label: s.name }))}
                value={spaceId || null}
                onValueChange={(value) =>
                  edit('spaceId', setSpaceId)(String(value ?? ''))
                }
                disabled={!spaces.length}
              >
                <SelectTrigger
                  id="spaceId"
                  className="w-full bg-white data-[size=default]:h-10"
                  aria-invalid={!!fieldErrors.spaceId}
                >
                  <SelectValue
                    placeholder={
                      spacesQuery.isPending
                        ? 'Loading spaces…'
                        : 'Choose a space'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {spaces.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {spacesQuery.isError && (
                <FieldError>
                  Could not load the spaces.{' '}
                  <button
                    type="button"
                    className="underline"
                    onClick={() => spacesQuery.refetch()}
                  >
                    Try again
                  </button>
                </FieldError>
              )}
              <FieldError errors={errorsFor(fieldErrors.spaceId)} />
            </Field>

            <Field data-invalid={!!fieldErrors.date}>
              <FieldLabel htmlFor="date">Date</FieldLabel>
              <Input
                id="date"
                className={fieldBox}
                type="date"
                min={minDate}
                value={date}
                onChange={(e) => edit('date', setDate)(e.target.value)}
                aria-invalid={!!fieldErrors.date}
              />
              <FieldError errors={errorsFor(fieldErrors.date)} />
            </Field>

            {formError && (
              <p
                role="alert"
                className="rounded-sm border border-destructive/30 border-l-4 border-l-destructive bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive"
              >
                {formError}
              </p>
            )}
          </FieldGroup>
        </form>
      </CardContent>
      <CardFooter>
        <Button
          type="submit"
          form="booking-form"
          className="h-11 w-full font-bold tracking-[0.15em] uppercase hover:bg-brand-deep"
          disabled={booking.isPending || !spaces.length}
        >
          {booking.isPending ? 'Booking…' : 'Book'}
        </Button>
      </CardFooter>
    </Card>
  )
}
