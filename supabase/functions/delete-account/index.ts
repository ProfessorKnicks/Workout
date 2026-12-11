import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return Response.json({ error: 'Method not allowed.' }, { status: 405, headers: corsHeaders })

  const authorization = request.headers.get('Authorization')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const publishableKey = Deno.env.get('SUPABASE_ANON_KEY')
  if (!authorization?.startsWith('Bearer ') || !serviceKey || !supabaseUrl || !publishableKey) {
    return Response.json({ error: 'Account deletion is not configured.' }, { status: 401, headers: corsHeaders })
  }

  const token = authorization.slice('Bearer '.length)
  const userClient = createClient(supabaseUrl, publishableKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data: { user }, error: userError } = await userClient.auth.getUser(token)
  if (userError || !user) return Response.json({ error: 'Your session is invalid. Sign in again.' }, { status: 401, headers: corsHeaders })

  const { confirm } = await request.json().catch(() => ({ confirm: false }))
  if (confirm !== true) return Response.json({ error: 'Explicit confirmation is required.' }, { status: 400, headers: corsHeaders })

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const { error } = await admin.auth.admin.deleteUser(user.id)
  if (error) return Response.json({ error: 'Could not delete the account. Please try again.' }, { status: 500, headers: corsHeaders })
  return Response.json({ success: true }, { headers: corsHeaders })
})
