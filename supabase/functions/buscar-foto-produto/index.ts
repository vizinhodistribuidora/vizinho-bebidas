import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const functionName = "buscar-foto-produto";
const openRouterUrl = "https://openrouter.ai/api/v1/chat/completions";
const model = "openai/gpt-6-luna";
const adminIds = new Set([
  "622d44a0-701b-4918-9e89-8b682b25ce9d",
  "9d468f20-bf5e-4d3c-9dd9-04ba399d1641",
]);
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type ProductInput = {
  id?: string;
  nome?: string;
  name?: string;
  marca?: string;
  brand?: string;
  volume?: string;
  unidade?: string;
  categoria?: string;
  category?: string;
};

type ImageCandidate = { url: string; context: string };

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function parseModelJson(content: string): Record<string, unknown> {
  const cleaned = content.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  return JSON.parse(cleaned) as Record<string, unknown>;
}

async function askOpenRouter(apiKey: string, system: string, user: string) {
  const response = await fetch(openRouterUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://vizinhodistribuidora.com.br",
      "X-Title": "Vizinho Distribuidora - fotos de produtos",
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      messages: [{ role: "system", content: system }, { role: "user", content: user }],
    }),
    signal: AbortSignal.timeout(25000),
  });
  if (!response.ok) {
    const details = (await response.text()).slice(0, 500);
    throw new Error(`OpenRouter retornou ${response.status}: ${details}`);
  }
  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) throw new Error("OpenRouter não retornou uma resposta utilizável.");
  return content;
}

function isAllowedImageUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    const host = url.hostname.toLowerCase();
    if (!host.includes(".") || host.includes(":")) return false;
    if (/^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)) return false;
    if (/(^|\.)(google|gstatic|googleusercontent)\./.test(host)) return false;
    if (/(logo|icon|favicon|sprite|avatar|placeholder|google)/i.test(url.pathname)) return false;
    return true;
  } catch {
    return false;
  }
}

async function hasPublicDns(host: string): Promise<boolean> {
  try {
    const addresses = await Promise.all([
      Deno.resolveDns(host, "A").catch(() => [] as string[]),
      Deno.resolveDns(host, "AAAA").catch(() => [] as string[]),
    ]);
    const resolved = addresses.flat();
    if (!resolved.length) return false;
    return resolved.every((address) => {
      if (address.includes(":")) return /^2[0-9a-f]{3}:|^3[0-9a-f]{3}:/i.test(address) && !/^2001:db8:/i.test(address);
      const octets = address.split(".").map(Number);
      if (octets.length !== 4 || octets.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
      const [first, second] = octets;
      return first !== 0 && first !== 10 && first !== 127 && first < 224 &&
        !(first === 100 && second >= 64 && second <= 127) &&
        !(first === 169 && second === 254) &&
        !(first === 172 && second >= 16 && second <= 31) &&
        !(first === 192 && second === 168);
    });
  } catch {
    return false;
  }
}

function extractBingCandidates(html: string): ImageCandidate[] {
  const candidates: ImageCandidate[] = [];
  const seen = new Set<string>();
  const normalizedHtml = html.replaceAll("&quot;", '"').replaceAll("&amp;", "&").replaceAll("&#92;", "\\");
  for (const match of normalizedHtml.matchAll(/"murl"\s*:\s*"((?:\\.|[^"\\])*)"/g)) {
    try {
      const url = JSON.parse(`"${match[1]}"`) as string;
      if (!seen.has(url) && isAllowedImageUrl(url)) {
        seen.add(url);
        candidates.push({ url, context: "" });
      }
      if (candidates.length >= 15) break;
    } catch {
      continue;
    }
  }
  return candidates;
}

async function searchGoogleImages(query: string): Promise<ImageCandidate[]> {
  const searchUrl = new URL("https://www.google.com/search");
  searchUrl.searchParams.set("tbm", "isch");
  searchUrl.searchParams.set("q", query);
  const response = await fetch(searchUrl, {
    headers: { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36" },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) return [];
  const html = (await response.text())
    .replace(/\\u003a/gi, ":")
    .replace(/\\u002f/gi, "/")
    .replace(/\\u003d/gi, "=")
    .replace(/\\u0026/gi, "&")
    .replaceAll("\\/", "/")
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"');
  const candidates: ImageCandidate[] = [];
  const seen = new Set<string>();
  for (const match of html.matchAll(/https?:\/\/[^\s"'<>\\]{8,800}/g)) {
    let url = match[0].replace(/[),;]+$/, "");
    try {
      url = decodeURIComponent(url);
    } catch {
      continue;
    }
    if (!seen.has(url) && isAllowedImageUrl(url)) {
      seen.add(url);
      candidates.push({ url, context: "" });
    }
    if (candidates.length >= 30) break;
  }
  return candidates;
}

async function searchDuckDuckGoImages(query: string): Promise<ImageCandidate[]> {
  const searchUrl = new URL("https://duckduckgo.com/");
  searchUrl.searchParams.set("q", query);
  searchUrl.searchParams.set("iax", "images");
  searchUrl.searchParams.set("ia", "images");
  const page = await fetch(searchUrl, {
    headers: { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36" },
    signal: AbortSignal.timeout(15000),
  });
  if (!page.ok) return [];
  const html = await page.text();
  const token = html.match(/vqd\s*=\s*["']([^"']+)["']/)?.[1]
    ?? html.match(/["']?vqd["']?\s*[:=]\s*["']([^"']+)["']/)?.[1]
    ?? html.match(/[?&]vqd=([^&"']+)/)?.[1];
  if (!token) return [];

  const apiUrl = new URL("https://duckduckgo.com/i.js");
  apiUrl.searchParams.set("l", "us-en");
  apiUrl.searchParams.set("o", "json");
  apiUrl.searchParams.set("q", query);
  apiUrl.searchParams.set("vqd", token);
  apiUrl.searchParams.set("f", ",,,,,");
  apiUrl.searchParams.set("p", "1");
  const response = await fetch(apiUrl, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; VizinhoProductImageBot/1.0)",
      Referer: searchUrl.href,
    },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) return [];
  const data = await response.json();
  const candidates: ImageCandidate[] = [];
  const seen = new Set<string>();
  for (const result of data.results ?? []) {
    const url = typeof result.image === "string" ? result.image : "";
    if (url && !seen.has(url) && isAllowedImageUrl(url)) {
      seen.add(url);
      candidates.push({ url, context: String(result.title ?? "").slice(0, 180) });
    }
    if (candidates.length >= 15) break;
  }
  return candidates;
}

async function validateImage(url: string): Promise<boolean> {
  try {
    let currentUrl = url;
    for (let redirects = 0; redirects <= 3; redirects += 1) {
      if (!isAllowedImageUrl(currentUrl)) return false;
      const parsed = new URL(currentUrl);
      if (!(await hasPublicDns(parsed.hostname))) return false;
      const response = await fetch(currentUrl, {
        method: "GET",
        headers: { Range: "bytes=0-1023", "User-Agent": "Mozilla/5.0 VizinhoProductImageBot/1.0" },
        redirect: "manual",
        signal: AbortSignal.timeout(7000),
      });
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        await response.body?.cancel();
        if (!location || redirects === 3) return false;
        currentUrl = new URL(location, currentUrl).href;
        continue;
      }
      const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
      await response.body?.cancel();
      return response.ok && contentType.startsWith("image/");
    }
    return false;
  } catch {
    return false;
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Use o método POST." }, 405);

  try {
    const authorization = req.headers.get("Authorization");
    const token = authorization?.replace(/^Bearer\s+/i, "");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!token || !supabaseUrl || !supabaseKey) return jsonResponse({ error: "Sessão administrativa inválida." }, 401);
    const supabase = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: userData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !userData.user || !adminIds.has(userData.user.id)) {
      return jsonResponse({ error: "Acesso não autorizado para buscar fotos." }, 403);
    }

    const apiKey = Deno.env.get("vz_funcinterna_key");
    if (!apiKey) return jsonResponse({ error: "Secret vz_funcinterna_key não está configurado nas Edge Functions." }, 500);

    const body = await req.json();
    const product = body.product as ProductInput | undefined;
    const productName = (product?.nome ?? product?.name)?.trim();
    if (!productName) return jsonResponse({ error: "Informe o nome do produto." }, 400);

    const productContext = {
      nome: productName,
      marca: product?.marca ?? product?.brand ?? "",
      volume: product?.volume ?? product?.unidade ?? "",
      categoria: product?.categoria ?? product?.category ?? "",
    };
    const queryResult = parseModelJson(await askOpenRouter(
      apiKey,
      'Gere uma consulta curta para encontrar a foto comercial real deste produto. Priorize nome, marca, volume e embalagem; contexto de foto de catálogo com o produto isolado, frontal e fundo limpo. Responda somente JSON válido: {"query":"..."}.',
      JSON.stringify(productContext),
    ));
    const query = typeof queryResult.query === "string" ? queryResult.query.trim() : "";
    if (!query) return jsonResponse({ error: "A OpenRouter não conseguiu gerar uma busca para este produto." }, 502);

    let bingCandidates: ImageCandidate[] = [];
    try {
      const searchResponse = await fetch(`https://www.bing.com/images/search?q=${encodeURIComponent(query)}&form=HDRSC3`, {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; VizinhoProductImageBot/1.0)" },
        signal: AbortSignal.timeout(15000),
      });
      if (searchResponse.ok) bingCandidates = extractBingCandidates(await searchResponse.text());
    } catch (error) {
      console.warn(`[${functionName}] busca Bing indisponível; tentando provedor alternativo`, { error: error instanceof Error ? error.message : String(error) });
    }

    let candidates = bingCandidates;
    if (candidates.length < 3) {
      try {
        const googleCandidates = await searchGoogleImages(query);
        const merged = new Map([...candidates, ...googleCandidates].map((candidate) => [candidate.url, candidate]));
        candidates = [...merged.values()].slice(0, 20);
      } catch (error) {
        console.warn(`[${functionName}] busca Google Imagens indisponível`, { error: error instanceof Error ? error.message : String(error) });
      }
    }
    if (candidates.length < 3) {
      try {
        const alternateCandidates = await searchDuckDuckGoImages(query);
        const merged = new Map([...candidates, ...alternateCandidates].map((candidate) => [candidate.url, candidate]));
        candidates = [...merged.values()].slice(0, 20);
      } catch (error) {
        console.warn(`[${functionName}] busca DuckDuckGo indisponível`, { error: error instanceof Error ? error.message : String(error) });
      }
    }
    if (!candidates.length) return jsonResponse({ error: "Os provedores de busca não retornaram candidatos de imagem para este produto.", query }, 404);

    const shortlist = candidates.slice(0, 5).map((candidate) => candidate.url);
    let selectedCandidate: ImageCandidate | undefined;
    try {
      const selection = parseModelJson(await askOpenRouter(
        apiKey,
        'Escolha apenas uma URL candidata que pareça ser a foto real do produto exato, não logo, ícone, embalagem genérica ou imagem de outro volume. Use apenas uma URL que apareça exatamente na lista. Responda somente JSON válido: {"url":"URL exata ou string vazia"}.',
        JSON.stringify({ produto: productContext, candidatos: candidates }),
      ));
      const proposedUrl = typeof selection.url === "string" ? selection.url : "";
      selectedCandidate = candidates.find((candidate) => candidate.url === proposedUrl);
    } catch (error) {
      console.warn(`[${functionName}] não foi possível classificar candidatos; validando em ordem`, { error: error instanceof Error ? error.message : String(error) });
    }

    if (selectedCandidate && await validateImage(selectedCandidate.url)) {
      return jsonResponse({ url: selectedCandidate.url, candidates: shortlist, query });
    }
    for (const candidate of candidates) {
      if (candidate.url !== selectedCandidate?.url && await validateImage(candidate.url)) {
        return jsonResponse({ url: candidate.url, candidates: shortlist, query });
      }
    }
    return jsonResponse({ error: "Nenhuma URL candidata passou na validação de imagem.", candidates: shortlist, query }, 404);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro inesperado ao buscar a foto.";
    console.error(`[${functionName}] falha ao buscar imagem`, { error: message });
    return jsonResponse({ error: message }, 502);
  }
});
