import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Terminal, ArrowLeft, Shield, ArrowUp } from 'lucide-react';
import { Button } from './ui/button';
import { usePageSEO } from '../hooks/useLessonSEO';
import { PAGE_SEO } from '../data/pageSeo';

/**
 * @component PrivacyPolicy
 * @description Politique de confidentialité (RGPD belge/européen).
 * Usage anonyme sans collecte ; compte optionnel (Supabase Auth) = données
 * personnelles collectées, décrites aux §2 et §3.
 */
export function PrivacyPolicy() {
  const navigate = useNavigate();
  const [showScrollTop, setShowScrollTop] = useState(false);
  usePageSEO(PAGE_SEO.privacy);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 600);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="min-h-dvh bg-[var(--github-bg)] text-[var(--github-text-primary)]" style={{ fontFamily: 'Inter, sans-serif' }}>
      {/* Nav */}
      <nav className="border-b border-[var(--github-border-primary)]/50 px-6 pb-4 pt-[max(1rem,var(--inset-top))] flex items-center justify-between max-w-4xl mx-auto">
        <div className="flex items-center gap-2.5">
          <Terminal size={18} className="text-emerald-400" />
          <span className="font-mono text-sm text-[var(--github-text-primary)]">Terminal Learning</span>
        </div>
        <Button
          variant="nav-link"
          size="link-inline"
          onClick={() => navigate('/')}
          className="text-sm gap-2"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Retour
        </Button>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-12">
        <div className="flex items-center gap-3 mb-8">
          <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
            <Shield size={20} className="text-emerald-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[var(--github-text-primary)]">Politique de confidentialité</h1>
            <p className="text-[var(--github-text-secondary)] text-sm">Dernière mise à jour : 14 décembre 2026</p>
          </div>
        </div>

        <div className="space-y-8 text-[var(--github-text-secondary)] leading-relaxed">

          <section>
            <h2 className="text-lg font-semibold text-[var(--github-text-primary)] mb-3">1. Responsable du traitement</h2>
            <p>
              Terminal Learning est un projet open source personnel hébergé sur GitHub
              (<code className="text-emerald-400 text-sm">github.com/thierryvm/TerminalLearning</code>)
              et déployé via Vercel. Il n'est pas géré par une entité commerciale.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[var(--github-text-primary)] mb-3">2. Données collectées</h2>
            <p className="mb-3">
              <strong className="text-[var(--github-text-primary)]">Aucun compte n'est requis pour utiliser Terminal Learning.</strong>{' '}
              Ce que nous traitons dépend du fait que tu crées, ou non, un compte optionnel.
            </p>
            <h3 className="text-[var(--github-text-primary)] font-medium mb-2">Sans compte (par défaut)</h3>
            <ul className="list-disc list-inside space-y-2 ml-2 mb-4">
              <li>Aucune donnée personnelle n'est collectée par Terminal Learning.</li>
              <li>Ta progression est stockée <strong className="text-[var(--github-text-primary)]">localement</strong> dans ton navigateur
                  (<code className="text-emerald-400 text-sm">localStorage</code>) — elle ne quitte pas ton appareil.</li>
              <li>Tes réglages restent eux aussi sur cet appareil, sans être envoyés : l'environnement choisi, l'accès libre
                  et le parcours par métier que tu suis. Ils ne sont pas effacés à la déconnexion ; « Ne plus suivre » sur la
                  page du parcours retire ce dernier.</li>
              <li>Aucun cookie de tracking ou publicitaire n'est utilisé.</li>
            </ul>
            <h3 className="text-[var(--github-text-primary)] font-medium mb-2">Avec un compte optionnel (email ou OAuth GitHub / Google)</h3>
            <p className="text-sm mb-2">
              Si tu choisis de créer un compte pour synchroniser ta progression entre appareils, nous traitons alors des données personnelles via <strong className="text-[var(--github-text-primary)]">Supabase</strong> (voir §3) :
            </p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li>Ton <strong className="text-[var(--github-text-primary)]">adresse email</strong> et, en cas de connexion OAuth, les informations de profil transmises par GitHub ou Google (identifiant, nom d'affichage, avatar).</li>
              <li>Ta <strong className="text-[var(--github-text-primary)]">progression synchronisée</strong> (leçons complétées, scores), stockée sur les serveurs Supabase.</li>
              <li>La <strong className="text-[var(--github-text-primary)]">date de validation de l'écran d'âge</strong> — un simple horodatage, jamais ta date de naissance (voir « Mineurs » ci-dessous).</li>
            </ul>
            <div className="mt-4 p-4 rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]">
              <h3 className="text-[var(--github-text-primary)] font-medium mb-2">Classes</h3>
              <p className="text-sm">
                Si tu rejoins la classe d'un enseignant avec son code d'invitation (c'est la seule façon d'entrer dans une classe), cet enseignant voit ton <strong className="text-[var(--github-text-primary)]">nom d'affichage</strong> (celui transmis par GitHub ou Google en cas de connexion OAuth), la date à laquelle tu as rejoint la classe, et la liste des <strong className="text-[var(--github-text-primary)]">leçons que tu as réussies avec leurs dates</strong>. Si la classe dépend d'un établissement, son responsable a le même accès. Personne ne voit ton adresse e-mail. L'enseignant peut exporter ce suivi dans un fichier pour son usage pédagogique. Lorsque l'établissement utilise Terminal Learning pour ses cours, c'est lui qui décide de cet usage ; nous ne traitons ces données que pour afficher ce suivi. Tu peux quitter une classe à tout moment depuis ta page Profil : ton nom disparaît alors de son suivi, et ta progression à toi reste intacte. L'enseignant peut aussi te retirer de sa classe.
              </p>
              <p className="text-sm mt-2">
                Si tu demandes l'accès enseignant, la <strong className="text-[var(--github-text-primary)]">note que tu écris</strong> (où et quoi tu enseignes, 300 caractères au plus) et ton nom d'affichage sont lus par la personne qui valide les demandes : l'équipe Terminal Learning, ou le responsable de ton établissement. La note est effacée dès que tu retires ta demande ou qu'elle est refusée ; si elle est acceptée, elle reste attachée à ton compte comme trace de la validation.
              </p>
            </div>
            <div className="mt-4 p-4 rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]">
              <h3 className="text-[var(--github-text-primary)] font-medium mb-2">Mineurs</h3>
              <p className="text-sm">
                En Belgique, l'âge du consentement numérique est fixé à <strong className="text-[var(--github-text-primary)]">13 ans</strong>. En dessous de cet âge, <strong className="text-[var(--github-text-primary)]">nous ne créons pas de compte</strong> : un écran demande ta date de naissance avant toute inscription, et l'inscription est refusée sous 13 ans. Cette date est vérifiée dans ton navigateur et n'est jamais transmise à nos serveurs. Si l'inscription est acceptée, seule la date à laquelle cet écran a été validé est enregistrée avec ton compte. Si elle est refusée, ton navigateur garde uniquement, sur ton appareil, la date à partir de laquelle elle redeviendra possible, et l'efface dès ta première visite à partir de ce jour-là. L'usage anonyme reste accessible sans condition d'âge et donne accès à la totalité des leçons.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[var(--github-text-primary)] mb-3">3. Services tiers</h2>

            <div className="space-y-4">
              <div className="p-4 rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]">
                <h3 className="text-[var(--github-text-primary)] font-medium mb-2">Vercel (hébergement)</h3>
                <p className="text-sm">
                  L'application est hébergée sur Vercel (Vercel Inc., États-Unis). Vercel
                  peut collecter des données de connexion (adresse IP, configuration du
                  navigateur) à des fins de sécurité et de performance, conformément à sa{' '}
                  <a href="https://vercel.com/legal/privacy-notice" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:text-emerald-300 underline">politique de confidentialité</a>.
                  Vercel adhère au cadre de protection des données UE–États-Unis (EU–U.S.
                  Data Privacy Framework) pour l'encadrement des transferts hors UE.
                </p>
              </div>

              <div className="p-4 rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]">
                <h3 className="text-[var(--github-text-primary)] font-medium mb-2">Supabase (comptes &amp; synchronisation) — uniquement si tu crées un compte</h3>
                <p className="text-sm">
                  Si tu crées un compte, l'authentification (email / OAuth GitHub / Google)
                  et la synchronisation de ta progression reposent sur{' '}
                  <a href="https://supabase.com/privacy" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:text-emerald-300 underline">Supabase</a>{' '}
                  (Supabase Pte. Ltd, Singapour), agissant comme sous-traitant. La base de
                  données est hébergée dans l'Union européenne (région <code className="text-emerald-400 text-sm">eu-west-1</code>, Irlande).
                  Supabase recourt à des sous-traitants d'infrastructure (Amazon Web Services,
                  Google, Cloudflare, Fly.io, Upstash) ; les transferts de données hors UE
                  sont encadrés par les clauses contractuelles types de l'UE (2021/914),
                  conformément à son{' '}
                  <a href="https://supabase.com/legal/customer-resources/data-processing-addendum" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:text-emerald-300 underline">accord de traitement des données</a>.
                  Aucune donnée n'est transmise à Supabase tant que tu n'as pas créé de compte.
                </p>
              </div>

              <div className="p-4 rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]">
                <h3 className="text-[var(--github-text-primary)] font-medium mb-2">Mesure d'audience &amp; suivi d'erreurs</h3>
                <p className="text-sm">
                  Terminal Learning utilise Vercel Analytics (mesure d'audience{' '}
                  <strong className="text-[var(--github-text-primary)]">sans cookie</strong> ni identifiant publicitaire)
                  et Sentry (suivi des erreurs techniques, point d'ingestion dans l'UE, données purgées des informations personnelles).
                </p>
              </div>

            </div>
          </section>

          <section id="ai-processing" className="scroll-mt-24">
            <h2 className="text-lg font-semibold text-[var(--github-text-primary)] mb-3">4. Tuteur IA — traitement des données (BYOK)</h2>
            <p className="mb-3">
              Le tuteur IA est <strong className="text-[var(--github-text-primary)]">optionnel</strong>{' '}
              et désactivé par défaut. Il fonctionne en mode <strong>BYOK</strong>{' '}
              (Bring Your Own Key) — tu apportes ta propre clé API du provider de
              ton choix. Cette section décrit précisément quelles données circulent,
              qui les voit, et combien de temps elles sont conservées.
            </p>
            <p className="mb-3 text-sm">
              Au sens du Règlement européen sur l'intelligence artificielle (AI Act —
              Règlement UE 2024/1689), le tuteur IA est un{' '}
              <strong className="text-[var(--github-text-primary)]">système d'IA à risque limité</strong> :
              tu es informé que tu interagis avec une IA, et son rôle se limite à t'aider
              à apprendre — il n'évalue pas, ne note pas et ne conditionne aucun accès.
            </p>

            <div className="space-y-4">
              <div className="p-4 rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]">
                <h3 className="text-[var(--github-text-primary)] font-medium mb-2">Architecture sans serveur</h3>
                <p className="text-sm">
                  <strong className="text-[var(--github-text-primary)]">Aucun serveur Terminal Learning ne voit ta clé ni tes questions.</strong>{' '}
                  Quand tu poses une question au tuteur, ton navigateur appelle
                  directement l'API du provider que tu as choisi (OpenRouter,
                  Anthropic, OpenAI ou Gemini). Terminal Learning n'a pas
                  d'intermédiaire dans la chaîne — ce choix est figé dans
                  l'architecture (cf.{' '}
                  <a
                    href="https://github.com/thierryvm/TerminalLearning/blob/main/docs/adr/ADR-002-openrouter-byok-tiers.md"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-400 hover:text-emerald-300 underline"
                  >
                    ADR-002
                  </a>
                  ).
                </p>
              </div>

              <div className="p-4 rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]">
                <h3 className="text-[var(--github-text-primary)] font-medium mb-2">Données envoyées au provider à chaque question</h3>
                <ul className="list-disc list-inside space-y-1 text-sm ml-2">
                  <li>Une consigne système expliquant que l'IA est ton tuteur shell (frozen, identique à chaque appel).</li>
                  <li>Un contexte statique de la plateforme (nombre de modules, environnements supportés — pas de progression personnelle).</li>
                  <li>Le contexte de la leçon en cours si tu poses la question depuis une leçon (slug + objectif pédagogique public).</li>
                  <li>La question que tu tapes.</li>
                </ul>
              </div>

              <div className="p-4 rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]">
                <h3 className="text-[var(--github-text-primary)] font-medium mb-2">Données <em>non</em> envoyées</h3>
                <ul className="list-disc list-inside space-y-1 text-sm ml-2">
                  <li>Ton historique de saisie dans le terminal d'entraînement.</li>
                  <li>Tes données de progression (leçons réussies, scores).</li>
                  <li>Ton email, ton identifiant Supabase, ton profil OAuth.</li>
                  <li>Les questions précédentes hors fenêtre courte de conversation (transcript in-memory uniquement, jamais persistant).</li>
                </ul>
              </div>

              <div className="p-4 rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]">
                <h3 className="text-[var(--github-text-primary)] font-medium mb-2">Conservation locale de ta clé</h3>
                <p className="text-sm mb-2">
                  Ta clé API est stockée <strong className="text-[var(--github-text-primary)]">uniquement sur ce navigateur</strong> :
                </p>
                <ul className="list-disc list-inside space-y-1 text-sm ml-2">
                  <li><strong className="text-[var(--github-text-primary)]">Mode par défaut</strong> : localStorage en clair (suffisant pour les clés `:free` sans risque financier).</li>
                  <li><strong className="text-[var(--github-text-primary)]">Mode chiffré opt-in</strong> : IndexedDB + AES-GCM 256 bits + PBKDF2 ≥ 210 000 itérations dérivées d'une passphrase que tu choisis. Recommandé pour les clés payantes. La passphrase est demandée à chaque <em>réouverture</em> du tuteur (jamais persistée — uniquement en mémoire React tant que le panel reste ouvert ; effacée à la fermeture).</li>
                  <li>Tu peux supprimer ta clé à tout moment via le bouton « Oublier ma clé » dans le panel ou la page <code className="text-emerald-400 text-sm">/app/settings</code>.</li>
                </ul>
                <h4 className="text-[var(--github-text-primary)] font-medium mt-4 mb-2 text-sm">Modèle de menace du mode chiffré (transparence)</h4>
                <p className="text-sm mb-2">
                  Le mode chiffré protège contre certains scénarios, pas tous. Voici précisément ce qu'il couvre :
                </p>
                <ul className="list-disc list-inside space-y-1 text-sm ml-2">
                  <li><strong className="text-emerald-400">Couvert</strong> — <strong>XSS</strong> : un script malveillant injecté via une vulnérabilité ne lit qu'un IndexedDB chiffré, inutilisable sans ta passphrase.</li>
                  <li><strong className="text-emerald-400">Couvert</strong> — <strong>Inspection DevTools</strong> : un curieux qui ouvre l'onglet Application → IndexedDB ne voit que des bytes chiffrés ; la passphrase n'est jamais persistée et disparaît à la fermeture du panel.</li>
                  <li><strong className="text-[var(--github-red)]">Non couvert</strong> — <strong>Extension navigateur avec permission <code className="text-[var(--github-red)]">{'<all_urls>'}</code></strong> : ce type d'extension peut lire l'IndexedDB déchiffré au moment où tu utilises le tuteur (clé en mémoire active). La vraie défense pour ce scénario est l'isolation par <strong>Web Worker</strong>, planifiée pour la V1.5 du tuteur (ticket <a href="https://linear.app/thierryvm/issue/THI-114" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:text-emerald-300 underline">THI-114</a>). En attendant, si ta clé a une valeur monétaire élevée, utilise un profil navigateur dédié sans extension tierce pour utiliser le tuteur.</li>
                </ul>
              </div>

              <div className="p-4 rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]">
                <h3 className="text-[var(--github-text-primary)] font-medium mb-2">Consentement et durée</h3>
                <p className="text-sm">
                  Avant la première utilisation du tuteur, un encart de consentement
                  liste les trois points ci-dessus. Ton consentement est tracé
                  localement (date d'acceptation + version + date d'expiration) et{' '}
                  <strong className="text-[var(--github-text-primary)]">valable 12 mois</strong>.
                  Au-delà, le tuteur te re-demandera ton consentement. Tu peux le
                  révoquer à tout moment depuis la page paramètres.
                </p>
              </div>

              <div className="p-4 rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]">
                <h3 className="text-[var(--github-text-primary)] font-medium mb-2">Politiques des providers tiers</h3>
                <p className="text-sm mb-2">
                  Une fois la requête envoyée, les données sont traitées par le
                  provider que tu as choisi selon <em>sa</em> politique de
                  confidentialité :
                </p>
                <ul className="list-disc list-inside space-y-1 text-sm ml-2">
                  <li><a href="https://openrouter.ai/privacy" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:text-emerald-300 underline">OpenRouter</a> (recommandé pour débuter — modèles `:free` gratuits)</li>
                  <li><a href="https://www.anthropic.com/legal/privacy" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:text-emerald-300 underline">Anthropic (Claude)</a></li>
                  <li><a href="https://openai.com/policies/privacy-policy/" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:text-emerald-300 underline">OpenAI</a></li>
                  <li><a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:text-emerald-300 underline">Google (Gemini)</a></li>
                </ul>
                <p className="text-sm mt-3">
                  <strong className="text-[var(--github-text-primary)]">Conseil</strong> : si tu utilises une clé partagée (compte d'école, organisation), vérifie aussi la politique du provider sur la conservation des prompts pour usage entraînement modèle. La plupart proposent un opt-out, OpenRouter le fait par défaut sur les modèles non-`:free`.
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[var(--github-text-primary)] mb-3">5. Cookies</h2>
            <p>
              Terminal Learning n'utilise pas de cookies de tracking ou publicitaires.
              Ta progression est sauvegardée dans le <code className="text-emerald-400 text-sm">localStorage</code> du navigateur ;
              elle ne quitte ton appareil que si tu crées un compte optionnel pour la synchroniser (voir §2 et §3).
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[var(--github-text-primary)] mb-3">6. Tes droits (RGPD)</h2>
            <p className="mb-3">
              Conformément au Règlement Général sur la Protection des Données (RGPD —
              Règlement UE 2016/679) et à la loi belge du 30 juillet 2018 relative à la
              protection des personnes physiques à l'égard des traitements de données à
              caractère personnel, tu disposes des droits suivants :
            </p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong className="text-[var(--github-text-primary)]">Droit d'accès</strong> : consulter les données te concernant.</li>
              <li><strong className="text-[var(--github-text-primary)]">Droit de rectification</strong> : corriger des données inexactes.</li>
              <li><strong className="text-[var(--github-text-primary)]">Droit à l'effacement</strong> : supprimer tes données locales via les paramètres de ton navigateur.</li>
              <li><strong className="text-[var(--github-text-primary)]">Droit à la portabilité</strong> : exporter tes données de progression depuis ton navigateur.</li>
            </ul>
            <p className="mt-3 text-sm">
              Si tu as créé un compte, ces droits s'appliquent aussi aux données associées
              (email, profil, progression synchronisée) : contacte-nous pour l'accès, la
              rectification, l'effacement ou la portabilité de ces données.
            </p>
            <p className="mt-3">
              Pour toute question relative à la vie privée, contacte-nous via GitHub :
              <a href="https://github.com/thierryvm/TerminalLearning/issues"
                target="_blank" rel="noopener noreferrer"
                className="text-emerald-400 hover:text-emerald-300 ml-1 underline">
                github.com/thierryvm/TerminalLearning/issues
              </a>
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[var(--github-text-primary)] mb-3">7. Autorité de contrôle</h2>
            <p>
              En Belgique, l'autorité de protection des données est l'
              <strong className="text-[var(--github-text-primary)]">Autorité de Protection des Données (APD)</strong> —
              <a href="https://www.autoriteprotectiondonnees.be" target="_blank" rel="noopener noreferrer"
                className="text-emerald-400 hover:text-emerald-300 ml-1 underline">
                autoriteprotectiondonnees.be
              </a>.
              Tu peux introduire une plainte auprès de cette autorité si tu estimes que
              tes droits ne sont pas respectés.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[var(--github-text-primary)] mb-3">8. Modifications</h2>
            <p>
              Cette politique peut être mise à jour. La date de dernière modification est
              indiquée en haut de cette page. Les modifications importantes seront annoncées
              sur le dépôt GitHub.
            </p>
          </section>
        </div>
      </main>

      <footer className="border-t border-[var(--github-border-primary)]/50 px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center text-[var(--github-text-secondary)] text-sm">
        <span className="font-mono">Terminal Learning</span> · Projet open source · MIT License
      </footer>

      {/* ── SCROLL TO TOP ───────────────────────────────────────── */}
      {showScrollTop && (
        <Button
          variant="floating"
          size="icon-round"
          onClick={() => {
            const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
          }}
          aria-label="Retour en haut"
          className="fixed right-6 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-50 w-11 h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
        >
          <ArrowUp size={18} aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}
