const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
};

const publicErrors: Record<string, { status: number; message: string }> = {
  ORDER_INVALID_INPUT: { status: 400, message: 'Check your order details and try again.' },
  ORDER_ITEM_UNAVAILABLE: { status: 409, message: 'One or more items are no longer available.' },
  ORDER_OPTION_INVALID: { status: 400, message: 'One or more selected options are unavailable.' },
  ORDER_SLOT_INVALID: { status: 400, message: 'Choose an available pickup time during restaurant hours.' },
  ORDER_SLOT_NOTICE_INVALID: { status: 400, message: 'Choose a valid pickup time at least 30 minutes from now.' },
  ORDER_SLOT_FULL: { status: 409, message: 'That pickup time is full. Choose another time.' },
  ORDER_IDEMPOTENCY_CONFLICT: { status: 409, message: 'This order could not be submitted. Please start again.' },
  ORDER_PHONE_LIMIT: { status: 429, message: 'Too many orders for this phone number. Please try again later.' },
};

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405);
  }

  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (contentLength > 32_768) {
    return jsonResponse({ error: 'Order request is too large.' }, 413);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: 'Check your order details and try again.' }, 400);
  }
  if (JSON.stringify(payload).length > 32_768) {
    return jsonResponse({ error: 'Order request is too large.' }, 413);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: 'Order submission is temporarily unavailable.' }, 503);
  }

  let response: Response;
  try {
    response = await fetch(`${supabaseUrl}/rest/v1/rpc/submit_pickup_order`, {
      method: 'POST',
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ p_request: payload }),
    });
  } catch {
    return jsonResponse({ error: 'Order submission is temporarily unavailable.' }, 503);
  }

  if (!response.ok) {
    const error = await response.json().catch(() => null) as { message?: string } | null;
    const mapped = publicErrors[error?.message ?? ''];
    if (mapped) return jsonResponse({ error: mapped.message }, mapped.status);
    return jsonResponse({ error: 'Order submission is temporarily unavailable.' }, 503);
  }

  const confirmation = await response.json().catch(() => null);
  if (
    !confirmation ||
    typeof confirmation.orderId !== 'string' ||
    typeof confirmation.confirmationNumber !== 'string'
  ) {
    return jsonResponse({ error: 'Order submission is temporarily unavailable.' }, 503);
  }
  return jsonResponse({
    orderId: confirmation.orderId,
    confirmationNumber: confirmation.confirmationNumber,
    duplicate: confirmation.duplicate === true,
  }, 200);
});

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
