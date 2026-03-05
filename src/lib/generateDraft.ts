type Personality = {
  name: string;
  tonePreset: string;
  toneRules: string;
  styleNotes: string;
};

type PostTemplate = {
  name: string;
  prompt: string;
};

export function generateDraftFromItem(input: {
  url: string;
  comment: string;
  personality: Personality;
  postTemplate: PostTemplate;
}) {
  const { url, comment, personality, postTemplate } = input;

  return `Use this source URL for context: ${url}\nCore angle from user: ${comment}\n\nPersona (${personality.name} / ${personality.tonePreset}):\n${personality.toneRules}\n${personality.styleNotes}\n\nPost template (${postTemplate.name}):\n${postTemplate.prompt}\n\nNow write one polished LinkedIn post.`;
}
