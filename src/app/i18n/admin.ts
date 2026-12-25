import type { Locale } from './locale';

/**
 * The words of the two supervision pages, in each language: « Mon
 * institution » (/app/institution, teacher requests of a school) and the
 * « Panneau administrateur » (/app/admin, platform figures and the reports
 * sent through the help form).
 *
 * The labels of a report (type, status) and its dates are shared with « Mes
 * signalements »: they come from account.ts. The French messages of the hooks
 * (usePendingTeachers, useSupportTickets) are not touched: `ADMIN_ERRORS_EN`
 * gives their English, and a test reads the hooks to check that none is
 * missing.
 */
export interface AdminCopy {
  /** Locale given to `toLocaleDateString` and `toLocaleString`. */
  dateLocale: string;
  institution: {
    metaTitle: string;
    metaDescription: string;
    heading: string;
    scopeAll: string;
    scopeOwn: string;
    scopeAllText: string;
    scopeOwnText: string;
    noEmail: string;
    scopeAria: (scope: string) => string;
    pendingHeading: string;
    declined: (name: string) => string;
    /** Follows the name of the person, shown in bold. */
    approvedAs: string;
    closeConfirmationAria: string;
    loading: string;
    empty: string;
    emptyHint: string;
    unnamed: string;
    testAccount: string;
    testAccountHelp: string;
    requestedOn: (day: string, sector: string | null) => string;
    quoted: (note: string) => string;
    confirmDeclineAria: (name: string) => string;
    confirmDecline: string;
    cancelDeclineAria: (name: string) => string;
    cancel: string;
    declineAria: (name: string) => string;
    decline: string;
    approveAria: (name: string) => string;
    approving: string;
    approve: string;
  };
  panel: {
    metaTitle: string;
    metaDescription: string;
    heading: string;
    intro: string;
    vercelLink: string;
    footnote: string;
    liveData: string;
    loading: string;
    loadFailed: string;
    noData: string;
    supabase: {
      title: string;
      description: string;
      users: string;
      active: string;
      completed30: string;
      completedTotal: string;
      topLessons: string;
    };
    sentry: { title: string; description: string; comingIn: string };
    health: { title: string; description: string; comingIn: string };
    heatmap: {
      title: string;
      description: (weeks: number) => string;
      ariaEmpty: (weeks: number) => string;
      aria: (total: number, weeks: number, max: number) => string;
      cellTitle: (day: string, completions: number) => string;
      summary: (total: number, max: number) => string;
    };
  };
  tickets: {
    metaTitle: string;
    metaDescription: string;
    /** On the admin panel: how many reports nobody has picked up. */
    waiting: (count: number) => string;
    /** The same line while that number is not known. */
    openPage: string;
    heading: string;
    intro: string;
    filterAria: string;
    all: (count: number) => string;
    loading: string;
    emptyAll: string;
    emptyFiltered: (status: string) => string;
    status: string;
    resolvedOn: (when: string) => string;
    deleteAsk: string;
    confirmDeleteAria: (id: string) => string;
    deleting: string;
    confirm: string;
    cancelDeleteAria: (id: string) => string;
    cancel: string;
    deleteAria: (id: string) => string;
    delete: string;
    screenshotAlt: string;
    screenshotLoading: string;
    showScreenshot: string;
    screenshotUnavailable: string;
    reply: {
      write: string;
      edit: string;
      label: string;
      writeAria: (id: string) => string;
      editAria: (id: string) => string;
      hint: string;
      send: string;
      sending: string;
      remove: string;
      cancel: string;
      failed: string;
      sentOn: (when: string) => string;
      seen: string;
      unseen: string;
    };
  };
}

export const ADMIN_COPY: Record<Locale, AdminCopy> = {
  fr: {
    dateLocale: 'fr-FR',
    institution: {
      metaTitle: 'Mon institution — Terminal Learning',
      metaDescription: "Gère les enseignants de ton établissement sur Terminal Learning.",
      heading: 'Mon institution',
      scopeAll: 'Toutes les écoles',
      scopeOwn: 'Ton école',
      scopeAllText: 'Tu administres la plateforme : tu vois et traites les demandes de toutes les écoles.',
      scopeOwnText:
        'Tu invites, acceptes et retires les enseignants de ton école, et seulement les siens.',
      noEmail: 'Son adresse e-mail n’a pas encore pu être lue. Recharge la page avant d’approuver.',
      scopeAria: (scope) => `Périmètre : ${scope}`,
      pendingHeading: 'Enseignants en attente',
      declined: (name) => `Demande de ${name} refusée.`,
      approvedAs: 'approuvé comme enseignant',
      closeConfirmationAria: 'Fermer le message de confirmation',
      loading: 'Chargement…',
      empty: 'Aucune demande en attente.',
      emptyHint: "Les nouvelles demandes apparaîtront ici dès qu'un enseignant en fera la demande.",
      unnamed: 'Profil sans nom',
      testAccount: 'Compte de test',
      testAccountHelp:
        "Utilisé par nos vérifications automatiques : il reste en attente, ne l'approuve pas et ne le refuse pas.",
      requestedOn: (day, sector) => `Demande déposée le ${day}${sector ? ` — secteur ${sector}` : ''}`,
      quoted: (note) => `« ${note} »`,
      confirmDeclineAria: (name) => `Confirmer le refus de la demande de ${name}`,
      confirmDecline: 'Confirmer le refus',
      cancelDeclineAria: (name) => `Annuler le refus de la demande de ${name}`,
      cancel: 'Annuler',
      declineAria: (name) => `Refuser la demande de ${name}`,
      decline: 'Refuser',
      approveAria: (name) => `Approuver ${name}`,
      approving: 'Approbation…',
      approve: 'Approuver',
    },
    panel: {
      metaTitle: 'Panneau administrateur — Terminal Learning',
      metaDescription:
        'Tableau de bord supervision Terminal Learning — santé application, événements Sentry, activité utilisateurs, heatmap. Accès réservé super_admin.',
      heading: 'Panneau administrateur',
      intro: 'Supervision et monitoring de la plateforme.',
      vercelLink: 'Voir analytics détaillées sur Vercel',
      footnote: 'Drains custom analytics widget : Phase 9 v2.',
      liveData: 'Données live :',
      loading: 'Chargement…',
      loadFailed: 'Chargement impossible. Réessaie dans un instant.',
      noData: 'Aucune donnée pour le moment.',
      supabase: {
        title: 'Santé Supabase',
        description: 'Utilisateurs, activité récente et leçons complétées.',
        users: 'Utilisateurs',
        active: 'Actifs (7 j)',
        completed30: 'Leçons complétées (30 j)',
        completedTotal: 'Total complétées',
        topLessons: 'Top leçons',
      },
      sentry: {
        title: 'Événements Sentry',
        description: 'Erreurs et warnings des 24 dernières heures (free tier 5K events/mois).',
        comingIn: 'Phase 9 v2 — Sentry REST API (route serveur + secret)',
      },
      health: {
        title: 'Santé application',
        description: 'Status RLS policies, RPC calls réussis vs erreur, événements auth Supabase.',
        comingIn: 'Phase 9 v2 — Supabase Admin queries',
      },
      heatmap: {
        title: 'Activité élèves',
        description: (weeks) => `Leçons complétées par jour sur ${weeks} semaines.`,
        ariaEmpty: (weeks) => `Aucune activité sur les ${weeks} dernières semaines.`,
        aria: (total, weeks, max) =>
          `Heatmap d'activité : ${total} leçons complétées sur les ${weeks} dernières semaines, jour le plus actif ${max}.`,
        cellTitle: (day, completions) => `${day} : ${completions} leçon(s)`,
        summary: (total, max) => `${total} complétions · pic ${max}/jour`,
      },
    },
    tickets: {
      metaTitle: 'Signalements — Terminal Learning',
      metaDescription: 'Bugs, suggestions et questions des utilisateurs de Terminal Learning. Accès réservé super_admin.',
      waiting: (count) =>
        count === 0 ? "Aucun signalement n'attend." : count > 1 ? `${count} signalements à traiter` : '1 signalement à traiter',
      openPage: 'Lire et répondre',
      heading: 'Signalements',
      intro:
        'Bugs, suggestions et questions envoyés par les utilisateurs. Change le statut pour suivre le traitement (chaque transition est journalisée).',
      filterAria: 'Filtrer par statut',
      all: (count) => `Tous (${count})`,
      loading: 'Chargement…',
      emptyAll: 'Aucun signalement pour le moment.',
      emptyFiltered: (status) => `Aucun signalement « ${status} ».`,
      status: 'Statut',
      resolvedOn: (when) => `Résolu le ${when}`,
      deleteAsk: 'Supprimer ?',
      confirmDeleteAria: (id) => `Confirmer la suppression du signalement #${id}`,
      deleting: 'Suppression…',
      confirm: 'Confirmer',
      cancelDeleteAria: (id) => `Annuler la suppression du signalement #${id}`,
      cancel: 'Annuler',
      deleteAria: (id) => `Supprimer le signalement #${id}`,
      delete: 'Supprimer',
      screenshotAlt: "Capture d'écran jointe au signalement",
      screenshotLoading: 'Chargement…',
      showScreenshot: 'Voir la capture',
      screenshotUnavailable: 'Capture indisponible (lien expiré ou supprimé).',
      reply: {
        write: 'Répondre',
        edit: 'Modifier la réponse',
        label: 'Ta réponse',
        writeAria: (id) => `Répondre au signalement #${id}`,
        editAria: (id) => `Modifier la réponse au signalement #${id}`,
        hint: "La personne la lira dans « Mes signalements ». Une pastille la prévient dans l'application, sans e-mail.",
        send: 'Envoyer la réponse',
        sending: 'Envoi…',
        remove: 'Retirer la réponse',
        cancel: 'Annuler',
        failed: "La réponse n'est pas partie. Ton texte est toujours là, réessaie dans un instant.",
        sentOn: (when) => `Réponse envoyée le ${when}`,
        seen: 'vue par la personne',
        unseen: 'pas encore vue',
      },
    },
  },
  en: {
    dateLocale: 'en-GB',
    institution: {
      metaTitle: 'My institution — Terminal Learning',
      metaDescription: "Manage your institution's teachers on Terminal Learning.",
      heading: 'My institution',
      scopeAll: 'All schools',
      scopeOwn: 'Your school',
      scopeAllText: 'You administer the platform: you see and handle requests from all schools.',
      scopeOwnText: 'You invite, accept and remove the teachers of your school, and only those.',
      noEmail: 'Their email address could not be read yet. Reload the page before approving.',
      scopeAria: (scope) => `Scope: ${scope}`,
      pendingHeading: 'Teachers awaiting approval',
      declined: (name) => `Request from ${name} declined.`,
      approvedAs: 'approved as a teacher',
      closeConfirmationAria: 'Close the confirmation message',
      loading: 'Loading…',
      empty: 'No pending requests.',
      emptyHint: 'New requests will appear here as soon as a teacher makes one.',
      unnamed: 'Unnamed profile',
      testAccount: 'Test account',
      testAccountHelp:
        'Used by our automated checks: it stays pending, do not approve it and do not decline it.',
      requestedOn: (day, sector) => `Request submitted on ${day}${sector ? ` — sector ${sector}` : ''}`,
      quoted: (note) => `“${note}”`,
      confirmDeclineAria: (name) => `Confirm declining the request from ${name}`,
      confirmDecline: 'Confirm decline',
      cancelDeclineAria: (name) => `Cancel declining the request from ${name}`,
      cancel: 'Cancel',
      declineAria: (name) => `Decline the request from ${name}`,
      decline: 'Decline',
      approveAria: (name) => `Approve ${name}`,
      approving: 'Approving…',
      approve: 'Approve',
    },
    panel: {
      metaTitle: 'Administrator panel — Terminal Learning',
      metaDescription:
        'Terminal Learning supervision dashboard — application health, Sentry events, user activity, heatmap. Access restricted to super_admin.',
      heading: 'Administrator panel',
      intro: 'Supervision and monitoring of the platform.',
      vercelLink: 'See detailed analytics on Vercel',
      footnote: 'Drains custom analytics widget: Phase 9 v2.',
      liveData: 'Live data:',
      loading: 'Loading…',
      loadFailed: 'Loading failed. Try again in a moment.',
      noData: 'No data yet.',
      supabase: {
        title: 'Supabase health',
        description: 'Users, recent activity and completed lessons.',
        users: 'Users',
        active: 'Active (7 days)',
        completed30: 'Lessons completed (30 days)',
        completedTotal: 'Total completed',
        topLessons: 'Top lessons',
      },
      sentry: {
        title: 'Sentry events',
        description: 'Errors and warnings from the last 24 hours (free tier 5K events/month).',
        comingIn: 'Phase 9 v2 — Sentry REST API (server route + secret)',
      },
      health: {
        title: 'Application health',
        description: 'Status of RLS policies, successful vs failed RPC calls, Supabase auth events.',
        comingIn: 'Phase 9 v2 — Supabase Admin queries',
      },
      heatmap: {
        title: 'Student activity',
        description: (weeks) => `Lessons completed per day over ${weeks} weeks.`,
        ariaEmpty: (weeks) => `No activity over the last ${weeks} weeks.`,
        aria: (total, weeks, max) =>
          `Activity heatmap: ${total} lessons completed over the last ${weeks} weeks, busiest day ${max}.`,
        cellTitle: (day, completions) => `${day}: ${completions} lesson(s)`,
        summary: (total, max) => `${total} completions · peak ${max}/day`,
      },
    },
    tickets: {
      metaTitle: 'Reports — Terminal Learning',
      metaDescription: 'Bugs, suggestions and questions from the users of Terminal Learning. Access restricted to super_admin.',
      waiting: (count) =>
        count === 0 ? 'No report is waiting.' : count > 1 ? `${count} reports to handle` : '1 report to handle',
      openPage: 'Read and reply',
      heading: 'Reports',
      intro:
        'Bugs, suggestions and questions sent by users. Change the status to track how each one is handled (every change is logged).',
      filterAria: 'Filter by status',
      all: (count) => `All (${count})`,
      loading: 'Loading…',
      emptyAll: 'No reports yet.',
      emptyFiltered: (status) => `No “${status}” reports.`,
      status: 'Status',
      resolvedOn: (when) => `Resolved on ${when}`,
      deleteAsk: 'Delete?',
      confirmDeleteAria: (id) => `Confirm deleting report #${id}`,
      deleting: 'Deleting…',
      confirm: 'Confirm',
      cancelDeleteAria: (id) => `Cancel deleting report #${id}`,
      cancel: 'Cancel',
      deleteAria: (id) => `Delete report #${id}`,
      delete: 'Delete',
      screenshotAlt: 'Screenshot attached to the report',
      screenshotLoading: 'Loading…',
      showScreenshot: 'View screenshot',
      screenshotUnavailable: 'Screenshot unavailable (link expired or deleted).',
      reply: {
        write: 'Reply',
        edit: 'Edit the reply',
        label: 'Your reply',
        writeAria: (id) => `Reply to report #${id}`,
        editAria: (id) => `Edit the reply to report #${id}`,
        hint: 'The person will read it in “My reports”. A badge tells them inside the application, without an email.',
        send: 'Send the reply',
        sending: 'Sending…',
        remove: 'Remove the reply',
        cancel: 'Cancel',
        failed: 'The reply was not sent. Your text is still here, try again in a moment.',
        sentOn: (when) => `Reply sent on ${when}`,
        seen: 'seen by the person',
        unseen: 'not seen yet',
      },
    },
  },
};

/** English of each French message of usePendingTeachers.ts and useSupportTickets.ts. */
export const ADMIN_ERRORS_EN: readonly (readonly [RegExp, string])[] = [
  [/^Authentification requise$/, 'You must be signed in'],
  [/^Vous n'avez pas la permission d'approuver ce profil\.$/, 'You are not allowed to approve this profile.'],
  [/^Ce profil n'est plus en attente d'approbation\.$/, 'This profile is no longer awaiting approval.'],
  [/^Profil introuvable\.$/, 'Profile not found.'],
  [/^Approbation impossible\. Réessaye dans un instant\.$/, 'The request could not be approved. Try again in a moment.'],
  [/^Approbation impossible$/, 'The request could not be approved'],
  [/^Vous n'avez pas la permission de refuser cette demande\.$/, 'You are not allowed to decline this request.'],
  [/^Refus impossible\. Réessaye dans un instant\.$/, 'The request could not be declined. Try again in a moment.'],
  [/^Refus impossible$/, 'The request could not be declined'],
  [/^Chargement des tickets impossible$/, 'The reports could not be loaded'],
  [/^Action non autorisée pour ce compte\.$/, 'This account is not allowed to do this.'],
  [
    /^Mise à jour du statut impossible\. Réessaye dans un instant\.$/,
    'The status could not be updated. Try again in a moment.',
  ],
  [/^Mise à jour impossible$/, 'The report could not be updated'],
  [/^Suppression impossible\. Réessaye dans un instant\.$/, 'The report could not be deleted. Try again in a moment.'],
  [/^Suppression impossible$/, 'The report could not be deleted'],
];

/**
 * The message for a reader of `locale`. A message the table does not know (a
 * raw one from the database client) is shown as received, as in French.
 */
export function localizeAdminError(message: string, locale: Locale): string {
  if (locale === 'fr') return message;
  const rule = ADMIN_ERRORS_EN.find(([re]) => re.test(message));
  return rule ? rule[1] : message;
}

/**
 * The hook names a person with no display name « Profil sans nom »; an English
 * reader sees the English of that placeholder, and any real name as it is.
 */
export function localizeProfileName(name: string, locale: Locale): string {
  return name === ADMIN_COPY.fr.institution.unnamed ? ADMIN_COPY[locale].institution.unnamed : name;
}
