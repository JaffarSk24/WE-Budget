// Texts of the Features screen in French. Spread into fr.js; the keys match help-en.js.
export const helpFr = {
  'nav-help': 'Fonctionnalités',
  'help-subtitle': 'Ce que WE Budget sait faire et comment l’utiliser',
  'help-intro': 'Tout ce que l’app sait faire, au même endroit. Cliquez sur une ligne pour en savoir plus ; le bouton à la fin d’une description vous mène au bon endroit.',
  'help-search-placeholder': 'Rechercher, par exemple « enveloppe »',
  'help-filter-all': 'Tout',
  'help-filter-new': 'Nouveautés',
  'help-found': 'Trouvé : {n}',
  'help-none': 'Rien trouvé. Essayez un autre mot.',
  'help-badge-new': 'nouveau',
  'help-badge-desktop': 'sur l’ordinateur',
  'help-badge-phone': 'sur le téléphone',
  'help-open': 'Ouvrir : {screen}',
  'help-hint': 'Les nouveautés sont décrites dans Fonctionnalités',
  'help-hint-close': 'Ne plus afficher',
  'help-phone-row-hint': 'Ce que l’app sait faire et comment l’utiliser',
  'help-tab-today': 'Aujourd’hui',
  'help-tab-month': 'Mois',
  'help-tab-accounts': 'Comptes',
  'help-tab-more': 'Plus',

  'help-group-start': 'Premiers pas',
  'help-group-plan': 'Le plan',
  'help-group-money': 'Entrées et sorties d’argent',
  'help-group-accounts': 'Comptes et enveloppes',
  'help-group-recurring': 'Récurrents',
  'help-group-control': 'Planification et contrôle',
  'help-group-analytics': 'Analyses',
  'help-group-goals': 'Objectifs et dettes',
  'help-group-safety': 'Synchronisation et sécurité',
  'help-group-phone': 'Téléphone et rappels',

  // Getting started
  'help-first-steps-title': 'Premier lancement',
  'help-first-steps-short': 'Partir de zéro, se connecter avec Google, ouvrir un fichier ou voir la démo',
  'help-first-steps-body': `Au premier lancement, l’app propose quatre façons de commencer :

- Partir de zéro : ajoutez vos comptes et leur solde actuel. Les soldes sont calculés à partir de ce jour.
- Se connecter avec Google : si vous tenez déjà le budget sur un autre ordinateur, il arrive depuis le cloud.
- J’ai déjà un fichier : une sauvegarde WE Budget ou le résultat d’un import de tableur.
- Découvrir d’abord : un budget fictif pour tout essayer sans risque.

Supprimez la démo plus tard dans Paramètres, Données, avec Tout supprimer. L’app garde une copie avant de supprimer.`,

  'help-daily-routine-title': 'Une routine type',
  'help-daily-routine-short': 'Enveloppes, paiements récurrents, répartition des revenus, pointage et vérification',
  'help-daily-routine-body': `Le budget fonctionne le mieux ainsi :

1. Ajoutez des enveloppes à vos comptes (Comptes et enveloppes, l’icône de dossier sur un compte), par exemple Factures ou Courses.
2. Ajoutez vos paiements et revenus récurrents sur l’écran Récurrents. Les mois à venir se remplissent tout seuls.
3. Quand un revenu arrive, marquez-le effectué. L’app propose de le répartir : confirmez, et l’argent des prochains paiements est mis de côté.
4. Marquez les paiements effectués au fur et à mesure : le cercle sur la ligne, ou Space sur la ligne sélectionnée.
5. Notez les petites dépenses ou les revenus imprévus avec Saisie rapide (Cmd+N sur macOS, Ctrl+N sur Windows).
6. De temps en temps, cliquez sur Vérifier avec la banque sur l’écran Comptes et saisissez ce qu’affiche la banque.

Astuce : pointez les paiements tous les deux ou trois jours, et le chiffre Disponible dit toujours la vérité.`,

  'help-language-theme-title': 'Langue et thème',
  'help-language-theme-short': 'Quatorze langues, thème sombre ou clair',
  'help-language-theme-body': `L’app parle quatorze langues : russe, ukrainien, anglais, allemand, espagnol, slovaque, tchèque, français, portugais, chinois, hindi, bengali, arabe et ourdou. L’arabe et l’ourdou s’écrivent de droite à gauche, et toute l’interface s’inverse pour eux. Au premier démarrage, l’app prend la langue du système si elle la connaît, sinon l’anglais. Le thème est sombre ou clair.

Changez-les dans Paramètres, Apparence : Langue et Thème. Sur le téléphone, c’est dans l’onglet Plus.

Le choix est gardé avec le budget et passe sur vos autres appareils par la synchronisation.`,

  // The plan
  'help-payment-calendar-title': 'Calendrier des paiements',
  'help-payment-calendar-short': 'Chaque mois comme une liste de paiements et de revenus avec un statut',
  'help-payment-calendar-body': `L’écran Mois liste chaque paiement et revenu du mois par date. Il montre ce qui est prévu, ce qui a de l’argent mis de côté et ce qui a déjà eu lieu.

Les flèches de l’en-tête passent d’un mois à l’autre ; le bouton Opération en ajoute une. Les paiements qui attendent encore de l’argent sont mis en évidence. Les lignes effectuées se replient en une ligne Effectués ; Afficher la déplie.

En haut se trouvent un filtre par compte et Afficher les annulés. Les cartes au-dessus de la liste montrent le solde de départ, les revenus, les dépenses, l’argent mis de côté et ce qui reste en fin de mois.

Astuce : double-cliquez sur une ligne pour la modifier.`,

  'help-statuses-title': 'Statuts : prévu, mis de côté, effectué, annulé',
  'help-statuses-short': 'Ce que signifie chaque statut et comment le changer',
  'help-statuses-body': `Chaque opération a l’un de ces quatre statuts :

- Prévu : dans le plan, pas encore d’argent mis de côté. Ces dépenses sont mises en évidence.
- Mis de côté : l’argent est déjà sur la bonne enveloppe. L’opération reste dans le plan et ne compte plus comme disponible.
- Effectué : l’argent est réellement sorti ou entré.
- Annulé : sauté cette fois ; ne compte nulle part.

Le cercle au début d’une ligne la marque effectuée, la tirelire met l’argent de côté. Annulez une opération pour ce mois dans sa fenêtre ou en cochant plusieurs lignes.

Marquer effectué un paiement daté plus tard le déplace à aujourd’hui. Chaque changement peut être repris avec Annuler dans le message en bas.`,

  'help-balance-column-title': 'La colonne de solde',
  'help-balance-column-short': 'Ce qui reste sur le compte de la ligne après chaque paiement',
  'help-balance-column-body': `Sur l’écran Mois, la colonne Solde du compte montre l’argent sur le compte de la ligne après cette ligne : vous voyez tout de suite où un compte passerait sous zéro.

La ligne de total en bas montre le résultat du mois sur tous les comptes, comme la carte Fin du mois.

Astuce : choisissez un seul compte dans le filtre et la colonne se lit comme le relevé de ce compte.`,

  'help-bulk-actions-title': 'Actions groupées',
  'help-bulk-actions-short': 'Marquer effectué, mettre de côté, déplacer ou changer le compte de plusieurs lignes à la fois',
  'help-bulk-actions-body': `Cochez plusieurs lignes sur l’écran Mois et une barre apparaît en bas : Effectué, Mettre de côté, Remettre au plan, Annuler, Date, Compte, Répartir, Ajouter une étiquette et Retirer une étiquette.

La barre additionne les paiements cochés par compte, pratique pour voir combien sort de chaque carte.

Shift-clic sur une case coche une plage, X coche une ligne, Cmd/Ctrl+A coche toutes les lignes du mois, Esc efface les coches. Date fixe une date ou décale tout de quelques jours. Chaque action peut être annulée depuis le message en bas.`,

  'help-keyboard-title': 'Clavier',
  'help-keyboard-short': 'Travailler sur le mois et changer d’écran sans la souris',
  'help-keyboard-body': `Presque tout se fait au clavier :

- Cmd/Ctrl+N : saisie rapide ; Shift+Cmd/Ctrl+N : nouvelle opération.
- Cmd/Ctrl+1 à 9 : les sections dans l’ordre du menu.
- Cmd/Ctrl+F : recherche.
- Haut, Bas : lignes du mois ; Gauche, Droite : mois.
- Space : marquer la ligne effectuée, R : mettre l’argent de côté, X : cocher la ligne.
- Enter : modifier la ligne, Delete : la supprimer.
- Dans le calendrier du mois, les flèches passent d’un jour à l’autre, Enter ouvre le jour, N ajoute une opération ce jour-là.

Les touches sont rappelées en bas de l’écran Mois. Sur Windows, appuyez sur Ctrl au lieu de Cmd.`,

  'help-month-calendar-title': 'Le mois en calendrier',
  'help-month-calendar-short': 'Le même mois en semaines, avec glisser-déposer',
  'help-month-calendar-body': `Le sélecteur Liste / Calendrier de l’écran Mois affiche le mois en semaines du lundi au dimanche. Chaque jour montre jusqu’à trois opérations avec leur statut et leur montant (revenus avec un plus, paiements avec un moins, virements avec une flèche), « +2 autres » s’il y en a plus, et le total du jour.

Cliquez sur un jour pour sa liste avec les actions habituelles : marquer effectué, mettre de côté, modifier. Cliquez sur une opération pour la modifier. Faites glisser une opération prévue ou mise de côté sur un autre jour pour la déplacer.

Le filtre par compte et Afficher les annulés y fonctionnent aussi. L’app retient le choix ; le téléphone montre toujours la liste.`,

  'help-inline-edit-title': 'Le montant directement dans la ligne',
  'help-inline-edit-short': 'Cliquez sur un montant pour le changer sans ouvrir la fenêtre',
  'help-inline-edit-body': `Sur l’écran Mois, cliquez sur un montant, tapez le nouveau et appuyez sur Enter. Esc le laisse tel quel.

Pratique quand la facture d’électricité est un peu plus élevée que prévu. Si le paiement est ventilé, les parts suivent en proportion.`,

  'help-search-title': 'Recherche',
  'help-search-short': 'Trouver n’importe quel paiement par nom, note, catégorie ou montant',
  'help-search-body': `La recherche parcourt tout le plan : nom, note, catégorie, compte, étiquettes et montant. Tapez un montant comme 12,50, 12.50 ou simplement 12. La casse et les accents ne comptent pas : « kava » trouve « Káva ».

Ouvrez-la avec le bouton Rechercher de la barre latérale ou Cmd/Ctrl+F ; sur le téléphone avec la loupe en haut. Les filtres la restreignent par dates, type, compte (enveloppes comprises), catégorie, étiquette, statut, ou saisies rapides uniquement.

Sous les résultats, vous voyez les totaux de ce qui a été trouvé. Cliquez sur une ligne pour la modifier.

Astuce : un moyen rapide de voir combien un abonnement ou un magasin a coûté sur un an.`,

  // Money in and out
  'help-quick-entry-title': 'Saisie rapide',
  'help-quick-entry-short': 'Une petite dépense ou un revenu imprévu en deux secondes',
  'help-quick-entry-body': `La saisie rapide sert à ce qui n’était pas prévu : un café, des courses, un remboursement inattendu. Utilisez le bouton Saisie rapide de la barre latérale, Cmd/Ctrl+N, ou le plus rond sur le téléphone.

Choisissez Dépense ou Revenu, tapez le montant, la catégorie et, si vous voulez, pour quoi c’était. Ajouter encore garde la fenêtre ouverte pour la suivante ; Plus : étiquettes ajoute une étiquette.

Quand la catégorie a un plafond mensuel, la fenêtre montre ce qu’il en reste. Les règles de catégorie remplissent la catégorie d’après le texte.`,

  'help-quick-links-title': 'Saisie rapide depuis un raccourci iPhone, Siri ou Wallet',
  'help-quick-links-short': 'Un lien qui ouvre la saisie rapide déjà remplie',
  'help-quick-links-body': `L’app web ouvre la saisie rapide quand elle est ouverte avec un lien spécial. Placez-le sur un bouton, appelez-le à la voix ou lancez-le après chaque paiement par carte.

1. Dans Paramètres (sur le téléphone, l’onglet Plus), trouvez Saisie rapide depuis l’iPhone et appuyez sur Copier le lien.
2. Dans l’app Raccourcis, créez un raccourci avec l’action Ouvrir les URL et ce lien. Nommez-le Dépense et dites « Dis Siri, dépense ».
3. Pour une saisie après chaque paiement : Raccourcis, Automatisation, Transaction, vos cartes Wallet, Exécuter immédiatement, et mettez les variables Montant et Commerçant dans le lien.

Rien n’est enregistré tant que vous n’avez pas touché Enregistrer. Le lien s’ouvre dans Safari : connectez-vous aussi à Google là-bas, sinon la saisie n’atteindra pas le budget commun.`,

  'help-allocation-title': 'Répartir les revenus entre les enveloppes',
  'help-allocation-short': 'Combien virer sur chaque enveloppe jusqu’au prochain revenu',
  'help-allocation-body': `Quand le salaire arrive, l’app propose de le répartir : elle calcule combien virer sur chaque enveloppe pour couvrir les paiements jusqu’à la date choisie, et marque ces paiements comme mis de côté.

La fenêtre s’ouvre depuis le message qui suit le marquage d’un revenu effectué, et avec le bouton Répartir sur la vue d’ensemble et l’écran Comptes. Choisissez la source, les paiements jusqu’à quelle date, et cochez ceux que vous voulez. La ligne du bas montre ce qui reste disponible ou ce qui manque.

S’il n’y a pas assez pour tout, décochez ce qui peut attendre.`,

  'help-split-payments-title': 'Paiements ventilés',
  'help-split-payments-short': 'Un ticket, plusieurs catégories',
  'help-split-payments-body': `Un ticket de supermarché de 60€ peut se composer de 40€ de courses, 12€ de maison et 8€ pour les enfants. C’est à cela que sert la ventilation.

Dans la fenêtre du paiement, appuyez sur Ventiler et tapez les parts avec leurs catégories. La fenêtre montre ce qui reste à ventiler et enregistre dès que les parts tombent juste.

Les soldes voient toujours un seul paiement, tandis que les totaux par catégorie, les plafonds, les alertes et les analyses comptent chaque part dans sa catégorie. La ligne affiche « Courses +2 » avec les parts dans une infobulle. Quand le montant change (dans la ligne, au marquage effectué ou depuis un relevé), les parts suivent en proportion.`,

  'help-tags-title': 'Étiquettes et budgets de voyage',
  'help-tags-short': 'Regrouper des dépenses de plusieurs catégories : un voyage, des travaux, un projet',
  'help-tags-body': `Une étiquette regroupe des paiements de catégories différentes, comme « Week-end à Vienne » ou « Travaux ». Ajoutez-la dans les fenêtres de paiement, de paiement récurrent et de saisie rapide.

Une étiquette peut avoir une couleur, un budget et des dates. Créez-les et modifiez-les dans Paramètres, Étiquettes et voyages. Les Analyses montrent une carte par étiquette : ce qui est dépensé, ce qui est encore prévu, quelle part du budget est utilisée et pour quoi.

Le mois et la recherche filtrent par étiquette, et les lignes cochées reçoivent ou perdent une étiquette d’un coup. Une étiquette supprimée est retirée de toutes les opérations.`,

  'help-pass-through-title': 'Argent en transit',
  'help-pass-through-short': 'L’argent d’autres personnes qui ne fait que passer par votre compte',
  'help-pass-through-body': `Parfois, quelqu’un vous envoie de l’argent pour que vous payiez une facture à sa place. Ce n’est ni votre revenu ni votre dépense.

Cochez En transit dans la fenêtre de l’opération. Cet argent reste visible sur le compte mais n’entre ni dans les revenus, ni dans les dépenses, ni dans les analyses, et le patrimoine net l’exclut.`,

  'help-category-rules-title': 'Règles de catégorie',
  'help-category-rules-short': '« LIDL DEKUJE ZA NAKUP 1234 » devient tout seul « Lidl » dans Courses',
  'help-category-rules-body': `Une règle dit : quand le texte du paiement contient ces mots, utiliser cette catégorie. Les règles fonctionnent dans la saisie rapide et dans l’import de relevé.

Elles se trouvent dans Paramètres, Règles de catégorie, avec le bouton Nouvelle règle. Indiquez le texte, où chercher et comment comparer, et éventuellement le type et une fourchette de montants. Une règle peut aussi donner un nom lisible à la place de celui de la banque et envoyer le paiement sur une enveloppe.

Les règles sont testées de haut en bas, la première qui correspond l’emporte ; Monter et Descendre changent l’ordre. Tester un texte montre quelle règle s’appliquerait. Dans l’import de relevé, Toujours pour crée une règle en un clic.`,

  'help-bank-import-title': 'Import de relevé bancaire',
  'help-bank-import-short': 'Charger un CSV de la banque et rapprocher chaque ligne du plan',
  'help-bank-import-body': `L’import vous évite le pointage : le relevé marque effectués les paiements prévus et ajoute les nouvelles dépenses.

1. Sur l’écran Comptes et enveloppes, appuyez sur Importer un relevé (ou sur l’icône d’import d’un compte), choisissez le compte et un fichier CSV de votre banque en ligne.
2. Revolut et la plupart des banques sont reconnues par le nom de leurs colonnes. Sinon, choisissez vous-même les colonnes de date, de montant et de libellé ; l’app les retient pour ce compte.
3. Vérifiez chaque ligne : Correspond au plan, Déjà enregistré, Nouveau ou Ignorer. Vous pouvez changer l’action, rapprocher une ligne d’un autre paiement ou fixer sa catégorie.
4. Appuyez sur Appliquer.

Un paiement prévu du même montant à 5 jours près (10% pour les montants approximatifs) est marqué effectué avec le montant et la date de la banque. Importer deux fois le même fichier n’ajoute rien, et un clic annule tout l’import. Quand le fichier a une colonne de solde, l’app la compare avec le sien. Les lignes qui n’ont pas pu être lues sont listées avec la raison.`,

  'help-reconcile-title': 'Vérification avec la banque',
  'help-reconcile-short': 'Saisir ce qu’affiche la banque et voir l’écart',
  'help-reconcile-body': `La vérification garde les soldes justes. Sur l’écran Comptes et enveloppes, appuyez sur Vérifier avec la banque et saisissez combien contient chaque compte selon la banque.

Là où un chiffre diffère, l’écart devient un ajustement ce jour-là, et les soldes, la fin du mois et la prévision sont recalculés. Les champs vides ne changent rien.

Avant de vérifier, marquez les paiements que la banque a déjà passés. Sinon ils comptent deux fois ; la fenêtre vous en avertit.`,

  // Accounts and envelopes
  'help-envelopes-title': 'Enveloppes',
  'help-envelopes-short': 'Des sous-comptes, comme les espaces d’une app bancaire',
  'help-envelopes-body': `Une enveloppe est une partie de l’argent d’un compte avec son propre but, comme Factures ou Vacances à l’intérieur de la carte principale.

Sur l’écran Comptes et enveloppes, appuyez sur le dossier avec un plus sur un compte (Ajouter une enveloppe). Un paiement va sur une enveloppe par le champ Compte de sa fenêtre.

L’argent mis de côté sur une enveloppe appartient à ses paiements et ne compte jamais comme disponible pour autre chose. Double-cliquez sur la ligne d’un compte pour ouvrir ses réglages.`,

  'help-free-money-title': 'Argent disponible',
  'help-free-money-short': 'Combien vous pouvez vraiment dépenser',
  'help-free-money-body': `Disponible, c’est tout ce qui est sur vos comptes moins ce qui est mis de côté pour les paiements et l’argent des objectifs. C’est le chiffre principal de l’app : vous pouvez le dépenser sans toucher au plan.

Il figure sur la vue d’ensemble, par compte et enveloppe sur l’écran Comptes, et dans l’onglet Aujourd’hui du téléphone, à côté de l’argent mis de côté et du total des comptes.

Un argent disponible sous zéro signifie que plus d’argent est mis de côté qu’il n’y en a. Il est temps de vérifier les comptes avec la banque ou de revoir le plan.`,

  'help-set-aside-title': 'Mettre de l’argent de côté',
  'help-set-aside-short': 'Réserver de l’argent pour un paiement jusqu’à ce qu’il parte',
  'help-set-aside-body': `Mettre de côté veut dire : cet argent est déjà pour ce paiement. Il reste sur le compte mais ne compte plus comme disponible.

Appuyez sur la tirelire de la ligne du paiement, ou sur R sur la ligne sélectionnée. Répartir un revenu met de l’argent de côté pour plusieurs paiements à la fois.

L’argent mis de côté pour un paiement n’en couvre jamais un autre : c’est pourquoi la prévision montre honnêtement où l’argent va manquer.`,

  'help-goal-money-title': 'Argent réservé aux objectifs',
  'help-goal-money-short': 'L’argent épargné pour un objectif ne compte pas comme disponible',
  'help-goal-money-body': `L’argent sur le compte ou l’enveloppe d’un objectif actif lui est réservé : il ne compte pas comme disponible et ne part pas dans les paiements courants.

Sur la vue d’ensemble, la carte Mis de côté le montre à part : pour les paiements et pour les objectifs. Un virement vers le compte d’un objectif réduit l’argent disponible mais n’est pas une dépense.

Quand un objectif est archivé, l’argent de son enveloppe redevient disponible.`,

  'help-tracking-start-title': 'Début du suivi',
  'help-tracking-start-short': 'Le jour à partir duquel les soldes des comptes sont calculés',
  'help-tracking-start-body': `Le début du suivi est le jour à partir duquel les soldes des comptes sont calculés. Ce qui précède est de l’historique : visible dans les mois et les analyses, sans effet sur les soldes.

Il est fixé au premier lancement et se change dans Paramètres, Comptabilité, Début du suivi. Le solde initial de chaque compte se rapporte à ce jour.

Le changement touche tous les soldes : l’app demande donc confirmation, et le changement peut être annulé.`,

  'help-adjustments-title': 'Ajustements',
  'help-adjustments-short': 'L’écart d’une vérification avec la banque, visible dans le mois',
  'help-adjustments-body': `Un ajustement apparaît quand une vérification avec la banque trouve un écart. C’est une opération ordinaire marquée ajustement : l’écart n’est ni perdu ni caché.

Les ajustements sont listés avec les lignes effectuées et additionnés sur la carte du mois. Dans les analyses, le prévu face au réel les montre à part.

Beaucoup d’ajustements signifient en général de petits achats oubliés : mieux vaut les noter avec la saisie rapide.`,

  'help-net-worth-title': 'Patrimoine net',
  'help-net-worth-short': 'Ce que le foyer possède moins ce qu’il doit',
  'help-net-worth-body': `Le patrimoine net additionne tous les comptes (enveloppes comprises, sans l’argent en transit), les biens et placements et l’argent qu’on vous doit, puis retire le restant dû des prêts et dettes.

L’écran Comptes et enveloppes a un bloc Biens et placements : ajoutez un appartement, une voiture, un compte de placement ou une épargne placée ailleurs. Appuyez de temps en temps sur Mettre à jour la valeur ; la dernière valeur compte. Quand quelque chose est vendu, utilisez Archiver (vendu), et le passé reste tel quel.

La carte Patrimoine net des Analyses montre le total, l’évolution sur la période, les quatre parties et une courbe des fins de mois. Sur le téléphone, le total termine l’onglet Comptes.`,

  // Recurring
  'help-recurring-title': 'Paiements récurrents',
  'help-recurring-short': 'Loyer, salaire, abonnements : le plan des mois à venir se construit tout seul',
  'help-recurring-body': `Un paiement récurrent décrit ce qui se répète : chaque mois, tous les N mois, chaque année, certains jours de la semaine ou une fois. Le plan des mois à venir se construit à partir d’eux.

Sur l’écran Récurrents, appuyez sur Paiement récurrent. Indiquez le montant, le compte, la catégorie, le jour du mois et la fréquence. Pour les montants variables, cochez Le montant est approximatif, demander le montant exact au moment de le marquer effectué.

Quand vous en modifiez un, Appliquer aux opérations à venir met à jour ce qui est devant. Les opérations passées et effectuées ne changent jamais. L’horizon du plan se règle dans Paramètres, Comptabilité, Horizon du plan. Si vous changez le montant d’un seul paiement, l’app demande s’il faut modifier seulement celui-ci ou aussi tous les suivants.`,

  'help-every-n-months-title': 'Tous les N mois',
  'help-every-n-months-short': 'Un paiement tous les 2, 3 ou 6 mois, avec des lignes à zéro entre les deux',
  'help-every-n-months-body': `L’eau tous les deux mois ou l’assurance deux fois par an : choisissez Tous les N mois et remplissez Intervalle (mois).

L’afficher aussi les autres mois, avec un montant nul place une ligne à zéro dans les mois intermédiaires. Le paiement n’est pas oublié, et quand une facture arrive, il suffit de taper son montant dans la ligne.`,

  'help-save-ahead-title': 'Épargne anticipée',
  'help-save-ahead-short': 'Mettre de l’argent de côté chaque mois pour les paiements annuels et rares',
  'help-save-ahead-body': `L’assurance auto annuelle ne devrait pas être une surprise. L’épargne anticipée la transforme en versements mensuels.

1. Dans la fenêtre du paiement récurrent, cochez Épargner à l’avance pour ce paiement, ou appuyez sur la tirelire de sa ligne sur l’écran Récurrents.
2. Choisissez où épargner (un compte épargne ou une enveloppe), d’où vient l’argent et quel jour.
3. L’app crée un objectif pour la prochaine date du paiement avec un versement mensuel.

Dès lors, le paiement part de cette enveloppe, où son argent lui est réservé. La ligne affiche « épargné 180€ sur 420€, 60€ par mois ». Une fois le paiement marqué effectué, l’objectif passe à la date suivante. Arrêter l’épargne anticipée, ou supprimer le paiement, archive l’objectif et rend le paiement à son ancien compte.`,

  'help-recurring-overview-title': 'Synthèse des coûts récurrents',
  'help-recurring-overview-short': 'Ce que coûtent par an les abonnements et factures, et comment les prix ont évolué',
  'help-recurring-overview-body': `Le sélecteur Tous / Synthèse de l’écran Récurrents liste les dépenses récurrentes selon leur coût annuel.

Pour chacune, vous voyez le montant par mois (un paiement annuel compte pour un douzième, tous les N mois pour un N-ième, les hebdomadaires 52 fois par an), par an, le prochain prélèvement et l’historique des prix d’après les paiements effectués, par exemple « était 9,99€, maintenant 12,99€, +30% ». Les totaux sont en bas et un filtre par catégorie en haut.

Astuce : jetez-y un œil une fois par trimestre ; c’est le moyen le plus rapide de retrouver un abonnement oublié.`,

  // Planning and control
  'help-overview-title': 'Vue d’ensemble',
  'help-overview-short': 'Argent disponible, opérations en retard, aujourd’hui et la semaine à venir',
  'help-overview-body': `La vue d’ensemble répond à « où en sommes-nous maintenant ». En haut, quatre cartes : Disponible, Mis de côté, Sur les comptes et Fin du mois, c’est-à-dire ce qui reste disponible si tout se passe comme prévu.

En dessous : les opérations en retard, les paiements du jour et des 7 prochains jours, la prévision, le plan du mois et le tableau des comptes et enveloppes. Quand quelque chose demande attention, une carte Attention apparaît.

Sur le téléphone, la même chose en bref se trouve dans l’onglet Aujourd’hui.`,

  'help-forecast-title': 'Prévision de l’argent disponible',
  'help-forecast-short': 'Un graphique de l’argent disponible pour les mois à venir',
  'help-forecast-body': `Le graphique de la vue d’ensemble montre comment l’argent disponible évolue jour après jour si tout se passe comme prévu : les revenus arrivent, les paiements sans argent mis de côté partent.

Au-dessus du graphique, vous voyez ce qui reste à la fin de la prévision. Sa portée se règle dans Paramètres, Comptabilité, Horizon du plan.

Quand la courbe passe sous zéro, trouvez le paiement qui la tire vers le bas et déplacez-le ou mettez de l’argent de côté pour lui plus tôt.`,

  'help-first-shortfall-title': 'Le premier paiement non couvert',
  'help-first-shortfall-short': 'Une barre rouge sur la vue d’ensemble avec le nom, la date et le manque',
  'help-first-shortfall-body': `L’app parcourt le plan et trouve le premier paiement que l’argent disponible ne couvrira pas. Une barre rouge sur la vue d’ensemble le nomme, avec le montant, la date et ce qui manque.

L’argent mis de côté pour d’autres paiements ne compte pas ici : il est déjà pris. L’avertissement arrive donc tôt, pas le jour du paiement.

Ce que vous pouvez faire : déplacer le paiement, le réduire, prendre de l’argent sur une enveloppe moins urgente ou attendre un revenu.`,

  'help-runway-title': 'Autonomie',
  'help-runway-short': 'Combien de jours l’argent disponible dure à votre rythme habituel',
  'help-runway-body': `Sous le chiffre Disponible de la vue d’ensemble et du téléphone, une ligne comme « Autonomie : 45 jours au rythme habituel ». C’est l’argent disponible divisé par la dépense quotidienne moyenne des 90 derniers jours.

Survolez-la pour voir la moyenne utilisée. Sans aucune dépense encore, il n’y a rien à calculer, et la ligne le dit.

C’est un repère quand un revenu tarde, pas une promesse : les gros paiements rares sont lissés dans la moyenne.`,

  'help-alerts-title': 'Alertes',
  'help-alerts-short': 'Un plafond presque atteint, peu d’argent disponible, un gros paiement bientôt',
  'help-alerts-body': `Une carte Attention apparaît sur la vue d’ensemble et dans l’onglet Aujourd’hui du téléphone quand :

- une catégorie atteint 80% ou 100% de son plafond mensuel ;
- l’argent disponible passe sous un seuil ;
- un gros paiement arrive dans les 3 jours.

Activez-les et réglez-les dans Paramètres, Rappels : le seuil d’argent disponible (100€ par défaut) et ce qui compte comme gros paiement (au-delà de 500€). Un champ vide désactive cette alerte. Sur l’ordinateur, chacune arrive aussi en notification, une fois par jour au plus.`,

  'help-what-if-title': 'Et si ?',
  'help-what-if-short': 'Tester un achat ou un nouveau paiement sur la prévision sans toucher au plan',
  'help-what-if-body': `Et si ? montre ce qui arrive à l’argent disponible si vous achetez un ordinateur portable à 1 200€ en décembre ou prenez une salle de sport à 40€ par mois pendant six mois.

Appuyez sur Et si ? au-dessus du graphique de prévision et ajoutez un scénario : le montant, la date, une fois ou chaque mois et pendant combien de mois. Les scénarios activés tracent une seconde courbe en pointillés sur le graphique, et le texte en dessous indique où l’argent disponible est au plus bas et s’il passe sous zéro.

Les soldes, Mois, les totaux, les alertes et les rappels ne voient jamais les scénarios. Ajouter au plan transforme un scénario en opération (une fois) ou en paiement récurrent (chaque mois), avec annulation possible.`,

  'help-limits-title': 'Plafonds mensuels avec report',
  'help-limits-short': 'Combien une catégorie peut dépenser par mois',
  'help-limits-body': `Une catégorie de dépenses peut avoir un plafond mensuel. Vous le voyez dans la saisie rapide (« reste 54€ sur le plafond »), dans les analyses et dans les alertes.

Réglez-le dans Paramètres, Catégories, dans la colonne Plafond mensuel. À côté, En fin de mois propose :

- Repartir de zéro : le plafond repart de zéro chaque mois ;
- Reporter le reste : l’argent non dépensé s’ajoute au mois suivant ;
- Reporter dans les deux sens : le dépassement est aussi retiré du mois suivant.

Le report commence le mois où l’option est activée. Sous le plafond, vous voyez alors par exemple « Ce mois-ci : 54€ dont 14€ reportés ».`,

  'help-month-plan-title': 'Plan du mois',
  'help-month-plan-short': 'Combien de revenus sont arrivés et combien est sorti',
  'help-month-plan-body': `La carte Plan du mois de la vue d’ensemble compare le réel au plan : revenus « 1 800€ sur 2 400€, encore 600€ attendus », dépenses « 900€ sur 1 500€, encore 600€ à payer ».

Quand les dépenses dépassent le plan, la carte le dit et met la ligne en évidence. Les petites dépenses sont affichées sur une ligne à part.

Astuce : en milieu de mois, c’est le moyen le plus rapide de voir si vous êtes dans les clous.`,

  // Analytics
  'help-analytics-months-title': 'Revenus et dépenses par mois',
  'help-analytics-months-short': 'Un graphique des mois et les totaux de la période',
  'help-analytics-months-body': `L’écran Analyses commence par les totaux de la période : revenus, dépenses, résultat et dépense moyenne par mois, et un graphique des revenus et dépenses mois par mois.

Choisissez la période en haut, jusqu’à tout l’historique. Seul ce qui est effectué compte, petites dépenses comprises, argent en transit exclu.

Les analyses apparaissent dès que des revenus et des dépenses sont marqués effectués.`,

  'help-analytics-categories-title': 'Dépenses par catégorie',
  'help-analytics-categories-short': 'Où va l’argent et combien en moyenne',
  'help-analytics-categories-body': `Le tableau Dépenses par catégorie montre combien est allé à chaque catégorie sur la période, sa part et les moyennes sur 3, 6 et 12 mois.

Les parts des paiements ventilés comptent dans leurs propres catégories. Les moyennes sont une bonne base pour les plafonds mensuels.`,

  'help-income-sources-title': 'Revenus par source',
  'help-income-sources-short': 'D’où vient l’argent',
  'help-income-sources-body': `Le tableau Revenus par source des analyses répartit les revenus de la période par catégorie de revenu : salaire, petits boulots, remboursements, etc., chacune avec sa part.

Une source est une catégorie de revenu : indiquez-en une aussi dans les saisies rapides de revenus.`,

  'help-plan-fact-title': 'Le prévu face au réel',
  'help-plan-fact-short': 'Ce que vous comptiez dépenser et ce que vous avez dépensé',
  'help-plan-fact-body': `Le tableau Dépenses : prévu et réel compare, mois par mois, les paiements prévus avec ce qui a réellement eu lieu et montre l’écart.

Le prévu, ce sont les paiements prévus du mois sans les petites dépenses ; le réel, tout ce qui est effectué, petites dépenses comprises. Les ajustements des vérifications bancaires ont leur propre colonne. En dessous, Plafonds montre où en sont les plafonds des catégories ce mois-ci.`,

  'help-money-flow-title': 'Flux d’argent',
  'help-money-flow-short': 'Un diagramme d’où vient l’argent et où il est allé',
  'help-money-flow-body': `La carte Flux d’argent des analyses dessine les flux : les sources de revenus à gauche alimentent Revenus, qui se déverse vers les plus grosses catégories de dépenses (le reste regroupé dans Autres) et vers ce qui a été épargné. Quand il est sorti plus qu’entré, un flux Depuis l’épargne apparaît.

Choisissez Mois dernier, Ce mois-ci ou Toute la période. Survolez une bande pour le montant et la part.

Sous le diagramme, la même chose est dite en texte, et Afficher en tableau ouvre un tableau. Les fenêtres étroites affichent une liste à deux colonnes à la place.`,

  'help-tag-analytics-title': 'Étiquettes et voyages dans les analyses',
  'help-tag-analytics-short': 'Une carte par étiquette : dépensé, prévu, budget',
  'help-tag-analytics-body': `La partie Étiquettes et voyages des analyses a une carte par étiquette : ce qui est dépensé, ce qui est encore prévu, quelle part du budget est utilisée et les dépenses par catégorie dans l’étiquette.

La barre montre ce qui est dépensé et, plus clair, ce qui est prévu. Les remboursements sont comptés à part. Pratique après des vacances : vous voyez tout de suite ce qu’elles ont coûté.`,

  // Goals and debts
  'help-goals-title': 'Objectifs',
  'help-goals-short': 'Un montant, une enveloppe et une date : combien épargner par mois',
  'help-goals-body': `Un objectif associe un montant à l’enveloppe où vous épargnez et à une date. L’app montre combien il y a, combien il reste et combien mettre de côté par mois.

Sur l’écran Objectifs, appuyez sur Nouvel objectif et remplissez Combien, Compte ou enveloppe et Pour quand. L’épargne est le solde de cette enveloppe.

Ajouter un versement au plan place un virement mensuel vers le compte de l’objectif dans le plan jusqu’à la date ; il apparaît dans Mois, les rappels et la prévision. Quand le plan ne suffit pas, l’objectif le dit et augmente le versement en un clic.`,

  'help-debts-title': 'Dettes et prêts',
  'help-debts-short': 'Ce qui reste, ce qui est payé et quand cela se termine',
  'help-debts-body': `L’écran Dettes et prêts suit un crédit auto, un prêt immobilier ou l’argent qu’un ami vous doit. Chacun montre ce qui reste, une barre comme « 38% remboursé », la mensualité, le taux, quand il est remboursé à la mensualité actuelle et combien d’intérêts restent à venir.

1. Appuyez sur Nouvelle dette, choisissez Je rembourse ou On me doit, tapez le montant, le taux et la mensualité.
2. En faire un paiement récurrent place la mensualité dans le plan. Les paiements comptent quand ils sont effectués : les opérations liées à la dette dans le champ Dette et celles de son paiement récurrent.
3. Mettre à jour le solde prend le montant du relevé bancaire comme nouveau point de départ.

Le Plan de remboursement montre l’effet d’un supplément mensuel : l’ordre de remboursement (Taux élevé d’abord ou Petite dette d’abord), quand chaque dette se termine et combien de mois et d’intérêts cela fait gagner. Sur le téléphone, l’onglet Comptes liste les dettes.`,

  // Sync and safety
  'help-sync-title': 'Connexion Google et synchronisation',
  'help-sync-short': 'Un seul budget sur chaque ordinateur et le téléphone',
  'help-sync-body': `Connectez-vous avec Google dans Paramètres, Synchronisation (sur le téléphone, l’onglet Plus), et le budget est le même partout où vous vous connectez avec ce compte.

Le budget est un fichier dans un dossier d’app caché de votre Google Drive, que les autres apps ne voient pas. Au lancement et tant qu’elle est ouverte, l’app ne fait que récupérer les changements ; elle envoie les siens à la fermeture de la fenêtre, quand vous quittez et avec Synchroniser.

Quand les deux copies ont changé, elles sont fusionnées élément par élément et rien n’est perdu. Sans connexion, tout continue de fonctionner et part plus tard.`,

  'help-encryption-title': 'Chiffrer le fichier sur Drive',
  'help-encryption-short': 'Personne ne lit la copie sur Drive sans votre mot de passe',
  'help-encryption-body': `Paramètres, Synchronisation, Chiffrer le fichier sur Google Drive chiffre la copie de votre Drive avec un mot de passe que vous choisissez. Google, ou quiconque accède à votre Drive, ne voit que des octets chiffrés.

Chaque appareil demande le mot de passe une fois. L’ordinateur garde la clé (jamais le mot de passe) dans le trousseau du système, le téléphone dans le stockage du navigateur. Un appareil sans le mot de passe met la synchronisation en pause et ne touche pas au fichier. Au même endroit, vous changez le mot de passe ou le faites oublier à un appareil.

Important : un mot de passe oublié ne peut pas être récupéré. Plus personne ne pourra ouvrir la copie sur Drive, et seuls les budgets de vos appareils resteront. Le chiffrement ne protège pas le budget sur les appareils eux-mêmes.`,

  'help-backups-title': 'Sauvegardes et restauration',
  'help-backups-short': 'Une copie chaque jour et une copie manuelle dans un fichier',
  'help-backups-body': `L’app de bureau garde une copie du budget chaque jour (les 14 dernières) et une copie à part avant tout remplacement complet du budget.

Dans Paramètres, Données :

- Sauvegarde, Télécharger : tout le budget dans un seul fichier ;
- Restaurer une sauvegarde : choisir une copie par date de cet appareil ou de Google Drive, ou un fichier (la restauration peut être annulée) ;
- Sauvegardes automatiques, Ouvrir : ouvrir le dossier des copies quotidiennes.

Avec la synchronisation, Google Drive garde aussi des copies des 14 derniers jours où vous avez envoyé des changements. Elles sont aussi sur le téléphone, dans l’onglet « Plus ».

Une restauration est un changement comme un autre et atteint vos autres appareils par la synchronisation.`,

  'help-journal-title': 'Historique des modifications',
  'help-journal-short': 'Ce qui a changé en 90 jours, et l’annulation de chaque étape',
  'help-journal-body': `L’historique montre ce qui a changé sur cet appareil ces 90 derniers jours, jour par jour. Chaque ligne est une étape : un clic, une action groupée, un import, une synchronisation, avec son heure, sa provenance et un court texte comme Paiement « Loyer » 950€ : montant 900€ → 950€.

Ouvrez-le dans Paramètres, Données, Historique des modifications (sur le téléphone, l’onglet Plus). Filtrez par type d’élément et par source, ou recherchez.

Annuler cette modification revient sur toute une étape ; Restaurer cette version rétablit un seul élément. L’app montre d’abord ce qui va changer et avertit quand un élément a été modifié à nouveau plus tard. L’historique lui-même reste sur l’appareil et n’est pas synchronisé.`,

  'help-csv-export-title': 'Export CSV',
  'help-csv-export-short': 'Toutes les opérations en tableau pour Excel ou Google Sheets',
  'help-csv-export-body': `Paramètres, Données, Tableur CSV, Exporter enregistre chaque opération dans un fichier : date, nom, type, montant, compte, catégorie, statut, note et étiquettes.

Un paiement ventilé sort sur une ligne par part, marquée 1/3, 2/3, 3/3, pour que les totaux par catégorie tombent juste.`,

  'help-demo-title': 'Budget de démo',
  'help-demo-short': 'Un foyer fictif pour tout essayer sans risque',
  'help-demo-body': `La démo est un foyer fictif avec six mois de budget : comptes, enveloppes, paiements récurrents, objectifs, dettes. Un bon endroit pour essayer n’importe quelle fonctionnalité.

Elle s’ouvre au premier lancement (Découvrir d’abord) ou dans Paramètres, Données, Données de démo, Afficher la démo. La démo remplace le budget actuel ; une copie est conservée avant, et le remplacement peut être annulé.

Quand vous avez fini, Tout supprimer dans la même section repart de zéro.`,

  // Phone and reminders
  'help-phone-app-title': 'L’app sur le téléphone',
  'help-phone-app-short': 'Les paiements du jour, le pointage et les saisies rapides dans votre poche',
  'help-phone-app-body': `Sur le téléphone, WE Budget s’ouvre dans le navigateur et fonctionne avec l’ordinateur : paiements du jour et en retard, leur marquage, recherche, saisies rapides de dépenses et de revenus, soldes, dettes et patrimoine net.

1. Ouvrez jaffarsk24.github.io/WE-Budget/app dans Safari sur l’iPhone, ou dans Chrome sur Android.
2. Touchez Partager, puis Sur l’écran d’accueil (Chrome : le menu, puis Ajouter à l’écran d’accueil).
3. Ouvrez WE Budget depuis l’écran d’accueil et connectez-vous avec le même compte Google que sur l’ordinateur.

L’onglet « Mois » montre tout le plan jour par jour, et vous pouvez y ajouter un paiement. Tant que vos changements ne sont pas dans le cloud, un bouton « Envoyer » reste en haut. Les paiements récurrents et les comptes se modifient sur l’ordinateur. Le budget reste sur le téléphone et fonctionne hors ligne.`,

  'help-reminders-title': 'Rappels dans Google Agenda',
  'help-reminders-short': 'Un rappel des paiements non marqués arrive sur votre téléphone',
  'help-reminders-body': `Dans Paramètres, Rappels, choisissez l’heure (23:00 par défaut) et activez Me rappeler via Google Agenda.

L’app crée son propre agenda, « WE Budget », dans votre compte Google et y place un événement avec rappel chaque jour où des paiements ne sont pas encore marqués. C’est Google qui envoie le rappel : il arrive sur votre téléphone même quand tous les ordinateurs sont éteints.

L’app ne voit pas vos autres agendas, et désactiver les rappels supprime son agenda.`,

  'help-notifications-title': 'Notifications sur l’ordinateur et résumé du matin',
  'help-notifications-short': 'Une notification sur l’ordinateur à l’heure choisie et à 8:00',
  'help-notifications-body': `Quand l’app de bureau est ouverte, elle peut afficher une notification des paiements non marqués à l’heure du rappel, et un résumé matinal des paiements du jour à 8:00.

Activez-les dans Paramètres, Rappels : Notification sur cet ordinateur et Résumé du matin. Les alertes sur les plafonds et les gros paiements arrivent aussi en notification, une fois par jour au plus.`,

  'help-menu-bar-title': 'Barre des menus',
  'help-menu-bar-short': 'L’argent disponible à côté de l’horloge, avec une saisie rapide',
  'help-menu-bar-body': `Sur Mac, l’app affiche l’argent disponible à côté d’une icône dans la barre des menus, sur Windows dans la zone de notification. Son menu propose une saisie rapide.

Activez-la ou désactivez-la dans Paramètres, Apparence, Afficher l’argent disponible dans la barre des menus.`,

  'help-updates-title': 'Mises à jour',
  'help-updates-short': 'Les nouvelles versions sont proposées directement dans l’app',
  'help-updates-body': `Au démarrage, l’app recherche une nouvelle version. S’il y en a une, une bannière propose Mettre à jour et Nouveautés.

L’app télécharge la version pour votre système, la vérifie, se remplace et redémarre. Avant de se fermer, elle envoie les changements non envoyés vers Google Drive.

Pour vérifier à la main, utilisez Paramètres, Mises à jour, Rechercher des mises à jour.`
};
