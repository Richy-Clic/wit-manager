import { Sentry } from "./sentry.ts";

type LogContext = Record<string, unknown>;

function write(
  level: "debug" | "info" | "warn" | "error",
  message: string,
  context?: LogContext
) {
  const payload = context ? { message, ...context } : { message };

  if (level === "error") {
    console.error(payload);
    Sentry.logger?.error(message, context);
    return;
  }

  if (level === "warn") {
    console.warn(payload);
    Sentry.logger?.warn(message, context);
    return;
  }

  console.log(payload);

  if (level === "info") {
    Sentry.logger?.info(message, context);
    return;
  }

  Sentry.logger?.debug(message, context);
}

export const logger = {
  debug(message: string, context?: LogContext) {
    write("debug", message, context);
  },
  info(message: string, context?: LogContext) {
    write("info", message, context);
  },
  warn(message: string, context?: LogContext) {
    write("warn", message, context);
  },
  error(message: string, context?: LogContext) {
    write("error", message, context);
    try {
      Sentry.captureMessage(message, {
        level: "error",
        extra: context,
      });
    } catch {
      // Monitoring must never take down the request.
    }
  },
};
