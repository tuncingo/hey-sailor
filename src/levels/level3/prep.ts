export const PREP = ['weather', 'crew', 'lifejackets', 'engine', 'halyard', 'sheets', 'fenders', 'radio', 'safety', 'lines'] as const;
export type PrepId = (typeof PREP)[number];
