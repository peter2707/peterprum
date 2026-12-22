import type { Instrumentation } from "next";

export const onRequestError: Instrumentation.onRequestError = async (error, _request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { recordMetric } = await import("@/lib/monitoring");
  const code = typeof error === "object" && error && "digest" in error ? String(error.digest) : "REQUEST_ERROR";
  await recordMetric({ kind: "ERROR", route: context.routeType, code });
};