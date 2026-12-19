/**
 * Everything the application needs to speak English beyond its own labels:
 * the lesson bodies and what the terminal prints. Loaded on demand by
 * useAppLanguage(), so a French reader never downloads it.
 */
export { localizeLesson, moduleDescription } from './lessons';
export { localizeTerminalLine, localizeTerminalOutput } from './terminal';
