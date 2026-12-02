export type SifaloResponse = {
  code?: string | number;
  sid?: string;
  response?: string | null;
  status?: string;
  amount?: string | number;
  currency?: string;
};

export function createSifaloBasicAuthHeader(apiUser: string, apiKey: string): string {
  const credentials = Buffer.from(`${apiUser}:${apiKey}`, "utf8").toString("base64");
  return `Basic ${credentials}`;
}

export function parseSifaloResponse(rawBody: string): SifaloResponse | null {
  try {
    const parsed: unknown = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    return parsed as SifaloResponse;
  } catch {
    return null;
  }
}

export function sanitizeSifaloResponse(
  value: unknown,
  secrets: readonly (string | undefined)[]
): string | null {
  if (typeof value !== "string" || !value.trim()) return null;

  let sanitized = value.trim();
  for (const secret of secrets) {
    if (secret) sanitized = sanitized.split(secret).join("[REDACTED]");
  }

  return sanitized
    .replace(/(authorization\s*[:=]\s*basic\s+)[a-z0-9+/=]+/gi, "$1[REDACTED]")
    .replace(/((?:api[_ -]?key|password|token)\s*[:=]\s*)["']?[^,\s;"']+/gi, "$1[REDACTED]")
    .replace(/\b(?:su|sp)_[a-z0-9_-]+\b/gi, "[REDACTED]")
    .replace(/\b\d{8,}\b/g, "[REDACTED]")
    .slice(0, 500);
}

const gateways: Record<string, string> = {
  zaad: "waafi",
  waafi: "waafi",
  premier_wallet: "pbwallet",
  edahab: "edahab",
};

export function getSifaloGateway(paymentMethod: string): string | undefined {
  return gateways[paymentMethod];
}

export function getSifaloFailureMessage(
  code: string,
  response: string | null | undefined
): string {
  if (code === "0") {
    return "SifaloPay rejected the API username or key. Use credentials that match the configured staging or live endpoint.";
  }
  if (code === "404") {
    return "SifaloPay rejected the charge because a required field is missing or empty.";
  }
  if (response?.trim()) return response.trim();
  return "SifaloPay did not accept the payment. Verify its status before retrying.";
}
