/**
 * The privacy policy (/privacy and /en/privacy) in each language.
 *
 * The page layout lives in components/PrivacyPolicy.tsx, once. This file holds
 * the words; a text with emphasis, code or links is written with the helpers
 * below, so both languages produce the same elements with the same classes.
 * The French text is the reference; the English one is its translation.
 * Guarded by src/test/i18n/privacy.test.tsx.
 */
import type { ReactNode } from 'react';
import type { Locale } from './locale';
import { A, B, Mail, P } from './legalMarkup';

/** Inline code. */
const C = ({ children }: { children: ReactNode }) => <code className="text-emerald-400 text-sm">{children}</code>;
const Covered = ({ children }: { children: ReactNode }) => <strong className="text-emerald-400">{children}</strong>;
const NotCovered = ({ children }: { children: ReactNode }) => <strong className="text-[var(--github-red)]">{children}</strong>;

const LINKS = {
  vercel: 'https://vercel.com/legal/privacy-notice',
  supabase: 'https://supabase.com/privacy',
  supabaseDpa: 'https://supabase.com/legal/customer-resources/data-processing-addendum',
  adr002: 'https://github.com/thierryvm/TerminalLearning/blob/main/docs/adr/ADR-002-openrouter-byok-tiers.md',
  thi114: 'https://linear.app/thierryvm/issue/THI-114',
  openrouter: 'https://openrouter.ai/privacy',
  anthropic: 'https://www.anthropic.com/legal/privacy',
  resend: 'https://resend.com/security/gdpr',
  kofi: 'https://more.ko-fi.com/privacy',
  github: 'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement',
  issues: 'https://github.com/thierryvm/TerminalLearning/issues',
  apd: 'https://www.autoriteprotectiondonnees.be',
};

const fr = {
  title: 'Politique de confidentialité',
  updated: 'Dernière mise à jour : 2 janvier 2027',
  s1: {
    title: '1. Responsable du traitement',
    body: (
      <>
        Le responsable du traitement est <B>Thierry Vanmeeteren</B>, personne physique, Belgique :
        c'est la personne qui décide de ce que le site fait de tes données. Pour lui écrire : <Mail />.
        Terminal Learning est un projet open source personnel hébergé sur GitHub
        (<C>github.com/thierryvm/TerminalLearning</C>)
        et déployé via Vercel. Il n'est pas géré par une entité commerciale. Voir aussi
        les <P to="/mentions-legales">mentions légales</P> et les <P to="/conditions">conditions d'utilisation</P>.
      </>
    ) as ReactNode,
  },
  s2: {
    title: '2. Données collectées',
    lead: (
      <>
        <B>Aucun compte n'est requis pour utiliser Terminal Learning.</B>{' '}
        Ce que nous traitons dépend du fait que tu crées, ou non, un compte optionnel.
      </>
    ) as ReactNode,
    anonTitle: 'Sans compte (par défaut)',
    anon: [
      <>Nous ne te demandons ni nom ni adresse e-mail, et nous n'enregistrons rien qui dise qui tu es. Comme pour tout site, l'hébergeur reçoit ton <B>adresse IP</B> dans ses journaux techniques. Nous mesurons aussi l'audience et les erreurs, sans cookie (voir §3).</>,
      <>Ta progression est stockée <B>localement</B> dans ton navigateur
        (<C>localStorage</C>) — elle ne quitte pas ton appareil.</>,
      <>Tes réglages restent eux aussi sur cet appareil, sans être envoyés : l'environnement choisi, l'accès libre, le look gardé pour ton terminal
        et le parcours par métier que tu suis. L'environnement et l'accès libre ne sont pas effacés à la déconnexion ; le look gardé pour ton terminal l'est.
        Le parcours, lui, est enregistré dans ton compte si tu es connecté (voir ci-dessous) et retiré de l'appareil
        quand tu te déconnectes ; « Ne plus suivre » sur la page du parcours le retire aussi.</>,
      <>Aucun cookie de tracking ou publicitaire n'est utilisé.</>,
    ] as ReactNode[],
    accountTitle: 'Avec un compte optionnel (email ou OAuth GitHub / Google)',
    accountLead: (
      <>
        Si tu choisis de créer un compte pour synchroniser ta progression entre appareils, nous traitons alors des données personnelles via <B>Supabase</B> (voir §3) :
      </>
    ) as ReactNode,
    account: [
      <>Ton <B>adresse email</B> et, en cas de connexion OAuth, les informations de profil transmises par GitHub ou Google (identifiant, nom d'affichage, avatar). Tu peux changer ton nom d'affichage sur ta page Profil.</>,
      <>Ta <B>progression synchronisée</B> (leçons complétées, scores), stockée sur les serveurs Supabase. « Recommencer à zéro » remet tes leçons à faire sans effacer la trace de tes réussites, pour que rien ne se reverrouille ; pour les effacer vraiment, voir « Tes droits ».</>,
      <>Ton <B>pseudo dans le terminal</B>, si tu en choisis un sur ta page Profil. Sans pseudo, le terminal affiche le premier mot de ton nom affiché. Quand tu réussis un exercice ou une épreuve, ce nom part avec tes commandes vers notre serveur, qui rejoue l'exercice sans l'enregistrer.</>,
      <>Le <B>parcours métier que tu suis</B>, si tu en choisis un, pour l'afficher sur tous tes appareils. Il est retiré de l'appareil quand tu te déconnectes.</>,
      <>La <B>date de validation de l'écran d'âge</B> — un simple horodatage, jamais ta date de naissance (voir « Mineurs » ci-dessous).</>,
      <>Les <B>commandes que tu tapes</B> dans le terminal d'une leçon que tu réussis : elles sont envoyées à notre serveur (hébergé par Vercel) qui les rejoue pour confirmer la réussite. Elles ne sont ni enregistrées ni journalisées ; seuls la <B>date de vérification</B> et l'environnement (Linux, macOS ou Windows) s'ajoutent à ta progression.</>,
      <>Les <B>attestations</B> que tu crées depuis ta page Profil : le nom que tu choisis d'y afficher, la date, la liste des leçons vérifiées par le serveur (avec l'environnement, sans l'heure) et les niveaux de parcours métier validés (avec l'environnement et le jour), figés à ce moment-là. Toute personne qui a le lien d'une attestation peut la consulter ; elle n'est pas référencée par les moteurs de recherche. Tu peux la supprimer à tout moment, et la suppression de ton compte les efface toutes.</>,
      <>Les <B>épreuves de parcours</B> que tu réussis : les commandes tapées pendant l'épreuve sont envoyées à notre serveur qui les rejoue, sans les enregistrer. Seuls l'épreuve réussie, la date de ta première réussite, l'environnement, le numéro de la tentative et le nombre de réussites sont gardés. Toi seul les vois, sauf si tu crées une attestation : l'épreuve, l'environnement et le jour y deviennent visibles pour qui a le lien. La suppression de ton compte les efface.</>,
      <>Si ton école te fait ouvrir Terminal Learning depuis son <B>Moodle</B> : l'identifiant que Moodle donne à ton compte d'élève, relié à ton compte Terminal Learning une fois que tu l'as confirmé, et l'adresse de la colonne du carnet de notes de l'activité. Après chaque leçon vérifiée par le serveur, ta note (leçons vérifiées sur le total des leçons) part avec cet identifiant vers le Moodle de ton école, et nulle part ailleurs. Nous ne gardons ni ton nom ni ton adresse e-mail Moodle. Si l'enseignant a relié son cours Moodle à une de ses classes, tu rejoins cette classe automatiquement, une seule fois (voir « Classes » ci-dessous). Nous gardons aussi les dates de la liaison et du dernier lancement, les identifiants du cours et de l'activité Moodle et, si un autre compte reprend ce lien Moodle, la trace de ce changement. Tu peux défaire ce lien depuis ta page Profil : le lien et les colonnes du carnet de notes sont effacés, et plus rien n'est envoyé. La suppression de ton compte fait de même.</>,
      <>Si tu crées ton compte après avoir vu nos astuces Instagram : <B>+1 dans un compteur de la semaine</B>, sans ton nom ni ton compte (voir §3).</>,
      <>Si tu envoies un <B>signalement</B> depuis « Aide & feedback » : son type, ta description et, si tu en joins une, une capture d'écran (stockage privé chez Supabase). Seul l'administrateur du site les lit. Pour le prévenir, ta description lui est aussi envoyée par e-mail via <A href={LINKS.resend}>Resend</A> (Plus Five Five, Inc., États-Unis, adhérent au cadre de protection des données UE–États-Unis), qui garde cet e-mail 30 jours. Évite d'y mettre des informations personnelles dont il n'a pas besoin. Sa réponse est gardée avec ton signalement et s'affiche dans « Mes signalements », sans e-mail ; il voit si tu as ouvert cette page depuis.</>,
    ] as ReactNode[],
    classesTitle: 'Classes',
    classes: (
      <>
        Si tu rejoins la classe d'un enseignant avec son code d'invitation (c'est la seule façon d'entrer dans une classe, avec le lien Moodle décrit plus haut si ton école l'utilise), cet enseignant voit ton <B>nom d'affichage</B> (celui transmis par GitHub ou Google en cas de connexion OAuth, ou celui que tu as choisi sur ta page Profil), la date à laquelle tu as rejoint la classe, et la liste des <B>leçons que tu as réussies avec leurs dates</B>, en indiquant celles dont la réussite a été vérifiée par le serveur et dans quel environnement. Si la classe dépend d'un établissement, son responsable a le même accès. Aucun d'eux ne voit ton adresse e-mail. L'enseignant peut exporter ce suivi dans un fichier pour son usage pédagogique. Lorsque l'établissement utilise Terminal Learning pour ses cours, c'est lui qui décide de cet usage ; nous ne traitons ces données que pour afficher ce suivi. Tu peux quitter une classe à tout moment depuis ta page Profil : ton nom disparaît alors de son suivi, et ta progression à toi reste intacte. L'enseignant peut aussi te retirer de sa classe. Il peut enfin t'<B>évaluer</B> : un niveau (acquis, en cours, non acquis) et un commentaire facultatif, visibles par toi sur ta page Profil, par lui et par le responsable de l'établissement. Cette évaluation est effacée dès que tu quittes la classe ou supprimes ton compte.
      </>
    ) as ReactNode,
    teacherRequest: (
      <>
        Si tu demandes l'accès enseignant, la <B>note que tu écris</B> (où et quoi tu enseignes, 300 caractères au plus) et ton nom d'affichage sont lus par la personne qui valide les demandes : l'équipe Terminal Learning, ou le responsable de ton établissement. La note est effacée dès que la demande est traitée (acceptée ou refusée) ou que tu la retires. Si tu donnes le <B>code de ton école</B>, ta demande part à la personne qui la gère : elle voit ton <B>adresse e-mail</B> tant que ta demande attend, pour te reconnaître, et plus ensuite. Une fois ton compte relié à l'école, elle voit ton profil (nom d'affichage, rôle, date de création), les classes que tu y donnes, leurs élèves et tes évaluations, et peut te retirer l'accès enseignant. Les classes que tu crées pour l'école lui restent si tu pars ou si tu supprimes ton compte, avec les évaluations que tu y as écrites. Si tu gères une école, l'équipe Terminal Learning voit ton adresse e-mail, la date de création de ton compte et ta façon de te connecter (Google, GitHub ou e-mail), pour vérifier que c'est bien toi. Nommer, accepter ou retirer quelqu'un laisse une trace dans un journal que seule cette équipe peut lire ; il garde l'identifiant technique du compte, sans nom ni adresse, même après sa suppression.
      </>
    ) as ReactNode,
    purposesTitle: 'Pourquoi, sur quelle base et combien de temps',
    purposes: [
      <><B>Ton compte</B>, ta progression, tes classes, tes épreuves, tes attestations et tes signalements : pour rendre le service que tu demandes en créant un compte (exécution du contrat, c'est-à-dire des <P to="/conditions">conditions d'utilisation</P>). Gardés jusqu'à la suppression de ton compte, sauf ce que tu effaces avant et les exceptions du §6.</>,
      <><B>Les e-mails de ton compte</B> (confirmer ton adresse, choisir un nouveau mot de passe, alertes de sécurité) : même base. Resend en garde une trace 30 jours.</>,
      <><B>L'e-mail qui nous prévient d'un signalement</B> : même base. L'administrateur l'efface de sa boîte quand le signalement est réglé, ou quand tu demandes la suppression de ton compte.</>,
      <><B>La date de l'écran d'âge</B> : pour ne pas ouvrir de compte à un enfant de moins de 13 ans et pouvoir le prouver (intérêt légitime). Gardée avec ton compte.</>,
      <><B>Les journaux techniques de l'hébergeur</B>, dont l'adresse IP : pour garder le site disponible et repousser les attaques (intérêt légitime). Leur durée est fixée par Vercel ; nous n'en faisons pas de copie.</>,
      <><B>La mesure d'audience et de vitesse</B> : pour savoir quelles pages servent et lesquelles sont lentes (intérêt légitime). Tu peux en sortir d'un clic au §3. Le nombre d'inscriptions venues d'Instagram suit la même règle ; il est effacé après environ un an.</>,
      <><B>Les rapports d'erreur</B> : pour trouver et réparer les pannes (intérêt légitime). Gardés 30 jours. Les compteurs de pannes, sans nom ni adresse IP, sont effacés après environ 90 jours.</>,
      <><B>Le journal des rôles</B> : pour savoir qui a donné ou retiré un accès aux données d'élèves (intérêt légitime). Gardé tant que le site existe, sans nom ni adresse.</>,
      <><B>Le tuteur IA</B> : sur ton consentement, valable 12 mois (voir §4).</>,
      <><B>Les dons</B> : pour savoir ce que le projet reçoit et respecter la loi (intérêt légitime et obligations légales). Gardés le temps que la loi l'exige.</>,
      <><B>Tes demandes sur tes droits</B> : parce que la loi nous oblige à y répondre. Gardées le temps de les traiter.</>,
    ] as ReactNode[],
    purposesEnd: (
      <>
        Rien n'est obligatoire : sans adresse e-mail, nous ne pouvons pas ouvrir de compte, mais toutes les leçons restent accessibles.
        Tes données ne sont ni vendues ni utilisées pour de la publicité, et aucun programme ne prend seul une décision qui aurait des effets juridiques pour toi.
      </>
    ) as ReactNode,
    minorsTitle: 'Mineurs',
    minors: (
      <>
        En Belgique, l'âge du consentement numérique est fixé à <B>13 ans</B>. En dessous de cet âge, <B>nous ne créons pas de compte</B> : un écran demande ta date de naissance avant toute inscription, et l'inscription est refusée sous 13 ans. Cette date est vérifiée dans ton navigateur et n'est jamais transmise à nos serveurs. Si l'inscription est acceptée, seule la date à laquelle cet écran a été validé est enregistrée avec ton compte. Si elle est refusée, ton navigateur garde uniquement, sur ton appareil, la date à partir de laquelle elle redeviendra possible, et l'efface dès ta première visite à partir de ce jour-là. L'usage anonyme reste accessible sans condition d'âge et donne accès à la totalité des leçons. Si tu as moins de 18 ans, lis cette page avec un parent si quelque chose n'est pas clair : cette personne peut nous écrire pour voir, corriger ou faire supprimer tes données.
      </>
    ) as ReactNode,
  },
  s3: {
    title: '3. Services tiers',
    vercelTitle: 'Vercel (hébergement)',
    vercel: (
      <>
        L'application est hébergée sur Vercel (Vercel Inc., États-Unis). Vercel
        peut collecter des données de connexion (adresse IP, configuration du
        navigateur) à des fins de sécurité et de performance, conformément à sa{' '}
        <A href={LINKS.vercel}>politique de confidentialité</A>.
        Vercel adhère au cadre de protection des données UE–États-Unis (EU–U.S.
        Data Privacy Framework) pour l'encadrement des transferts hors UE. Vercel traite aussi
        ces données pour ses propres besoins, comme la sécurité de sa plateforme, et en est alors responsable.
      </>
    ) as ReactNode,
    supabaseTitle: 'Supabase (comptes, synchronisation et compteurs)',
    supabase: (
      <>
        Si tu crées un compte, l'authentification (email / OAuth GitHub / Google)
        et la synchronisation de ta progression reposent sur{' '}
        <A href={LINKS.supabase}>Supabase</A>{' '}
        (Supabase Pte. Ltd, Singapour), agissant comme sous-traitant. La base de
        données est hébergée dans l'Union européenne (région <C>eu-west-1</C>, Irlande).
        Cet engagement porte sur la base et ses sauvegardes : les captures d'écran, les journaux
        techniques et l'assistance peuvent être traités ailleurs.
        Supabase recourt à des sous-traitants d'hébergement (Amazon Web Services,
        Google, Cloudflare, Vercel, Upstash) ; les transferts de données hors UE
        sont encadrés par les clauses contractuelles types de l'UE (2021/914),
        conformément à son{' '}
        <A href={LINKS.supabaseDpa}>accord de traitement des données</A>.
        Sans compte, ton navigateur n'y envoie que deux choses : les compteurs
        décrits plus bas et, si tu ouvres une attestation, son numéro pour la vérifier.
        Les e-mails de ton compte (confirmer ton adresse, choisir un nouveau mot de passe)
        partent via <A href={LINKS.resend}>Resend</A> (Plus Five Five, Inc., États-Unis, adhérent au cadre de
        protection des données UE–États-Unis), qui reçoit pour cela ton adresse e-mail et le message, et les garde 30 jours.
      </>
    ) as ReactNode,
    supportTitle: 'Ko-fi et GitHub Sponsors (soutien) — uniquement si tu cliques',
    support: (
      <>
        Les boutons de soutien de la page d'accueil sont de simples liens : rien n'est
        chargé depuis ces services tant que tu ne les ouvres pas. Si tu fais un don, tes
        données (nom, e-mail, paiement) sont traitées par{' '}
        <A href={LINKS.kofi}>Ko-fi</A> ou par <A href={LINKS.github}>GitHub</A> et leurs
        prestataires de paiement. Nous ne voyons jamais ton moyen de paiement ; nous
        recevons seulement ce que le service nous montre d'un don, comme ton nom, ton
        e-mail, ton message et le montant.
      </>
    ) as ReactNode,
    analyticsTitle: "Mesure d'audience & suivi d'erreurs",
    analytics: (
      <>
        Terminal Learning utilise Vercel Analytics (mesure d'audience{' '}
        <B>sans cookie</B> ni identifiant publicitaire), Vercel Speed Insights (mesure
        de la vitesse des pages, sans cookie non plus) et Sentry (suivi des erreurs techniques
        et d'un échantillon des temps de chargement ; les rapports passent par notre propre
        domaine, sont reçus dans l'UE et sont purgés des informations personnelles comme
        les adresses e-mail, les clés et les jetons). Pour ne pas compter deux fois la même visite, Vercel
        calcule une empreinte à partir de la requête et l'efface après 24 heures. Sentry (Functional
        Software, Inc., États-Unis, adhérent au Data Privacy Framework) garde les rapports 30 jours
        et peut aussi les traiter aux États-Unis. Quand Python ou la machine Linux tombe en
        panne dans ton navigateur, notre base, chez Supabase, compte aussi la panne : le jour, la
        page, le navigateur, le système et le type d'erreur. Nous n'enregistrons avec ces
        compteurs ni ton compte, ni ton adresse IP, ni ce que tu as tapé. Ils sont effacés
        après environ 90 jours. Si tu crées un compte après être passé par la{' '}
        <A href="/reels">page des astuces Instagram</A>, notre base ajoute aussi 1 au nombre
        d'inscriptions de la semaine venues de cette page ou de la leçon d'une astuce : ni ton
        compte, ni ton adresse IP ne sont notés avec ce nombre, effacé après environ un an. Si une
        seule personne s'inscrit dans la semaine, l'administrateur peut toutefois la deviner. Pour
        compter, le site retient ce passage tant qu'il reste ouvert dans l'onglet, sans rien écrire de
        plus dans ton navigateur.
      </>
    ) as ReactNode,
    optOut: {
      lead: "Tu peux sortir de la mesure d'audience et de vitesse, et du compteur d'inscriptions, sur cet appareil. Le suivi des erreurs, lui, reste actif.",
      turnOff: 'Ne plus compter mes visites',
      turnOn: 'Compter à nouveau mes visites',
      off: 'Tes visites ne sont plus comptées sur ce navigateur.',
      on: 'Tes visites sont comptées, sans cookie.',
      failed: "Ton navigateur refuse d'enregistrer ce choix : le stockage du site y est bloqué.",
    },
  },
  s4: {
    title: '4. Tuteur IA — traitement des données (BYOK)',
    intro: (
      <>
        Le tuteur IA est <B>optionnel</B>{' '}
        et désactivé par défaut. Il fonctionne en mode <strong>BYOK</strong>{' '}
        (Bring Your Own Key) — tu apportes ta propre clé API du provider de
        ton choix. Cette section décrit précisément quelles données circulent,
        qui les voit, et combien de temps elles sont conservées.
      </>
    ) as ReactNode,
    aiAct: (
      <>
        Au sens du Règlement européen sur l'intelligence artificielle (AI Act —
        Règlement UE 2024/1689), nous considérons le tuteur IA comme un système soumis à une{' '}
        <B>obligation de transparence</B>{' '}
        (article 50), et non comme un système à haut risque. Avant ta première question,
        puis pendant toute la conversation, le panneau te dit que tu parles à une IA et
        qu'elle peut se tromper. Son rôle se limite à t'aider à apprendre : il ne note pas
        et ne conditionne aucun accès. Les exercices, les épreuves et les attestations sont
        vérifiés par un programme à règles fixes, sans IA.
      </>
    ) as ReactNode,
    archTitle: 'Architecture sans serveur',
    arch: (
      <>
        <B>Aucun serveur Terminal Learning ne voit ta clé ni tes questions.</B>{' '}
        Quand tu poses une question au tuteur, ton navigateur appelle
        directement l'API du provider que tu as choisi (OpenRouter
        ou Anthropic). Terminal Learning n'a pas
        d'intermédiaire dans la chaîne — ce choix est figé dans
        l'architecture (cf.{' '}
        <A href={LINKS.adr002}>ADR-002</A>
        ).
      </>
    ) as ReactNode,
    sentTitle: 'Données envoyées au provider à chaque question',
    sent: [
      <>Une consigne système expliquant que l'IA est ton tuteur shell, adaptée à ta langue, au mode choisi et à ton rôle (élève, enseignant…).</>,
      <>Un contexte statique de la plateforme (modules, leçons, parcours métier, fonctionnement du terminal simulé — pas de progression personnelle).</>,
      <>Le contexte de la leçon en cours si tu poses la question depuis une leçon (environnement choisi, titre, théorie et énoncé de l'exercice, des données publiques du programme ; ni tes commandes, ni tes essais).</>,
      <>La question que tu tapes, et les derniers messages de la conversation en cours (questions et réponses), pour garder le fil.</>,
      <>En dehors des questions : si tu demandes le crédit de ta clé OpenRouter dans les paramètres, ta clé est envoyée à OpenRouter, sans aucune question ni donnée de progression.</>,
    ] as ReactNode[],
    notSentTitle: (<>Données <em>non</em> envoyées</>) as ReactNode,
    notSent: [
      <>Ton historique de saisie dans le terminal d'entraînement.</>,
      <>Tes données de progression (leçons réussies, scores).</>,
      <>Ton email, ton identifiant Supabase, ton profil OAuth.</>,
      <>Les questions précédentes hors fenêtre courte de conversation (transcript in-memory uniquement, jamais persistant).</>,
    ] as ReactNode[],
    keyTitle: 'Conservation locale de ta clé',
    keyLead: (<>Ta clé API est stockée <B>uniquement sur ce navigateur</B> :</>) as ReactNode,
    key: [
      <><B>Mode par défaut</B> : localStorage en clair (pratique, mais déconseillé pour une clé liée à un moyen de paiement).</>,
      <><B>Mode chiffré opt-in</B> : IndexedDB + AES-GCM 256 bits + PBKDF2 ≥ 210 000 itérations dérivées d'une passphrase que tu choisis. Recommandé pour les clés payantes. La passphrase est demandée à chaque <em>réouverture</em> du tuteur (jamais persistée — uniquement en mémoire React tant que le panel reste ouvert ; effacée à la fermeture). Les paramètres la redemandent à chaque lecture du crédit, et l'oublient aussitôt.</>,
      <>Tu peux supprimer ta clé à tout moment via le bouton « Oublier ma clé » dans le panel ou la page <C>/app/settings</C>.</>,
    ] as ReactNode[],
    threatTitle: 'Modèle de menace du mode chiffré (transparence)',
    threatLead: "Le mode chiffré protège contre certains scénarios, pas tous. Voici précisément ce qu'il couvre :",
    threats: [
      <><Covered>Couvert</Covered> — <strong>XSS</strong> : un script malveillant injecté via une vulnérabilité ne lit qu'un IndexedDB chiffré, inutilisable sans ta passphrase.</>,
      <><Covered>Couvert</Covered> — <strong>Inspection DevTools</strong> : un curieux qui ouvre l'onglet Application → IndexedDB ne voit que des bytes chiffrés ; la passphrase n'est jamais persistée et disparaît à la fermeture du panel.</>,
      <><NotCovered>Non couvert</NotCovered> — <strong>Extension navigateur avec permission <code className="text-[var(--github-red)]">{'<all_urls>'}</code></strong> : ce type d'extension peut lire l'IndexedDB déchiffré au moment où tu utilises le tuteur (clé en mémoire active). La vraie défense pour ce scénario est l'isolation par <strong>Web Worker</strong>, planifiée pour la V1.5 du tuteur (ticket <A href={LINKS.thi114}>THI-114</A>). En attendant, si ta clé a une valeur monétaire élevée, utilise un profil navigateur dédié sans extension tierce pour utiliser le tuteur.</>,
    ] as ReactNode[],
    consentTitle: 'Consentement et durée',
    consent: (
      <>
        Avant la première utilisation du tuteur, un encart de consentement
        résume les points ci-dessus et te demande de confirmer que tu as{' '}
        <B>18 ans ou plus</B> : OpenRouter, le fournisseur conseillé, l'exige. Cette limite ne
        concerne que le tuteur, les leçons, les exercices et le terminal restent ouverts sans lui.
        Ton consentement est tracé
        localement (date d'acceptation + version + date d'expiration) et{' '}
        <B>valable 12 mois</B>.
        Au-delà, le tuteur te re-demandera ton consentement. Tu peux le
        révoquer à tout moment depuis la page paramètres.
      </>
    ) as ReactNode,
    providersTitle: 'Politiques des providers tiers',
    providersLead: (
      <>
        Une fois la requête envoyée, les données sont traitées par le
        provider que tu as choisi selon <em>sa</em> politique de
        confidentialité :
      </>
    ) as ReactNode,
    providers: [
      <><A href={LINKS.openrouter}>OpenRouter</A> (un seul compte pour plusieurs modèles ; le modèle proposé par défaut est payant). OpenRouter transmet ta question à un hébergeur du modèle : à chaque envoi, nous lui demandons d'écarter ceux qui collectent les données, et DeepSeek ne passe pas par son API officielle.</>,
      <><A href={LINKS.anthropic}>Anthropic (Claude)</A></>,
    ] as ReactNode[],
    tip: (
      <>
        <B>Conseil</B> : si tu utilises une clé partagée (compte d'école, organisation), vérifie aussi la politique du provider sur la conservation des prompts pour usage entraînement modèle. La plupart permettent de refuser cet usage dans leurs réglages.
      </>
    ) as ReactNode,
  },
  s5: {
    title: '5. Cookies et stockage local',
    body: (
      <>
        Terminal Learning n'utilise pas de cookies de tracking ou publicitaires.
        Ton navigateur garde ce qui fait fonctionner le site. Dans le <C>localStorage</C> :
        ta progression, tes réglages (dont le refus de la mesure d'audience et le look gardé pour ton terminal), la planche où tu en es dans la bande dessinée et ta façon de la lire, ta session de connexion et le numéro de ton compte si tu es connecté, la date de fin
        d'un refus à l'écran d'âge, l'épreuve de parcours en cours (tes commandes et ton nom dans le terminal, pour la reprendre
        pendant 30 jours) et, si tu utilises le tuteur IA, ton consentement, le fournisseur et le modèle choisis, et ta clé
        en mode par défaut. Dans le <C>sessionStorage</C>, effacé à la fermeture de l'onglet :
        la validation de l'écran d'âge, le terminal des leçons commencées (tes commandes, ce qu'il affiche et ton nom dans le terminal, pour le retrouver en revenant d'une autre page) et, si tu arrives depuis Moodle, le ticket de connexion le temps de relier ton compte, avec quelques repères techniques (page de retour, réglages du tuteur). Si tu demandes un nouveau mot de passe, ton adresse y reste aussi. Quand tu demandes ce lien ou que tu crées un compte, la langue et la page où tu allais sont gardées dans le <C>localStorage</C>, car l'e-mail ouvre un nouvel onglet. Dans <C>IndexedDB</C> : ta clé, si tu as choisi le mode chiffré.
        Si tu arrives depuis Moodle, de petits cookies techniques de 10 minutes au plus servent à vérifier que la connexion vient bien de ton navigateur, puis sont effacés ou expirent.
        Rien de tout cela ne sert à te suivre : c'est ce qu'il faut pour rendre le service que tu demandes, et c'est pourquoi le site n'affiche pas de bandeau de consentement. Ce qui est dans le <C>localStorage</C> y reste jusqu'à ce que tu l'effaces dans ton navigateur. Te déconnecter efface déjà ce qui vient de ton compte, sauf une épreuve en cours. Ce qui quitte ton appareil est décrit aux §2 et §3.
      </>
    ) as ReactNode,
  },
  s6: {
    title: '6. Tes droits (RGPD)',
    lead: (
      <>
        Conformément au Règlement Général sur la Protection des Données (RGPD —
        Règlement UE 2016/679) et à la loi belge du 30 juillet 2018 relative à la
        protection des personnes physiques à l'égard des traitements de données à
        caractère personnel, tu disposes des droits suivants :
      </>
    ) as ReactNode,
    rights: [
      <><B>Droit d'accès</B> : consulter les données te concernant.</>,
      <><B>Droit de rectification</B> : corriger des données inexactes.</>,
      <><B>Droit à l'effacement</B> : effacer tes données locales dans les paramètres de ton navigateur, et nous demander de supprimer ton compte.</>,
      <><B>Droit à la portabilité</B> : nous demander une copie de tes données dans un fichier réutilisable.</>,
      <><B>Droits d'opposition et de limitation</B> : demander que nous arrêtions ou limitions un traitement, en particulier ceux qui reposent sur notre intérêt légitime.</>,
      <><B>Retrait du consentement</B> : pour le tuteur IA, à tout moment depuis la page paramètres.</>,
    ] as ReactNode[],
    account: (
      <>
        Si tu as créé un compte, ces droits s'appliquent aussi aux données associées
        (email, profil, progression synchronisée, classes, signalements) : contacte-nous pour
        l'accès, la rectification, l'effacement ou la portabilité de ces données. Elles sont
        conservées tant que ton compte existe. Il n'y a pas encore de bouton pour supprimer
        ton compte : demande-le-nous, et nous effaçons le compte avec tout ce qui y est rattaché
        (progression, inscriptions aux classes, signalements et leurs captures). Seules exceptions :
        les classes d'enseignant créées pour une école, qui lui restent, et le journal des rôles
        (voir « Classes » plus haut).
      </>
    ) as ReactNode,
    contact: (
      <>
        Pour toute demande qui touche à tes données personnelles (accès, rectification,
        effacement, suppression de compte…), écris à <Mail />. Si tu as un compte, tu peux aussi
        passer par « Aide & feedback » dans l'application, que seul l'administrateur lit. Pour une
        question générale, tu peux ouvrir une issue sur GitHub :
        <A href={LINKS.issues} spaced>
          github.com/thierryvm/TerminalLearning/issues
        </A>. Les issues sont publiques : n'y mets jamais de données personnelles.
        C'est gratuit, et nous répondons <B>dans un délai d'un mois</B>. Si une demande est complexe, nous te prévenons
        dans ce délai qu'il faut plus de temps, deux mois de plus au maximum. Nous pouvons te demander de confirmer que le compte est bien le tien.
      </>
    ) as ReactNode,
  },
  s7: {
    title: '7. Autorité de contrôle',
    body: (
      <>
        En Belgique, l'autorité de protection des données est l'
        <B>Autorité de Protection des Données (APD)</B> —
        <A href={LINKS.apd} spaced>
          autoriteprotectiondonnees.be
        </A>.
        Son adresse : rue de la Presse 35, 1000 Bruxelles.
        Tu peux introduire une plainte auprès de cette autorité si tu estimes que
        tes droits ne sont pas respectés ; son site indique si elle reçoit les plaintes en ce moment.
        Tu peux aussi t'adresser à l'autorité du pays où tu vis ou travailles, ou saisir un juge.
      </>
    ) as ReactNode,
  },
  s8: {
    title: '8. Modifications',
    body: (
      <>
        Cette politique peut être mise à jour. La date de dernière modification est
        indiquée en haut de cette page. Les modifications importantes seront annoncées
        sur le dépôt GitHub.
      </>
    ) as ReactNode,
  },
  footer: ' · Projet open source · MIT License',
  scrollTop: 'Retour en haut',
  seo: {
    title: 'Politique de confidentialité — Terminal Learning',
    description:
      "Ce que Terminal Learning collecte et ne collecte pas : usage anonyme sans compte, données d'un compte optionnel, durée de conservation, tes droits RGPD et comment les exercer.",
  },
};

export type PrivacyCopy = typeof fr;

const en: PrivacyCopy = {
  title: 'Privacy policy',
  // The French page is the reference text: say so where a reader looks for the date.
  updated: 'Last updated: 2 January 2027. Translated from the French version, which prevails.',
  s1: {
    title: '1. Data controller',
    body: (
      <>
        The data controller is <B>Thierry Vanmeeteren</B>, a private individual, Belgium:
        the person who decides what the site does with your data. To write to them: <Mail />.
        Terminal Learning is a personal open source project hosted on GitHub
        (<C>github.com/thierryvm/TerminalLearning</C>)
        and deployed through Vercel. It is not run by a commercial entity. See also
        the <P to="/en/mentions-legales">legal notice</P> and the <P to="/en/conditions">terms of use</P>.
      </>
    ),
  },
  s2: {
    title: '2. Data collected',
    lead: (
      <>
        <B>No account is required to use Terminal Learning.</B>{' '}
        What we process depends on whether or not you create an optional account.
      </>
    ),
    anonTitle: 'Without an account (the default)',
    anon: [
      <>We ask you for neither a name nor an email address, and we record nothing that says who you are. As with any site, the host receives your <B>IP address</B> in its technical logs. We also measure the audience and the errors, with no cookie (see §3).</>,
      <>Your progress is stored <B>locally</B> in your browser
        (<C>localStorage</C>) — it does not leave your device.</>,
      <>Your settings also stay on this device and are not sent anywhere: the environment you chose, open access, the look you kept for your terminal
        and the career path you follow. The environment and open access are not erased when you sign out; the look you kept for your terminal is.
        The career path is saved in your account if you are signed in (see below) and removed from the device
        when you sign out; “Stop following” on the path's page removes it too.</>,
      <>No tracking or advertising cookie is used.</>,
    ],
    accountTitle: 'With an optional account (email or GitHub / Google OAuth)',
    accountLead: (
      <>
        If you choose to create an account to sync your progress across devices, we then process personal data through <B>Supabase</B> (see §3):
      </>
    ),
    account: [
      <>Your <B>email address</B> and, when you sign in with OAuth, the profile information passed on by GitHub or Google (identifier, display name, avatar). You can change your display name on your Profile page.</>,
      <>Your <B>synced progress</B> (completed lessons, scores), stored on Supabase servers. “Start over” marks your lessons as to do without erasing the record of what you passed, so that nothing locks again; to really erase it, see “Your rights”.</>,
      <>Your <B>terminal nickname</B>, if you choose one on your Profile page. Without a nickname, the terminal shows the first word of your display name. When you pass an exercise or an exam, this name goes with your commands to our server, which replays the exercise without storing it.</>,
      <>The <B>career path you follow</B>, if you choose one, so that every device shows it. It is removed from the device when you sign out.</>,
      <>The <B>date the age screen was validated</B> — a simple timestamp, never your date of birth (see “Minors” below).</>,
      <>The <B>commands you type</B> in the terminal of a lesson you pass: they are sent to our server (hosted by Vercel), which replays them to confirm the pass. They are neither recorded nor logged; only the <B>verification date</B> and the environment (Linux, macOS or Windows) are added to your progress.</>,
      <>The <B>certificates</B> you create from your Profile page: the name you choose to show on them, the date, the list of lessons the server verified (with the environment, without the time) and the career path levels validated (with the environment and the day), frozen at that moment. Anyone who has the link to a certificate can view it; it is not listed by search engines. You can delete it at any time, and deleting your account erases them all.</>,
      <>The <B>path exams</B> you pass: the commands typed during the exam are sent to our server, which replays them without storing them. Only the exam passed, the date of your first pass, the environment, the attempt number and the number of passes are kept. Only you can see them, unless you create a certificate: the exam, the environment and the day then become visible to anyone who has its link. Deleting your account erases them.</>,
      <>If your school has you open Terminal Learning from its <B>Moodle</B>: the identifier Moodle gives your learner account, linked to your Terminal Learning account once you have confirmed it, and the address of the activity's gradebook column. After each lesson verified by the server, your grade (verified lessons out of all lessons) is sent with that identifier to your school's Moodle, and nowhere else. We keep neither your Moodle name nor your Moodle email address. If the teacher has linked their Moodle course to one of their classes, you join that class automatically, once (see “Classes” below). We also keep the dates of the link and of the last launch, the identifiers of the Moodle course and activity and, if another account takes over this Moodle link, a record of that change. You can undo this link from your Profile page: the link and the gradebook columns are erased, and nothing is sent any more. Deleting your account does the same.</>,
      <>If you create your account after seeing our Instagram tips: <B>+1 in a counter for the week</B>, with neither your name nor your account (see §3).</>,
      <>If you send a <B>report</B> from “Help & feedback”: its type, your description and, if you attach one, a screenshot (private storage at Supabase). Only the site administrator reads them. To alert them, your description is also sent to them by email through <A href={LINKS.resend}>Resend</A> (Plus Five Five, Inc., United States, a participant in the EU–U.S. Data Privacy Framework), which keeps that email for 30 days. Avoid putting in personal information they do not need. Their reply is kept with your report and shown in “My reports”, without an email; they can see whether you have opened that page since.</>,
    ],
    classesTitle: 'Classes',
    classes: (
      <>
        If you join a teacher's class with their invitation code (the only way to enter a class, together with the Moodle link described above if your school uses it), that teacher sees your <B>display name</B> (the one passed on by GitHub or Google when you sign in with OAuth, or the one you chose on your Profile page), the date you joined the class, and the list of the <B>lessons you have passed, with their dates</B>, showing which passes were verified by the server and in which environment. If the class belongs to an institution, the person in charge of it has the same access. Neither of them sees your email address. The teacher can export this record to a file for teaching purposes. When the institution uses Terminal Learning for its courses, it is the institution that decides on that use; we only process this data to display this record. You can leave a class at any time from your Profile page: your name then disappears from its record, and your own progress stays intact. The teacher can also remove you from their class. Finally, they can <B>assess</B> you: a level (achieved, in progress, not achieved) and an optional comment, visible to you on your Profile page, to them and to the person in charge of the institution. This assessment is erased as soon as you leave the class or delete your account.
      </>
    ),
    teacherRequest: (
      <>
        If you ask for teacher access, the <B>note you write</B> (where and what you teach, 300 characters at most) and your display name are read by whoever reviews requests: the Terminal Learning team, or the person in charge of your institution. The note is erased as soon as the request is handled (accepted or declined) or you withdraw it. If you give your <B>school code</B>, your request goes to the person who manages the school: they see your <B>email address</B> while your request is waiting, to recognise you, and no longer after that. Once your account is linked to the school, they see your profile (display name, role, creation date), the classes you teach there, their students and your assessments, and can remove your teacher access. The classes you create for the school stay with it if you leave or delete your account, with the assessments you wrote there. If you manage a school, the Terminal Learning team sees your email address, the date your account was created and how you sign in (Google, GitHub or email), to check that it is really you. Naming, accepting or removing someone leaves a trace in a log that only that team can read; it keeps the technical identifier of the account, without a name or an address, even after the account is deleted.
      </>
    ),
    purposesTitle: 'Why, on what basis and for how long',
    purposes: [
      <><B>Your account</B>, your progress, your classes, your exams, your certificates and your reports: to provide the service you ask for when you create an account (performance of the contract, that is, the <P to="/en/conditions">terms of use</P>). Kept until your account is deleted, except what you erase before and the exceptions in §6.</>,
      <><B>Your account emails</B> (confirming your address, choosing a new password, security alerts): same basis. Resend keeps a record of them for 30 days.</>,
      <><B>The email that tells us about a report</B>: same basis. The administrator erases it from their mailbox when the report is settled, or when you ask for your account to be deleted.</>,
      <><B>The date of the age screen</B>: to avoid opening an account for a child under 13, and be able to prove it (legitimate interest). Kept with your account.</>,
      <><B>The technical logs of the host</B>, including the IP address: to keep the site available and fend off attacks (legitimate interest). Vercel sets how long they last; we make no copy of them.</>,
      <><B>The audience and speed measurement</B>: to know which pages are useful and which are slow (legitimate interest). You can leave it with one click in §3. The number of sign-ups that came from Instagram follows the same rule; it is erased after about a year.</>,
      <><B>The error reports</B>: to find and repair failures (legitimate interest). Kept for 30 days. The failure counters, with no name or IP address, are erased after about 90 days.</>,
      <><B>The log of roles</B>: to know who gave or removed an access to students' data (legitimate interest). Kept for as long as the site exists, with no name or address.</>,
      <><B>The AI tutor</B>: on your consent, valid for 12 months (see §4).</>,
      <><B>Donations</B>: to know what the project receives and to comply with the law (legitimate interest and legal obligations). Kept for as long as the law requires.</>,
      <><B>Your requests about your rights</B>: because the law requires us to answer them. Kept for the time it takes to handle them.</>,
    ],
    purposesEnd: (
      <>
        Nothing is mandatory: without an email address, we cannot open an account, but every lesson stays available.
        Your data is neither sold nor used for advertising, and no program takes alone a decision that would have legal effects for you.
      </>
    ),
    minorsTitle: 'Minors',
    minors: (
      <>
        In Belgium, the age of digital consent is set at <B>13 years</B>. Below that age, <B>we do not create an account</B>: a screen asks for your date of birth before any sign-up, and sign-up is refused under 13. That date is checked in your browser and is never sent to our servers. If the sign-up is accepted, only the date on which that screen was validated is recorded with your account. If it is refused, your browser keeps only, on your device, the date from which it will become possible again, and erases it on your first visit from that day on. Anonymous use remains available with no age condition and gives access to all the lessons. If you are under 18, read this page with a parent if anything is unclear: that person can write to us to see, correct or have your data deleted.
      </>
    ),
  },
  s3: {
    title: '3. Third-party services',
    vercelTitle: 'Vercel (hosting)',
    vercel: (
      <>
        The application is hosted on Vercel (Vercel Inc., United States). Vercel
        may collect connection data (IP address, browser
        configuration) for security and performance purposes, in accordance with its{' '}
        <A href={LINKS.vercel}>privacy policy</A>.
        Vercel adheres to the EU–U.S.
        Data Privacy Framework, which governs transfers outside the EU. Vercel also processes
        this data for its own needs, such as the security of its platform, and is then the controller.
      </>
    ),
    supabaseTitle: 'Supabase (accounts, sync and counters)',
    supabase: (
      <>
        If you create an account, authentication (email / GitHub / Google OAuth)
        and the syncing of your progress rely on{' '}
        <A href={LINKS.supabase}>Supabase</A>{' '}
        (Supabase Pte. Ltd, Singapore), acting as a processor. The
        database is hosted in the European Union (region <C>eu-west-1</C>, Ireland).
        That commitment covers the database and its backups: screenshots, technical
        logs and support may be processed elsewhere.
        Supabase uses hosting sub-processors (Amazon Web Services,
        Google, Cloudflare, Vercel, Upstash); data transfers outside the EU
        are governed by the EU standard contractual clauses (2021/914),
        in accordance with its{' '}
        <A href={LINKS.supabaseDpa}>data processing addendum</A>.
        Without an account, your browser only sends it two things: the counters
        described below and, if you open a certificate, its number to check it.
        Your account emails (confirming your address, choosing a new password)
        are sent through <A href={LINKS.resend}>Resend</A> (Plus Five Five, Inc., United States, a participant in the
        EU–U.S. Data Privacy Framework), which receives your email address and the message for that purpose, and keeps them for 30 days.
      </>
    ),
    supportTitle: 'Ko-fi and GitHub Sponsors (support) — only if you click',
    support: (
      <>
        The support buttons on the home page are plain links: nothing is loaded
        from these services until you open them. If you donate, your data
        (name, email, payment) is processed by{' '}
        <A href={LINKS.kofi}>Ko-fi</A> or by <A href={LINKS.github}>GitHub</A> and their
        payment providers. We never see your payment method; we only
        receive what the service shows us about a donation, such as your name, your
        email, your message and the amount.
      </>
    ),
    analyticsTitle: 'Audience measurement & error tracking',
    analytics: (
      <>
        Terminal Learning uses Vercel Analytics (audience measurement{' '}
        <B>with no cookie</B> and no advertising identifier), Vercel Speed Insights (measurement
        of page speed, with no cookie either) and Sentry (tracking of technical errors
        and of a sample of loading times; reports go through our own
        domain, are received in the EU and are stripped of personal information such as
        email addresses, keys and tokens). To avoid counting the same visit twice, Vercel
        computes a fingerprint from the request and erases it after 24 hours. Sentry (Functional
        Software, Inc., United States, which adheres to the Data Privacy Framework) keeps the reports for 30 days
        and may also process them in the United States. When Python or the Linux machine breaks down in
        your browser, our database, at Supabase, also counts the failure: the day, the
        page, the browser, the system and the type of error. We record neither your account,
        nor your IP address, nor what you typed with these counters. They are erased
        after about 90 days. If you create an account after visiting the{' '}
        <A href="/en/reels">Instagram tips page</A>, our database also adds 1 to the number of
        sign-ups of the week that came from that page or from the lesson of a tip: neither your
        account nor your IP address is noted with that number, erased after about a year. In a
        week when only one person signs up, though, the administrator can guess who. To
        count, the site remembers this while it stays open in the tab, and writes nothing more in
        your browser.
      </>
    ),
    optOut: {
      lead: 'You can leave the audience and speed measurement, and the sign-up counter, on this device. Error tracking stays on.',
      turnOff: 'Stop counting my visits',
      turnOn: 'Count my visits again',
      off: 'Your visits are no longer counted in this browser.',
      on: 'Your visits are counted, with no cookie.',
      failed: 'Your browser refuses to save this choice: site storage is blocked there.',
    },
  },
  s4: {
    title: '4. AI tutor — data processing (BYOK)',
    intro: (
      <>
        The AI tutor is <B>optional</B>{' '}
        and switched off by default. It works in <strong>BYOK</strong>{' '}
        mode (Bring Your Own Key) — you bring your own API key from the provider of
        your choice. This section describes precisely which data flows,
        who sees it, and how long it is kept.
      </>
    ),
    aiAct: (
      <>
        Within the meaning of the European regulation on artificial intelligence (AI Act —
        Regulation (EU) 2024/1689), we consider the AI tutor to be a system under a{' '}
        <B>transparency obligation</B>{' '}
        (article 50), and not a high-risk system. Before your first question, then
        throughout the conversation, the panel tells you that you are talking to an AI and
        that it can be wrong. Its role is limited to helping you learn: it does not grade
        and does not control any access. Exercises, exams and certificates are checked by
        a program with fixed rules, without AI.
      </>
    ),
    archTitle: 'Serverless architecture',
    arch: (
      <>
        <B>No Terminal Learning server sees your key or your questions.</B>{' '}
        When you ask the tutor a question, your browser calls
        the API of the provider you chose directly (OpenRouter
        or Anthropic). Terminal Learning has no
        intermediary in the chain — this choice is built into
        the architecture (see{' '}
        <A href={LINKS.adr002}>ADR-002</A>
        ).
      </>
    ),
    sentTitle: 'Data sent to the provider with each question',
    sent: [
      <>A system instruction explaining that the AI is your shell tutor, adapted to your language, the chosen mode and your role (student, teacher…).</>,
      <>Static context about the platform (modules, lessons, career paths, how the simulated terminal works — no personal progress).</>,
      <>The context of the current lesson if you ask the question from a lesson (chosen environment, title, theory and exercise statement, public curriculum data; neither your commands nor your attempts).</>,
      <>The question you type, and the latest messages of the current conversation (questions and answers), to keep the thread.</>,
      <>Apart from questions: if you ask for the credit of your OpenRouter key in the settings, your key is sent to OpenRouter, without any question or progress data.</>,
    ],
    notSentTitle: <>Data <em>not</em> sent</>,
    notSent: [
      <>Your input history in the practice terminal.</>,
      <>Your progress data (lessons passed, scores).</>,
      <>Your email, your Supabase identifier, your OAuth profile.</>,
      <>Earlier questions outside the short conversation window (in-memory transcript only, never persisted).</>,
    ],
    keyTitle: 'Local storage of your key',
    keyLead: <>Your API key is stored <B>only in this browser</B>:</>,
    key: [
      <><B>Default mode</B>: localStorage in plain text (handy, but not advised for a key tied to a means of payment).</>,
      <><B>Opt-in encrypted mode</B>: IndexedDB + AES-GCM 256 bits + PBKDF2 ≥ 210,000 iterations derived from a passphrase you choose. Recommended for paid keys. The passphrase is requested each time the tutor is <em>reopened</em> (never persisted — only in React memory while the panel stays open; erased on closing). The settings ask for it again each time the credit is read, and forget it right away.</>,
      <>You can delete your key at any time with the “Forget my key” button in the panel or on the <C>/app/settings</C> page.</>,
    ],
    threatTitle: 'Threat model of the encrypted mode (transparency)',
    threatLead: 'The encrypted mode protects against some scenarios, not all. Here is precisely what it covers:',
    threats: [
      <><Covered>Covered</Covered> — <strong>XSS</strong>: a malicious script injected through a vulnerability only reads an encrypted IndexedDB, unusable without your passphrase.</>,
      <><Covered>Covered</Covered> — <strong>DevTools inspection</strong>: someone curious who opens the Application → IndexedDB tab only sees encrypted bytes; the passphrase is never persisted and disappears when the panel is closed.</>,
      <><NotCovered>Not covered</NotCovered> — <strong>Browser extension with the <code className="text-[var(--github-red)]">{'<all_urls>'}</code> permission</strong>: this kind of extension can read the decrypted IndexedDB at the moment you use the tutor (key active in memory). The real defence for this scenario is isolation in a <strong>Web Worker</strong>, planned for V1.5 of the tutor (ticket <A href={LINKS.thi114}>THI-114</A>). In the meantime, if your key has a high monetary value, use a dedicated browser profile with no third-party extension to use the tutor.</>,
    ],
    consentTitle: 'Consent and duration',
    consent: (
      <>
        Before the tutor is used for the first time, a consent notice
        sums up the points above and asks you to confirm that you are{' '}
        <B>18 or over</B>: OpenRouter, the recommended provider, requires it. This limit
        only concerns the tutor; the lessons, the exercises and the terminal stay open without it.
        Your consent is recorded
        locally (acceptance date + version + expiry date) and is{' '}
        <B>valid for 12 months</B>.
        After that, the tutor will ask for your consent again. You can
        withdraw it at any time from the settings page.
      </>
    ),
    providersTitle: 'Policies of third-party providers',
    providersLead: (
      <>
        Once the request is sent, the data is processed by the
        provider you chose under <em>its own</em> privacy
        policy:
      </>
    ),
    providers: [
      <><A href={LINKS.openrouter}>OpenRouter</A> (one account for several models; the model offered by default is paid). OpenRouter passes your question to a host of the model: each time, we ask it to leave out those that collect data, and DeepSeek does not go through its official API.</>,
      <><A href={LINKS.anthropic}>Anthropic (Claude)</A></>,
    ],
    tip: (
      <>
        <B>Tip</B>: if you use a shared key (school account, organisation), also check the provider's policy on keeping prompts for model training. Most let you refuse this use in their settings.
      </>
    ),
  },
  s5: {
    title: '5. Cookies and local storage',
    body: (
      <>
        Terminal Learning does not use tracking or advertising cookies.
        Your browser keeps what makes the site work. In <C>localStorage</C>:
        your progress, your settings (including opting out of the audience measurement and the look you kept for your terminal), the page you reached in the comic and how you like to read it, your sign-in session and your account number if you are signed in, the end date
        of a refusal at the age screen, the path exam in progress (your commands and your name in the terminal, so you can resume it
        for 30 days) and, if you use the AI tutor, your consent, the provider and model you chose, and your key
        in the default mode. In <C>sessionStorage</C>, erased when the tab is closed:
        the validation of the age screen, the terminal of the lessons you started (your commands, what it shows and your name in the terminal, so you find it again after visiting another page) and, if you arrive from Moodle, the sign-in ticket while you link your account, along with a few technical markers (return page, tutor settings). If you ask for a new password, your address stays there too. When you ask for that link or create an account, the language and the page you were going to are kept in <C>localStorage</C>, because the email opens a new tab. In <C>IndexedDB</C>: your key, if you chose the encrypted mode.
        If you arrive from Moodle, small technical cookies lasting 10 minutes at most check that the sign-in really comes from your browser, then are erased or expire.
        None of this is used to track you: it is what it takes to provide the service you ask for, and that is why the site shows no consent banner. What is in <C>localStorage</C> stays there until you erase it in your browser. Signing out already erases what comes from your account, except an exam in progress. What leaves your device is described in §2 and §3.
      </>
    ),
  },
  s6: {
    title: '6. Your rights (GDPR)',
    lead: (
      <>
        In accordance with the General Data Protection Regulation (GDPR —
        Regulation (EU) 2016/679) and the Belgian Act of 30 July 2018 on the
        protection of natural persons with regard to the processing of personal
        data, you have the following rights:
      </>
    ),
    rights: [
      <><B>Right of access</B>: consult the data concerning you.</>,
      <><B>Right to rectification</B>: correct inaccurate data.</>,
      <><B>Right to erasure</B>: erase your local data in your browser settings, and ask us to delete your account.</>,
      <><B>Right to data portability</B>: ask us for a copy of your data in a reusable file.</>,
      <><B>Rights to object and to restriction</B>: ask us to stop or restrict a processing, in particular those based on our legitimate interest.</>,
      <><B>Withdrawal of consent</B>: for the AI tutor, at any time from the settings page.</>,
    ],
    account: (
      <>
        If you have created an account, these rights also apply to the associated data
        (email, profile, synced progress, classes, reports): contact us for access to,
        rectification, erasure or portability of that data. It is kept for as long as
        your account exists. There is no button to delete your account yet: ask us,
        and we erase the account with everything attached to it
        (progress, class enrolments, reports and their screenshots). The only exceptions:
        teacher classes created for a school, which stay with it, and the log of roles
        (see “Classes” above).
      </>
    ),
    contact: (
      <>
        For any request that concerns your personal data (access, rectification,
        erasure, account deletion…), write to <Mail />. If you have an account, you can also
        use “Help & feedback” in the application, which only the administrator reads. For a
        general question, you can open an issue on GitHub:
        <A href={LINKS.issues} spaced>
          github.com/thierryvm/TerminalLearning/issues
        </A>. Issues are public: never put personal data in them.
        It is free, and we answer <B>within one month</B>. If a request is complex, we tell you
        within that time that we need longer, two more months at most. We may ask you to confirm that the account is really yours.
      </>
    ),
  },
  s7: {
    title: '7. Supervisory authority',
    body: (
      <>
        In Belgium, the data protection authority is the{' '}
        <B>Data Protection Authority (APD)</B> —
        <A href={LINKS.apd} spaced>
          autoriteprotectiondonnees.be
        </A>.
        Its address: rue de la Presse 35, 1000 Brussels.
        You can lodge a complaint with this authority if you believe that
        your rights are not being respected; its site says whether it is receiving complaints at the moment.
        You can also turn to the authority of the country where you live or work, or go to court.
      </>
    ),
  },
  s8: {
    title: '8. Changes',
    body: (
      <>
        This policy may be updated. The date of the last change is
        shown at the top of this page. Significant changes will be announced
        on the GitHub repository.
      </>
    ),
  },
  footer: ' · Open source project · MIT License',
  scrollTop: 'Back to top',
  seo: {
    title: 'Privacy policy — Terminal Learning',
    description:
      'What Terminal Learning collects and does not collect: anonymous use without an account, the data of an optional account, how long it is kept, your GDPR rights and how to exercise them.',
  },
};

export const PRIVACY_COPY: Record<Locale, PrivacyCopy> = { fr, en };
