export type AiConfig = {
  autoReplyEnabled: boolean;
  autoReplyScope: 'all' | 'selected';
  autoReplyContactIds: number[];
};

export function normalizeAiConfig(value: unknown): AiConfig {
  const data = value && typeof value === 'object' ? value as Partial<AiConfig> : {};
  return {
    autoReplyEnabled: data.autoReplyEnabled === true,
    autoReplyScope: data.autoReplyScope === 'selected' ? 'selected' : 'all',
    autoReplyContactIds: Array.isArray(data.autoReplyContactIds)
      ? [...new Set(data.autoReplyContactIds.map(Number).filter(id => Number.isSafeInteger(id) && id > 0))] : [],
  };
}

export function canAutoReply(config: AiConfig, _contactId: number, mode: string, optedIn = false): boolean {
  // Legacy global target lists never grant or veto the explicit contact switch.
  return config.autoReplyEnabled === true && optedIn === true
    && (mode === 'auto_reply' || mode === 'suggest_reply');
}
