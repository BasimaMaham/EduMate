"use client";

import { Star } from "lucide-react";
import { useState, useTransition } from "react";
import { type FormState, rateNote } from "@/app/actions";
import { FormMessage } from "@/components/form";

export function RateNote({ noteId, mine }: { noteId: string; mine: number }) {
  const [stars, setStars] = useState(mine);
  const [state, setState] = useState<FormState>({});
  const [pending, start] = useTransition();

  function rate(value: number) {
    const before = stars;
    setStars(value);
    start(async () => {
      const result = await rateNote(noteId, value);
      if (result.error) setStars(before);
      setState(result);
    });
  }

  return (
    <fieldset disabled={pending}>
      <legend className="label">{stars ? "Your rating" : "Rate these notes"}</legend>
      <div className="flex">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value} type="button" onClick={() => rate(value)} aria-pressed={stars === value}
            aria-label={`${value} ${value === 1 ? "star" : "stars"}`} className="flex size-11 items-center justify-center rounded-lg"
          >
            <Star aria-hidden className={`size-7 ${value <= stars ? "fill-amber-500 text-amber-500" : "text-muted"}`} />
          </button>
        ))}
      </div>
      <FormMessage state={state} />
    </fieldset>
  );
}
