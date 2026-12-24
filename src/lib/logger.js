import * as Sentry from "@sentry/react";

const isDev = import.meta.env.DEV;

function isErrorLike(value) {
  return Boolean(
    value &&
      typeof value === "object" &&
      (value instanceof Error || typeof value.message === "string")
  );
}

function toError(value, fallbackMessage) {
  if (value instanceof Error) return value;

  if (typeof value === "string" && value) {
    return new Error(value);
  }

  if (isErrorLike(value)) {
    const error = new Error(value.message || fallbackMessage || "Unknown error");
    error.name = value.name || value.code || "Error";
    error.cause = value;
    return error;
  }

  return new Error(fallbackMessage || "Unknown error");
}

function toAttributes(context) {
  if (context == null) return undefined;

  if (context instanceof Error) {
    return {
      error_name: context.name,
      error_message: context.message,
    };
  }

  if (typeof context !== "object") {
    return { detail: String(context) };
  }

  const attributes = {};

  for (const [key, value] of Object.entries(context)) {
    if (value == null) continue;

    if (["string", "number", "boolean"].includes(typeof value)) {
      attributes[key] = value;
      continue;
    }

    if (value instanceof Error) {
      attributes[`${key}_name`] = value.name;
      attributes[`${key}_message`] = value.message;
      continue;
    }

    if (isErrorLike(value)) {
      attributes[`${key}_message`] = value.message;
      if (value.code) attributes[`${key}_code`] = String(value.code);
      continue;
    }

    try {
      attributes[key] = JSON.stringify(value);
    } catch {
      attributes[key] = String(value);
    }
  }

  return attributes;
}

function writeConsole(method, message, context) {
  if (context === undefined) {
    console[method](message);
    return;
  }

  console[method](message, context);
}

function resolveErrorArgs(messageOrError, errorOrContext) {
  if (typeof messageOrError !== "string") {
    return {
      message: messageOrError?.message || "Unknown error",
      error: messageOrError,
      context: errorOrContext,
    };
  }

  if (isErrorLike(errorOrContext) || typeof errorOrContext === "string") {
    return {
      message: messageOrError,
      error: errorOrContext,
      context: undefined,
    };
  }

  return {
    message: messageOrError,
    error: errorOrContext?.error,
    context: errorOrContext,
  };
}

export const logger = {
  debug(message, context) {
    if (!isDev) return;

    writeConsole("debug", message, context);
    Sentry.logger.debug(message, toAttributes(context));
  },

  info(message, context) {
    if (isDev) writeConsole("info", message, context);
    Sentry.logger.info(message, toAttributes(context));
  },

  warn(message, context) {
    writeConsole("warn", message, context);
    Sentry.logger.warn(message, toAttributes(context));
    Sentry.addBreadcrumb({
      category: "logger",
      level: "warning",
      message,
      data: toAttributes(context),
    });
  },

  error(messageOrError, errorOrContext) {
    const { message, error, context } = resolveErrorArgs(
      messageOrError,
      errorOrContext
    );
    const capturedError = toError(error ?? message, message);
    const attributes = {
      ...toAttributes(context),
      ...toAttributes(error),
    };

    writeConsole("error", message, error ?? context);
    Sentry.logger.error(message, attributes);
    Sentry.captureException(capturedError, {
      extra: attributes,
    });
  },
};
