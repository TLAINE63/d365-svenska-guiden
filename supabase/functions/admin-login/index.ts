import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { EMAIL_OWNER } from "../_shared/email-branding.ts";

// Rate limiting for brute-force protection
const loginRateLimitMap = new Map<string, { count: number; resetTime: number }>();
const LOGIN_RATE_LIMIT = 5; // Max attempts per window
const LOGIN_RATE_WINDOW_MS = 5 * 60 * 1000; // 5 minutes

function isLoginRateLimited(ip: string): boolean {
  const now = Date.now();
  const record = loginRateLimitMap.get(ip);
  
  if (!record || now > record.resetTime) {
    loginRateLimitMap.set(ip, { count: 1, resetTime: now + LOGIN_RATE_WINDOW_MS });
    return false;
  }
  
  if (record.count >= LOGIN_RATE_LIMIT) {
    return true;
  }
  
  record.count++;
  return false;
}

// Check if origin is allowed
function isAllowedOrigin(origin: string): boolean {
  if (!origin) return false;
  
  const allowedDomains = [
    "https://d365.se",
    "https://www.d365.se",
    "https://d365-svenska-guiden.lovable.app",
    "http://localhost:5173",
    "http://localhost:8080",
  ];
  
  if (allowedDomains.includes(origin)) return true;
  
  // Allow all Lovable preview domains
  if (origin.match(/^https:\/\/[a-z0-9-]+\.lovableproject\.com$/)) return true;
  if (origin.match(/^https:\/\/[a-z0-9-]+\.lovable\.app$/)) return true;
  
  return false;
}

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const allowedOrigin = isAllowedOrigin(origin) ? origin : "https://d365.se";
  
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
}

// JWT token generation using HMAC-SHA256
async function createJWT(payload: Record<string, unknown>, secret: string, expiresInMs: number): Promise<string> {
  const header = { alg: "HS256", typ: "JWT" };
  const now = Math.floor(Date.now() / 1000);
  
  const fullPayload = {
    ...payload,
    iat: now,
    exp: now + Math.floor(expiresInMs / 1000),
  };
  
  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(fullPayload));
  const dataToSign = `${encodedHeader}.${encodedPayload}`;
  
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(dataToSign));
  const encodedSignature = base64UrlEncode(String.fromCharCode(...new Uint8Array(signature)));
  
  return `${dataToSign}.${encodedSignature}`;
}

function base64UrlEncode(str: string): string {
  const base64 = btoa(str);
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// JWT expiration time: 8 hours
const JWT_EXPIRES_IN_MS = 8 * 60 * 60 * 1000;

serve(async (req: Request): Promise<Response> => {
  const corsHeaders = getCorsHeaders(req);
  
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Använd POST." }), {
      status: 405, headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }

  try {
    const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    
    if (isLoginRateLimited(clientIp)) {
      console.log("Rate limited login attempt");
      return new Response(
        JSON.stringify({ error: "För många inloggningsförsök. Försök igen om 5 minuter." }),
        { status: 429, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const body = await req.json().catch(() => null);
    const password = body?.password;
    if (typeof password !== "string" || !password || password.length > 1024) {
      return new Response(JSON.stringify({ error: "Ange ett giltigt lösenord." }), {
        status: 400, headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    // Get or generate JWT secret (using service role key as base)
    const JWT_SECRET = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const url = Deno.env.get("SUPABASE_URL");
    if (!JWT_SECRET || !url) {
      console.error("JWT secret not available");
      return new Response(
        JSON.stringify({ error: "Inloggningen är inte tillgänglig just nu." }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Authenticate the owner's existing personal account, not a shared password.
    // Keep this auth client separate so role reads always use the service client.
    const auth = createClient(url, JWT_SECRET, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error: loginError } = await auth.auth.signInWithPassword({ email: EMAIL_OWNER, password });
    if (loginError || !data.user) {
      return new Response(
        JSON.stringify({ error: "Ogiltigt lösenord" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const db = createClient(url, JWT_SECRET, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: roles, error: roleError } = await db.from("user_roles")
      .select("role").eq("user_id", data.user.id).eq("role", "admin");
    if (roleError || !roles?.length) {
      return new Response(JSON.stringify({ error: "Kontot saknar administratörsbehörighet." }), {
        status: 403, headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    // Generate JWT token
    const token = await createJWT(
      { role: "admin", sub: data.user.id, ip: clientIp },
      JWT_SECRET,
      JWT_EXPIRES_IN_MS
    );

    console.log("Admin login successful");

    return new Response(
      JSON.stringify({ 
        success: true,
        token,
        expiresIn: JWT_EXPIRES_IN_MS,
        message: "Inloggning lyckades"
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: unknown) {
    console.error("admin-login failed");
    const corsHeaders = getCorsHeaders(req);
    return new Response(
      JSON.stringify({ error: "Inloggningen kunde inte genomföras." }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
});
