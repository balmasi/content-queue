type Personality = {
  name: string;
  tonePreset: string;
  toneRules: string;
  styleNotes: string;
  structureTemplate?: string;
};

export function generateDraftFromItem(input: {
  url: string;
  comment: string;
  personality: Personality;
}) {
  const { url, comment, personality } = input;

  return `Hook line 1: Most people miss this when they try to grow on LinkedIn.\nHook line 2: I tested a simpler approach and the results surprised me.\n\nFrom: ${url}\n\nCore angle: ${comment}\n\nVoice profile: ${personality.name} (${personality.tonePreset})\nTone rules: ${personality.toneRules}\nStyle notes: ${personality.styleNotes}\n\nStructure guide:\n${personality.structureTemplate ?? ""}\n\nCTA: How are you currently structuring your posts to earn the \"See more\" click?`;
}
