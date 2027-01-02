/**
 * Module « Vérifier avant de lancer » (level 2, right after the pipes): read a
 * command before running it, wherever it comes from. Some of the commands
 * proposed are right and must be accepted: the aim is judgement, not distrust.
 * Decision: docs/strategy/2027-01-02-verifier-avant-de-lancer.md.
 */
import type { Module } from '../curriculum';
import { commandeAColler } from './commandeAColler';
import { ecraser, effacerLarge } from './verifierGestes';
import { capacites, limites, valider } from './verifierIa';

export const verifier: Module = {
  id: 'verifier',
  title: 'Vérifier avant de lancer',
  description: 'Lisez une commande trouvée sur le web ou proposée par une IA, puis acceptez-la, corrigez-la ou refusez-la',
  iconName: 'SearchCheck',
  color: '#a3e635',
  level: 2,
  prerequisites: ['redirection'],
  unlocks: [],
  lessons: [effacerLarge, ecraser, commandeAColler, capacites, limites, valider],
};
