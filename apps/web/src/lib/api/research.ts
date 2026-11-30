"use client";

/** Query hooks for research runs: the project's runs, one run, the report of a finished one, starting and deleting a run. */

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { isRunFinished } from "@/lib/analysis/run-status";

import type { ApiError } from "./api-error";
import { api, dataOf, doneOf } from "./client";
import { PAGE_SIZE, mergePages, nextCursor } from "./pages";
import { queryKeys } from "./query-keys";
import type { ResearchReport, ResearchRequest, ResearchRun, ResearchRunList } from "./types";

const POLL_INTERVAL_MS = 2_000;

/** A project's research runs, newest first, loaded a page at a time. */
export function useResearches(projectId: string) {
  return useInfiniteQuery<
    ResearchRunList,
    ApiError,
    ResearchRun[],
    ReturnType<typeof queryKeys.researches>,
    string | undefined
  >({
    queryKey: queryKeys.researches(projectId),
    queryFn: async ({ pageParam }) =>
      dataOf(
        await api.GET("/v1/projects/{project_id}/researches", {
          params: { path: { project_id: projectId }, query: { limit: PAGE_SIZE, cursor: pageParam } },
        }),
      ),
    initialPageParam: undefined,
    getNextPageParam: nextCursor,
    select: (data) =>
      mergePages(
        data.pages.map((page) => page.runs),
        (run) => run.id,
      ),
    retry: false,
  });
}

/**
 * One run, polled until it has finished. `listed` is the run as a list gave it, so a screen
 * that already has it shows it at once; a run's own screen reads it by its id. A screen that
 * follows the run's events instead (a chat) reads it once, without `poll`: an event that ends
 * the run refreshes it.
 */
export function useResearchRun(
  projectId: string,
  runId: string,
  listed?: ResearchRun,
  { poll = true }: { poll?: boolean } = {},
) {
  return useQuery<ResearchRun, ApiError>({
    queryKey: queryKeys.researchRun(projectId, runId),
    queryFn: async () =>
      dataOf(
        await api.GET("/v1/projects/{project_id}/researches/{run_id}", {
          params: { path: { project_id: projectId, run_id: runId } },
        }),
      ),
    initialData: listed,
    enabled: listed === undefined || !isRunFinished(listed),
    refetchInterval: (query) => {
      if (!poll) return false;
      const run = query.state.data;
      return run !== undefined && isRunFinished(run) ? false : POLL_INTERVAL_MS;
    },
    staleTime: 0,
    retry: false,
  });
}

/** The report of a run that succeeded; not asked for while the run has none. */
export function useResearchReport(projectId: string, runId: string, enabled: boolean) {
  return useQuery<ResearchReport, ApiError>({
    queryKey: queryKeys.researchReport(projectId, runId),
    queryFn: async () =>
      dataOf(
        await api.GET("/v1/projects/{project_id}/researches/{run_id}/report", {
          params: { path: { project_id: projectId, run_id: runId } },
        }),
      ),
    enabled,
    staleTime: Infinity,
    retry: false,
  });
}

/** Start a run for the request. The run is held at once; the list is read again. */
export function useStartResearch(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation<ResearchRun, ApiError, ResearchRequest>({
    mutationFn: async (body) =>
      dataOf(
        await api.POST("/v1/projects/{project_id}/researches", {
          params: { path: { project_id: projectId } },
          body,
        }),
      ),
    onSuccess: (run) => {
      queryClient.setQueryData(queryKeys.researchRun(projectId, run.id), run);
      return queryClient.invalidateQueries({ queryKey: queryKeys.researches(projectId) });
    },
  });
}

/**
 * Delete a finished research run for good, with its report and the pages it fetched.
 * The run and its report are dropped at once; the list is read again for the rest.
 */
export function useDeleteResearch(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation<void, ApiError, string>({
    mutationFn: async (runId) =>
      doneOf(
        await api.DELETE("/v1/projects/{project_id}/researches/{run_id}", {
          params: { path: { project_id: projectId, run_id: runId } },
        }),
      ),
    onSuccess: (_deleted, runId) => {
      queryClient.removeQueries({ queryKey: queryKeys.researchRun(projectId, runId) });
      return queryClient.invalidateQueries({ queryKey: queryKeys.researches(projectId) });
    },
  });
}
