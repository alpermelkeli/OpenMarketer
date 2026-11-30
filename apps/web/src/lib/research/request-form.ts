/**
 * The form that asks the researcher for a run, as a person types it and as the API takes it.
 * Questions are one per line; topics and competitors are separated by commas. Every rule of a
 * valid request (how many questions, how long each may be, how many sources) is the API's; its
 * answer is put beside the field.
 */

import { ApiError } from "@/lib/api/api-error";
import type { ResearchRequest } from "@/lib/api/types";
import { formProblems, type FormProblems } from "@/lib/settings/form-problems";

export type ResearchForm = {
  /** One question per line. */
  questions: string;
  /** Comma-separated. */
  topics: string;
  /** Comma-separated. */
  competitors: string;
  timeWindow: string;
  maxSources: number;
};

export const DEFAULT_MAX_SOURCES = 8;

/** How many pages a person may let a run read, as the API takes them: one to twelve. */
export const MAX_SOURCES_OPTIONS: readonly number[] = Array.from({ length: 12 }, (_, i) => i + 1);

export const EMPTY_RESEARCH_FORM: ResearchForm = {
  questions: "",
  topics: "",
  competitors: "",
  timeWindow: "",
  maxSources: DEFAULT_MAX_SOURCES,
};

function itemsOf(text: string, separator: RegExp): string[] {
  return text
    .split(separator)
    .map((item) => item.trim())
    .filter((item) => item !== "");
}

/** The request as the API takes it: every item trimmed, empty ones dropped. */
export function researchRequestOf(form: ResearchForm): ResearchRequest {
  return {
    questions: itemsOf(form.questions, /\r?\n/),
    topics: itemsOf(form.topics, /,/),
    competitors: itemsOf(form.competitors, /,/),
    time_window: form.timeWindow.trim(),
    max_sources: form.maxSources,
  };
}

/** Whether the form has a question to send; the API holds every other rule. */
export function hasQuestion(form: ResearchForm): boolean {
  return itemsOf(form.questions, /\r?\n/).length > 0;
}

const FIELDS = ["questions", "topics", "competitors", "time_window", "max_sources"] as const;

/**
 * The API's refusal, beside the field it is about. A refusal of one item of a list
 * ("questions.2") is shown beside its list.
 */
export function researchProblems(error: ApiError | null): FormProblems {
  if (error === null || error.code !== "request_invalid") return formProblems(error, FIELDS);
  const byList: Record<string, string[]> = {};
  for (const [field, messages] of Object.entries(error.fieldErrors)) {
    const list = field.split(".")[0];
    (byList[list] ??= []).push(...messages);
  }
  return formProblems(new ApiError(error.status, error.code, error.message, byList), FIELDS);
}
