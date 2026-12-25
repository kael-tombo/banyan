import { describe, expect, it } from "vitest";
import { brandVoiceSchema, messagingRules, readBrandVoice, tonesOf } from "@/lib/brand-voice";
import { generateContent } from "@/lib/ai/generate";
import { bannedTerms, checkDraft } from "@/lib/content/checks";
import type { AIProvider } from "@/lib/ai/provider";

const voice = { tone: "direct, warm", language: "English", avoid: "revolutionary, guaranteed", dos: "- Open with the problem\nName the price", donts: "Mention competitors", guidelines: "We write\n\nlike we talk." };

describe("brand voice (US-026)", () => {
  it("takes up to three tones", () => {
    expect(brandVoiceSchema.safeParse({ tone: "direct, warm, dry", language: "English" }).success).toBe(true);
    const four = brandVoiceSchema.safeParse({ tone: "direct, warm, dry, bold", language: "English" });
    expect(four.error?.issues[0].message).toBe("Choose at most 3 tones.");
    expect(tonesOf("direct; warm,, dry ")).toEqual(["direct", "warm", "dry"]);
  });

  it("reads stored JSON defensively", () => {
    expect(readBrandVoice('{"tone":"dry","cta":3}')).toEqual({ tone: "dry" });
    for (const raw of ["nope", "null", "[1]", "", null]) expect(readBrandVoice(raw)).toEqual({});
  });

  it("turns the lists into rules, and says nothing when there are none", () => {
    expect(messagingRules(voice)).toEqual([
      "Messaging, always: Open with the problem; Name the price",
      "Messaging, never: Mention competitors",
      "Brand guidelines: We write like we talk.",
    ]);
    expect(messagingRules({ tone: "dry" })).toEqual([]);
  });

  it("reaches the writer, and a draft that breaks a ban is flagged", async () => {
    let seen = "";
    const body = "Acme is a revolutionary way to send an invoice before your coffee goes cold.";
    const provider = {
      name: "test",
      complete: async (req: { user: string }) => {
        seen = req.user;
        return { text: body, usage: { provider: "test", model: "test" } };
      },
    } as unknown as AIProvider;
    const out = await generateContent({ channel: "linkedin", format: "insight", profile: { name: "Acme", description: "Invoices.", valueProp: "Fast.", audience: "Freelancers" }, brandVoice: voice, provider });
    for (const part of ["revolutionary, guaranteed", "Open with the problem", "Mention competitors", "like we talk"]) expect(seen).toContain(part);
    expect(checkDraft({ channel: "linkedin", format: "insight", body: out.body, banned: bannedTerms(voice.avoid) })).toMatchObject([{ code: "banned_term", term: "revolutionary" }]);
  });
});
