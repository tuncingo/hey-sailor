import type { RouteDef } from '../geo';
import upcoming from './upcoming.json';

// Every routes/*.json file is a route (loaded at build time); upcoming.json only lists the ids shown as "coming soon".
const mods = import.meta.glob('./*.json', { eager: true, import: 'default' }) as Record<string, unknown>;
export const ROUTES: RouteDef[] = Object.entries(mods).filter(([k]) => !k.endsWith('upcoming.json')).map(([, v]) => v as RouteDef).sort((a, b) => a.id.localeCompare(b.id));
export const UPCOMING: string[] = upcoming;
export const routeById = (id: string) => ROUTES.find((r) => r.id === id);
