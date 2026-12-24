import * as Sentry from "npm:@sentry/deno";

const dsn = Deno.env.get("SENTRY_DSN");

Sentry.init({
  dsn,
  enabled: Boolean(dsn),
  defaultIntegrations: false,
  tracesSampleRate: 0.1,
  dataCollection: {
    userInfo: false,
    httpBodies: [],
  },
});

Sentry.setTag("region", Deno.env.get("SB_REGION") ?? "unknown");
Sentry.setTag("execution_id", Deno.env.get("SB_EXECUTION_ID") ?? "unknown");

export { Sentry };

export async function withSentry<T>(
  handler: () => Promise<T>
): Promise<T> {
  return await Sentry.withIsolationScope(async () => {
    try {
      return await handler();
    } catch (error) {
      Sentry.captureException(error);
      throw error;
    } finally {
      await Sentry.flush(2000);
    }
  });
}
