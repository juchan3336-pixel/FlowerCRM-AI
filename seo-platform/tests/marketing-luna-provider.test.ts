import { describe, expect, it, vi } from "vitest"
import { requestOpenAiJson, resolveMarketingAiSelection, worstCaseDraftCostUsd } from "@/lib/marketing/ai/provider"

describe("GPT-6 Luna marketing adapter", () => {
  it("requires known pricing and preserves the worst-case draft reserve", () => {
    expect(resolveMarketingAiSelection({ MARKETING_AI_PROVIDER: "openai", OPENAI_API_KEY: "fixture", OPENAI_MODEL: "gpt-6-luna" })).toMatchObject({ kind: "openai", model: "gpt-6-luna" })
    expect(worstCaseDraftCostUsd("gpt-6-luna")).toBe(0.0041)
    expect(worstCaseDraftCostUsd("unknown-model")).toBeNull()
  })

  it("uses a marketing-only override, falls back when blank, and rejects an invalid override", () => {
    const env = { MARKETING_AI_PROVIDER: "openai", OPENAI_API_KEY: "fixture", OPENAI_MODEL: "gpt-4.1-mini" }
    expect(resolveMarketingAiSelection({ ...env, MARKETING_OPENAI_MODEL: " gpt-6-luna " })).toMatchObject({ kind: "openai", model: "gpt-6-luna" })
    expect(resolveMarketingAiSelection({ ...env, MARKETING_OPENAI_MODEL: " " })).toMatchObject({ kind: "openai", model: "gpt-4.1-mini" })
    expect(resolveMarketingAiSelection({ ...env, MARKETING_OPENAI_MODEL: "invalid" })).toEqual({ kind: "misconfigured", reason: "model-price-unknown" })
  })

  it.each(["gpt-6-luna", "gpt-4.1-mini"])("sends the right Chat Completions parameters and parses usage for %s", async (model) => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({
      choices: [{ message: { content: '{"title":"Fixture","body":"Draft"}' } }],
      usage: { prompt_tokens: 321, completion_tokens: 42 },
    })))
    const out = await requestOpenAiJson({ apiKey: "fixture", model, fetchImpl }, [{ role: "user", content: "Return JSON." }], 900)
    const body = JSON.parse(String(fetchImpl.mock.calls[0]?.[1]?.body))
    expect(body).toMatchObject({ model, response_format: { type: "json_object" } })
    if (model === "gpt-6-luna") {
      expect(body).toMatchObject({ reasoning_effort: "none", max_completion_tokens: 900 })
      expect(body).not.toHaveProperty("max_tokens")
      expect(body).not.toHaveProperty("temperature")
    } else {
      expect(body).toMatchObject({ temperature: 0.6, max_tokens: 900 })
      expect(body).not.toHaveProperty("max_completion_tokens")
    }
    expect(out).toEqual({ content: '{"title":"Fixture","body":"Draft"}', usage: { inputTokens: 321, outputTokens: 42 } })
  })
})
