/**
 * Employee portraits: stand-in stock photos of real people, used under the Unsplash License
 * (https://unsplash.com/license). The people in them are not Northwind Labs staff; every name,
 * title and salary in this demo is fictional. Self-hosted in src/assets/people (128px WebP,
 * face-centred), credited on the Credits page.
 */
const files = import.meta.glob<string>('../assets/people/*.webp', { eager: true, query: '?url', import: 'default' })

const bySlug: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.split('/').pop()!.replace('.webp', ''), url]),
)

/** "Inês Ferreira" → "ines-ferreira" */
export const personSlug = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')

export function portraitFor(name: string): string | undefined {
  return bySlug[personSlug(name)]
}

/** Unsplash photo id for each portrait (images.unsplash.com/<id>). */
export const portraitSources: Record<string, string> = {
  'alex-morgan': 'photo-1472099645785-5658abf4ff4e',
  'priya-shah': 'photo-1592621385612-4d7129426394',
  'sam-rivera': 'photo-1500648767791-00dcc994a43e',
  'dana-lee': 'photo-1614644147724-2d4785d69962',
  'nina-patel': 'photo-1567532939604-b6b5b0db2604',
  'emily-zhang': 'photo-1534528741775-53994a69daeb',
  'leo-park': 'photo-1507003211169-0a1dd7228f2d',
  'tom-whitaker': 'photo-1560250097-0b93528c311a',
  'owen-price': 'photo-1570295999919-56ceb5ecca61',
  'jordan-blake': 'photo-1566492031773-4f4e44671857',
  'lauren-byrne': 'photo-1508214751196-bcfd4ca60f91',
  'olivia-hughes': 'photo-1438761681033-6461ffad8d80',
  'maria-costa': 'photo-1544005313-94ddf0286df2',
  'ines-ferreira': 'photo-1573497019940-1c28c88b4f3e',
  'chris-allen': 'photo-1531427186611-ecfd6d936c79',
  'hannah-wright': 'photo-1546961329-78bef0414d7c',
  'ana-ribeiro': 'photo-1531123897727-8f129e1688ce',
  'lucas-almeida': 'photo-1595152772835-219674b2a8a6',
  'beatriz-santos': 'photo-1494790108377-be9c29b29330',
  'grace-okafor': 'photo-1573496359142-b8d87734a5a2',
}
