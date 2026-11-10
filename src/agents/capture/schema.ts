// CAPTURE AGENT: the exact answer shape the AI must return.
export const TYPES = [
  "App Concept",
  "Observed Problem",
  "Market Trend",
  "Business Model",
  "Signal/Evidence",
  "Inspiration",
] as const;
export const LENSES = ["Aesthetics", "Customer Insight", "Global", "Monetization", "Tech/AI"] as const;
export const SIGNALS = ["pain", "spend", "workaround", "trend"] as const;
export const ROLES = ["reference", "idea", "model", "blueprint", "evidence"] as const;

export type CaptureResult = {
  images: { index: number; extracted_text: string; diagram_description: string; image_description: string }[];
  title: string;
  summary: string;
  language: "ko" | "en" | "mixed";
  type: (typeof TYPES)[number];
  type_confidence: number;
  lenses: { lens: (typeof LENSES)[number]; sub_tags: string[]; confidence: number }[];
  topics: { name_en: string; name_ko: string; confidence: number }[];
  signals: (typeof SIGNALS)[number][];
  why_question: string;
  themes: { name: string; confidence: number }[];
  why_polished: string;
  role: (typeof ROLES)[number];
  role_confidence: number;
  related: { ref: number; label: "supports" | "contradicts" | "causes" | "related"; reason: string; confidence: number }[];
};

export const CAPTURE_SCHEMA = {
  type: "object",
  properties: {
    images: {
      type: "array",
      items: {
        type: "object",
        properties: {
          index: { type: "integer" },
          extracted_text: { type: "string" },
          diagram_description: { type: "string" },
          image_description: { type: "string" },
        },
        required: ["index", "extracted_text", "diagram_description", "image_description"],
      },
    },
    title: { type: "string" },
    summary: { type: "string" },
    language: { type: "string", enum: ["ko", "en", "mixed"] },
    type: { type: "string", enum: [...TYPES] },
    type_confidence: { type: "number" },
    lenses: {
      type: "array",
      maxItems: 3,
      items: {
        type: "object",
        properties: {
          lens: { type: "string", enum: [...LENSES] },
          sub_tags: { type: "array", items: { type: "string" } },
          confidence: { type: "number" },
        },
        required: ["lens", "sub_tags", "confidence"],
      },
    },
    topics: {
      type: "array",
      maxItems: 5,
      items: {
        type: "object",
        properties: {
          name_en: { type: "string" },
          name_ko: { type: "string" },
          confidence: { type: "number" },
        },
        required: ["name_en", "name_ko", "confidence"],
      },
    },
    signals: { type: "array", items: { type: "string", enum: [...SIGNALS] } },
    why_question: { type: "string" },
    role: { type: "string", enum: [...ROLES] },
    role_confidence: { type: "number" },
    related: {
      type: "array",
      maxItems: 3,
      items: {
        type: "object",
        properties: {
          ref: { type: "integer" },
          label: { type: "string", enum: ["supports", "contradicts", "causes", "related"] },
          reason: { type: "string" },
          confidence: { type: "number" },
        },
        required: ["ref", "label", "reason", "confidence"],
      },
    },
    why_polished: { type: "string" },
    themes: {
      type: "array",
      maxItems: 2,
      items: {
        type: "object",
        properties: { name: { type: "string" }, confidence: { type: "number" } },
        required: ["name", "confidence"],
      },
    },
  },
  required: ["images", "title", "summary", "language", "type", "type_confidence", "lenses", "topics", "signals", "why_question", "themes", "why_polished", "role", "role_confidence", "related"],
} as const;
