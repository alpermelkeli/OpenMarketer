"use client";

import { useId, useState, type FormEvent } from "react";

import { FieldErrors } from "@/components/common/field-errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { ResearchRequest } from "@/lib/api/types";
import {
  EMPTY_RESEARCH_FORM,
  MAX_SOURCES_OPTIONS,
  hasQuestion,
  researchRequestOf,
  type ResearchForm,
} from "@/lib/research/request-form";
import { fieldProblems, type FormProblems } from "@/lib/settings/form-problems";

type NewResearchFormProps = {
  problems: FormProblems;
  pending: boolean;
  onSubmit: (request: ResearchRequest) => void;
};

const SOURCE_ITEMS = MAX_SOURCES_OPTIONS.map((n) => ({
  value: String(n),
  label: String(n),
}));

/**
 * What the researcher is asked: the questions, one per line, and optionally the topics,
 * competitors and time window that scope them, and how many pages it may read.
 */
export function NewResearchForm({ problems, pending, onSubmit }: NewResearchFormProps) {
  const id = useId();
  const [form, setForm] = useState<ResearchForm>(EMPTY_RESEARCH_FORM);
  // Set when the form was sent without a question; the API holds every other rule.
  const [questionMissing, setQuestionMissing] = useState(false);
  const questionProblems = questionMissing
    ? ["Write at least one question for the run to answer."]
    : fieldProblems(problems, "questions");
  const topicProblems = fieldProblems(problems, "topics");
  const competitorProblems = fieldProblems(problems, "competitors");
  const timeWindowProblems = fieldProblems(problems, "time_window");
  const sourceProblems = fieldProblems(problems, "max_sources");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (!hasQuestion(form)) {
      setQuestionMissing(true);
      return;
    }
    onSubmit(researchRequestOf(form));
  }

  return (
    <form onSubmit={submit} className="grid max-w-prose gap-5" autoComplete="off" noValidate>
      <div className="grid gap-2">
        <Label htmlFor={`${id}-questions`}>Questions</Label>
        <Textarea
          id={`${id}-questions`}
          value={form.questions}
          onChange={(event) => {
            setForm({ ...form, questions: event.target.value });
            setQuestionMissing(false);
          }}
          placeholder="Who are the main alternatives, and what do they charge?"
          rows={4}
          disabled={pending}
          aria-invalid={questionProblems.length > 0}
          aria-describedby={`${id}-questions-hint ${id}-questions-errors`}
        />
        <p id={`${id}-questions-hint`} className="text-xs text-pretty text-muted-foreground">
          One per line, up to five. The run plans its own searches for each.
        </p>
        <FieldErrors id={`${id}-questions-errors`} messages={questionProblems} />
      </div>

      <div className="grid gap-2">
        <Label htmlFor={`${id}-topics`}>Topics</Label>
        <Input
          id={`${id}-topics`}
          value={form.topics}
          onChange={(event) => setForm({ ...form, topics: event.target.value })}
          placeholder="pricing, onboarding"
          disabled={pending}
          aria-invalid={topicProblems.length > 0}
          aria-describedby={`${id}-topics-hint ${id}-topics-errors`}
        />
        <p id={`${id}-topics-hint`} className="text-xs text-pretty text-muted-foreground">
          Optional, separated by commas.
        </p>
        <FieldErrors id={`${id}-topics-errors`} messages={topicProblems} />
      </div>

      <div className="grid gap-2">
        <Label htmlFor={`${id}-competitors`}>Competitors</Label>
        <Input
          id={`${id}-competitors`}
          value={form.competitors}
          onChange={(event) => setForm({ ...form, competitors: event.target.value })}
          placeholder="Acme, Globex"
          disabled={pending}
          aria-invalid={competitorProblems.length > 0}
          aria-describedby={`${id}-competitors-hint ${id}-competitors-errors`}
        />
        <p id={`${id}-competitors-hint`} className="text-xs text-pretty text-muted-foreground">
          Optional, separated by commas.
        </p>
        <FieldErrors id={`${id}-competitors-errors`} messages={competitorProblems} />
      </div>

      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_8rem]">
        <div className="grid gap-2">
          <Label htmlFor={`${id}-time-window`}>Time window</Label>
          <Input
            id={`${id}-time-window`}
            value={form.timeWindow}
            onChange={(event) => setForm({ ...form, timeWindow: event.target.value })}
            placeholder="the last 12 months"
            maxLength={40}
            disabled={pending}
            aria-invalid={timeWindowProblems.length > 0}
            aria-describedby={`${id}-time-window-hint ${id}-time-window-errors`}
          />
          <p id={`${id}-time-window-hint`} className="text-xs text-pretty text-muted-foreground">
            Optional.
          </p>
          <FieldErrors id={`${id}-time-window-errors`} messages={timeWindowProblems} />
        </div>
        <div className="grid gap-2">
          <Label id={`${id}-sources-label`}>Pages to read</Label>
          <Select
            items={SOURCE_ITEMS}
            value={String(form.maxSources)}
            onValueChange={(next) => {
              if (next !== null) setForm({ ...form, maxSources: Number(next) });
            }}
            disabled={pending}
          >
            <SelectTrigger
              aria-labelledby={`${id}-sources-label`}
              aria-invalid={sourceProblems.length > 0}
              aria-describedby={`${id}-sources-errors`}
              className="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SOURCE_ITEMS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldErrors id={`${id}-sources-errors`} messages={sourceProblems} />
        </div>
      </div>

      <FieldErrors id={`${id}-form-errors`} messages={problems.form} />
      <div className="grid gap-2">
        <p className="text-sm text-pretty text-muted-foreground">
          The run searches the web, reads the pages it chooses and stores a report of findings, each with the pages it
          rests on.
        </p>
        <div>
          <Button type="submit" disabled={pending}>
            {pending ? "Starting…" : "Start the research"}
          </Button>
        </div>
      </div>
    </form>
  );
}
