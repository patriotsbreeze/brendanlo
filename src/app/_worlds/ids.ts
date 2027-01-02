/** The projects every version shows, in order. Small enough for a client to import. */
export const STORY_IDS = ["vizweight", "sidewalk", "healthar", "pickle-ai", "resource", "proteus", "trading"] as const;
export type StoryId = (typeof STORY_IDS)[number];
