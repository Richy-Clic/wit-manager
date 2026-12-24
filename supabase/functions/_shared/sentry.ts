// Pin to 10.x: Edge Functions still run a Deno 2.1-compatible runtime.
// @sentry/deno 11 requires Deno >= 2.8.3 and crashes the worker on boot.
import * as Sentry from "npm:@sentry/deno@10.78.2";

const dsn = Deno.env.get("SENTRY_DSN");

try {
  Sentry.init({
    dsn,
    enabled: Boolean(dsn),
    defaultIntegrations: false,
    tracesSampleRate: 0.1,
    sendDefaultPii: false,
    skipOpenTelemetrySetup: true,
  });

  Sentry.setTag("region", Deno.env.get("SB_REGION") ?? "unknown");
  Sentry.setTag("execution_id", Deno.env.get("SB_EXECUTION_ID") ?? "unknown");
} catch (error) {
  console.error("Sentry init failed", error);
}

export { Sentry };

export async function withSentry<T>(
  handler: () => Promise<T>
): Promise<T> {
  return await Sentry.withIsolationScope(async () => {
    try {
      return await handler();
    } catch (error) {
      try {
        Sentry.captureException(error);
      } catch {
        // Monitoring must never take down the request.
      }
      throw error;
    } finally {
      try {
        await Sentry.flush(2000);
      } catch {
        // Ignore flush failures.
      }
    }
  });
}
