import { BarChart3, Code2, Flag, GraduationCap, LifeBuoy, Palette, Server, ShieldCheck, type LucideIcon } from 'lucide-react';

/** One icon per job, a quick landmark in the list. Read by the career path pages and their share images. */
export const PATH_ICONS: Record<string, LucideIcon> = {
  developpeur: Code2,
  'admin-systeme-devops': Server,
  data: BarChart3,
  cybersecurite: ShieldCheck,
  'hacking-ethique': Flag,
  'support-informatique': LifeBuoy,
  'creatifs-bureautique': Palette,
  'enseignants-etudiants': GraduationCap,
};
