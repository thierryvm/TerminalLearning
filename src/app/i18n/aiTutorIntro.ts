/**
 * The first words a learner reads when opening the AI tutor, in each language.
 * A beginner who does not know what a terminal is yet should understand that
 * the tutor is optional, what a key is, and how to get one, without reading
 * the full guide. Guarded by src/test/ai/AiTutorIntro.test.tsx.
 */
import type { Locale } from './locale';

export interface AiTutorIntroCopy {
  optionalTitle: string;
  optionalBody: string;
  notNow: string;
  stepsSummary: string;
  steps: { text: string; link?: { href: string; label: string } }[];
  cost: string;
  guide: string;
}

const fr: AiTutorIntroCopy = {
  optionalTitle: 'Le tuteur IA est un bonus facultatif.',
  optionalBody:
    'Les leçons, les exercices et le terminal marchent sans lui. Tu peux fermer ce panneau et y revenir quand tu veux.',
  notNow: 'Pas maintenant',
  stepsSummary: 'Comment ça marche, en 3 étapes (environ 5 minutes)',
  steps: [
    {
      text: 'Crée un compte chez un fournisseur d’IA. Le plus simple : OpenRouter.',
      link: { href: 'https://openrouter.ai/keys', label: 'openrouter.ai/keys' },
    },
    {
      text: 'Clique sur « Create Key ». Il te donne une clé : un long code secret, comme une carte de bibliothèque. Garde-la pour toi, comme un mot de passe.',
    },
    {
      text: 'Colle-la ici une seule fois. Elle reste dans ce navigateur : Terminal Learning ne la voit jamais.',
    },
  ],
  cost:
    'Tu paies le fournisseur directement, selon tes questions (souvent quelques centimes) ; Terminal Learning ne touche rien.',
  guide: 'Guide complet (5 min)',
};

const en: AiTutorIntroCopy = {
  optionalTitle: 'The AI tutor is an optional extra.',
  optionalBody:
    'Lessons, exercises and the terminal all work without it. You can close this panel and come back whenever you like.',
  notNow: 'Not now',
  stepsSummary: 'How it works, in 3 steps (about 5 minutes)',
  steps: [
    {
      text: 'Create an account with an AI provider. The simplest one: OpenRouter.',
      link: { href: 'https://openrouter.ai/keys', label: 'openrouter.ai/keys' },
    },
    {
      text: 'Click “Create Key”. It gives you a key: a long secret code, like a library card. Keep it to yourself, like a password.',
    },
    {
      text: 'Paste it here once. It stays in this browser: Terminal Learning never sees it.',
    },
  ],
  cost:
    'You pay the provider directly, per question (often a few cents); Terminal Learning takes nothing.',
  guide: 'Full guide (5 min)',
};

export const AI_TUTOR_INTRO_COPY: Record<Locale, AiTutorIntroCopy> = { fr, en };

export const AI_TUTOR_GUIDE_URL =
  'https://github.com/thierryvm/TerminalLearning/blob/main/docs/guides/ai-tutor-quickstart.md';
