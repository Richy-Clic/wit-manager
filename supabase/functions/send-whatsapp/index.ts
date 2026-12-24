import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { withSentry } from "../_shared/sentry.ts"
import { logger } from "../_shared/logger.ts"

const WHATSAPP_TOKEN = Deno.env.get("WHATSAPP_TOKEN")
const PHONE_NUMBER_ID = Deno.env.get("WHATSAPP_PHONE_ID")

const USE_TEMPLATE = true

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, sentry-trace, baggage",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
}

Deno.serve(async (req) => withSentry(async () => {
  // Preflight must succeed even if WhatsApp secrets are missing.
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders })
  }

  if (!WHATSAPP_TOKEN || !PHONE_NUMBER_ID) {
    logger.error("WhatsApp configuration missing")
    return new Response(
      JSON.stringify({ error: "WhatsApp configuration missing" }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    )
  }

  try {
    // ✅ Auth (recomendado para prod)
    const authHeader = req.headers.get("Authorization")
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { status: 401, headers: corsHeaders }
      )
    }

    // ✅ Parse body
    const { phone, message, templateName, params } = await req.json()

    if (!phone) {
      return new Response(
        JSON.stringify({ error: "phone is required" }),
        { status: 400, headers: corsHeaders }
      )
    }

    // 🔥 Construcción dinámica del payload
    let body

    if (USE_TEMPLATE) {
      if (!templateName || !params) {
        return new Response(
          JSON.stringify({ error: "templateName and params are required" }),
          { status: 400, headers: corsHeaders }
        )
      }

      body = {
        messaging_product: "whatsapp",
        to: phone,
        type: "template",
        template: {
          name: templateName,
          language: { code: "es_MX" },
          components: [
            {
              type: "body",
              parameters: [
                {
                  type: "text",
                  text: params[0], // Nombre del invitado
                },
              ],
            },
            {
              type: "button",
              sub_type: "url",
              index: "0",
              parameters: [
                {
                  type: "text",
                  text: params[1], // Solo la parte dinámica de la URL
                },
              ],
            },
          ],
        },
      }
    } else {
      if (!message) {
        return new Response(
          JSON.stringify({ error: "message is required in text mode" }),
          { status: 400, headers: corsHeaders }
        )
      }

      body = {
        messaging_product: "whatsapp",
        to: phone,
        type: "text",
        text: {
          body: message,
        },
      }
    }

    // 🚀 Request a API de WhatsApp (Meta)
    const response = await fetch(
      `https://graph.facebook.com/v22.0/${PHONE_NUMBER_ID}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${WHATSAPP_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      }
    )

    const data = await response.json()

    // ❌ Error de Meta
    if (!response.ok) {
      logger.error("WhatsApp API request failed", {
        status: response.status,
        error_message: data?.error?.message,
        error_code: data?.error?.code,
      })
      return new Response(JSON.stringify(data), {
        status: response.status,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      })
    }

    // ✅ Success
    return new Response(JSON.stringify(data), {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    })

  } catch (error) {
    logger.error("send-whatsapp unexpected error", {
      error_message: error.message || "Unexpected error",
    })
    return new Response(
      JSON.stringify({
        error: error.message || "Unexpected error",
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    )
  }
}))