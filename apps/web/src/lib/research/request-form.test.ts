import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/api-error";
import {
  EMPTY_RESEARCH_FORM,
  MAX_SOURCES_OPTIONS,
  hasQuestion,
  researchProblems,
  researchRequestOf,
} from "./request-form";

describe("the request the form sends", () => {
  it("sends an empty form as no questions, with eight sources", () => {
    expect(researchRequestOf(EMPTY_RESEARCH_FORM)).toEqual({
      questions: [],
      topics: [],
      competitors: [],
      time_window: "",
      max_sources: 8,
    });
    expect(MAX_SOURCES_OPTIONS).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });

  it("takes one question per line, trimmed, without empty lines", () => {
    const form = { ...EMPTY_RESEARCH_FORM, questions: "  Who uses it?\n\n What do they pay? \r\n" };
    expect(researchRequestOf(form).questions).toEqual(["Who uses it?", "What do they pay?"]);
  });

  it("takes topics and competitors separated by commas", () => {
    const form = { ...EMPTY_RESEARCH_FORM, topics: "pricing, , onboarding ", competitors: "Acme,Globex" };
    expect(researchRequestOf(form).topics).toEqual(["pricing", "onboarding"]);
    expect(researchRequestOf(form).competitors).toEqual(["Acme", "Globex"]);
  });

  it("trims the time window and keeps the sources chosen", () => {
    const form = { ...EMPTY_RESEARCH_FORM, timeWindow: "  last 6 months ", maxSources: 3 };
    expect(researchRequestOf(form).time_window).toBe("last 6 months");
    expect(researchRequestOf(form).max_sources).toBe(3);
  });
});

describe("whether the form can be sent", () => {
  it("needs a question that is not blank", () => {
    expect(hasQuestion(EMPTY_RESEARCH_FORM)).toBe(false);
    expect(hasQuestion({ ...EMPTY_RESEARCH_FORM, questions: " \n " })).toBe(false);
    expect(hasQuestion({ ...EMPTY_RESEARCH_FORM, questions: "Why?" })).toBe(true);
  });
});

describe("the API's refusal", () => {
  it("is shown beside the list one of its items belongs to", () => {
    const problems = researchProblems(
      new ApiError(422, "request_invalid", "The request was not valid.", {
        "questions.1": ["too long"],
        max_sources: ["too many"],
      }),
    );
    expect(problems).toEqual({ fields: { questions: ["too long"], max_sources: ["too many"] }, form: [] });
  });

  it("is the form's when it is not about a field", () => {
    const problems = researchProblems(
      new ApiError(503, "research_not_started", "The run could not be started."),
    );
    expect(problems.form).toHaveLength(1);
    expect(problems.fields).toEqual({});
  });

  it("is nothing without an error", () => {
    expect(researchProblems(null)).toEqual({ fields: {}, form: [] });
  });
});
