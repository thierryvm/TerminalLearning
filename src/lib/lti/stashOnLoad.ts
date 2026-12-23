/**
 * Side-effect module, imported FIRST by main.tsx: ES modules run in import
 * order, so the Moodle launch ticket leaves the address bar before the router
 * (routes.ts creates it at load) and Sentry ever see the URL.
 */
import { stashLtiTicket } from './ticketStash';

stashLtiTicket();
