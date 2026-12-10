'use strict';
// Scénarios originaux : routes déclarées, aucun service IA.
(function(g){const raw={
  "version_format": 1,
  "activites": [
    {
      "id": "CONV-A1-01",
      "niveau": "A1",
      "apres": "A1-003",
      "titre": "Au café : choisir sa boisson",
      "mode": "vocal",
      "consigne_fr": "Vous commandez dans un café. Choisissez librement entre les deux boissons proposées.",
      "tours": [
        {
          "id": "choix",
          "question_it": "Buongiorno! Preferisce un caffè o un tè?",
          "consigne_fr": "Commandez un café ou un thé.",
          "reponses_it": [
            "Vorrei un caffè",
            "Un caffè, per favore",
            "Vorrei un caffè, per favore",
            "Vorrei un tè",
            "Un tè, per favore",
            "Vorrei un tè, per favore"
          ],
          "indice_fr": "Commencez par Vorrei ou demandez poliment une des deux boissons.",
          "reformulation_it": "Che cosa prende, un caffè o un tè?",
          "si_reussi": "a",
          "si_difficulte": null,
          "si_passe": null,
          "branches": [
            {
              "reponse_it": "Vorrei un caffè",
              "suite": "a",
              "replique_it": "Certamente, un caffè."
            },
            {
              "reponse_it": "Un caffè, per favore",
              "suite": "a",
              "replique_it": "Certamente, un caffè."
            },
            {
              "reponse_it": "Vorrei un caffè, per favore",
              "suite": "a",
              "replique_it": "Certamente, un caffè."
            },
            {
              "reponse_it": "Vorrei un tè",
              "suite": "b",
              "replique_it": "Va bene, un tè."
            },
            {
              "reponse_it": "Un tè, per favore",
              "suite": "b",
              "replique_it": "Va bene, un tè."
            },
            {
              "reponse_it": "Vorrei un tè, per favore",
              "suite": "b",
              "replique_it": "Va bene, un tè."
            }
          ]
        },
        {
          "id": "a",
          "question_it": "Con zucchero o senza zucchero?",
          "consigne_fr": "Choisissez sans sucre.",
          "reponses_it": [
            "Senza zucchero",
            "Senza zucchero, grazie"
          ],
          "indice_fr": "Sans se dit senza.",
          "reformulation_it": "Lo vuole senza zucchero?",
          "si_reussi": "fin",
          "si_difficulte": "fin",
          "si_passe": "fin"
        },
        {
          "id": "b",
          "question_it": "Con limone o senza limone?",
          "consigne_fr": "Choisissez avec du citron.",
          "reponses_it": [
            "Con limone",
            "Con il limone",
            "Con limone, grazie"
          ],
          "indice_fr": "Avec se dit con.",
          "reformulation_it": "Vuole del limone?",
          "si_reussi": "fin",
          "si_difficulte": "fin",
          "si_passe": "fin"
        },
        {
          "id": "fin",
          "question_it": "Ecco la sua bevanda.",
          "consigne_fr": "Remerciez le serveur.",
          "reponses_it": [
            "Grazie",
            "Grazie mille",
            "La ringrazio"
          ],
          "indice_fr": "Utilisez grazie.",
          "reformulation_it": "Le porto la bevanda.",
          "si_reussi": null,
          "si_difficulte": null,
          "si_passe": null
        }
      ]
    },
    {
      "id": "CONV-A1-02",
      "niveau": "A1",
      "apres": "A1-034",
      "titre": "À la gare : choisir son trajet",
      "mode": "vocal",
      "consigne_fr": "Vous achetez un billet. Choisissez Rome ou Milan.",
      "tours": [
        {
          "id": "choix",
          "question_it": "Buongiorno, dove vuole andare?",
          "consigne_fr": "Demandez un billet pour Rome ou Milan.",
          "reponses_it": [
            "Un biglietto per Roma",
            "Vorrei un biglietto per Roma",
            "Un biglietto per Roma, per favore",
            "Un biglietto per Milano",
            "Vorrei un biglietto per Milano",
            "Un biglietto per Milano, per favore"
          ],
          "indice_fr": "Utilisez un biglietto per suivi de Roma ou Milano.",
          "reformulation_it": "La destinazione è Roma o Milano?",
          "si_reussi": "a",
          "si_difficulte": null,
          "si_passe": null,
          "branches": [
            {
              "reponse_it": "Un biglietto per Roma",
              "suite": "a",
              "replique_it": "Per Roma, va bene."
            },
            {
              "reponse_it": "Vorrei un biglietto per Roma",
              "suite": "a",
              "replique_it": "Per Roma, va bene."
            },
            {
              "reponse_it": "Un biglietto per Roma, per favore",
              "suite": "a",
              "replique_it": "Per Roma, va bene."
            },
            {
              "reponse_it": "Un biglietto per Milano",
              "suite": "b",
              "replique_it": "Per Milano, va bene."
            },
            {
              "reponse_it": "Vorrei un biglietto per Milano",
              "suite": "b",
              "replique_it": "Per Milano, va bene."
            },
            {
              "reponse_it": "Un biglietto per Milano, per favore",
              "suite": "b",
              "replique_it": "Per Milano, va bene."
            }
          ]
        },
        {
          "id": "a",
          "question_it": "Solo andata o andata e ritorno?",
          "consigne_fr": "Demandez un aller simple.",
          "reponses_it": [
            "Solo andata",
            "Un biglietto di sola andata"
          ],
          "indice_fr": "Aller simple : solo andata.",
          "reformulation_it": "Vuole solo andare a Roma?",
          "si_reussi": "fin",
          "si_difficulte": "fin",
          "si_passe": "fin"
        },
        {
          "id": "b",
          "question_it": "Solo andata o andata e ritorno?",
          "consigne_fr": "Demandez un aller-retour.",
          "reponses_it": [
            "Andata e ritorno",
            "Un biglietto di andata e ritorno"
          ],
          "indice_fr": "Aller-retour : andata e ritorno.",
          "reformulation_it": "Vuole anche il ritorno?",
          "si_reussi": "fin",
          "si_difficulte": "fin",
          "si_passe": "fin"
        },
        {
          "id": "fin",
          "question_it": "Ecco il biglietto.",
          "consigne_fr": "Demandez le prix.",
          "reponses_it": [
            "Quanto costa",
            "Quanto costa il biglietto"
          ],
          "indice_fr": "Combien : quanto.",
          "reformulation_it": "Il biglietto è pronto.",
          "si_reussi": null,
          "si_difficulte": null,
          "si_passe": null
        }
      ]
    },
    {
      "id": "CONV-A2-01",
      "niveau": "A2",
      "apres": "A2-035",
      "titre": "Train annulé : trouver une solution",
      "mode": "vocal",
      "consigne_fr": "Un train est annulé. Choisissez un remboursement ou un train de remplacement.",
      "tours": [
        {
          "id": "choix",
          "question_it": "Il suo treno è stato cancellato. Come preferisce procedere?",
          "consigne_fr": "Demandez un remboursement ou un autre train.",
          "reponses_it": [
            "Vorrei un rimborso",
            "Chiedo il rimborso del biglietto",
            "Preferirei un rimborso",
            "Vorrei prendere un altro treno",
            "Preferirei un altro treno",
            "Vorrei un treno alternativo"
          ],
          "indice_fr": "Rimborso = remboursement ; un altro treno = un autre train.",
          "reformulation_it": "Vuole un rimborso o un treno alternativo?",
          "si_reussi": "a",
          "si_difficulte": null,
          "si_passe": null,
          "branches": [
            {
              "reponse_it": "Vorrei un rimborso",
              "suite": "a",
              "replique_it": "Va bene, verifichiamo il rimborso."
            },
            {
              "reponse_it": "Chiedo il rimborso del biglietto",
              "suite": "a",
              "replique_it": "Va bene, verifichiamo il rimborso."
            },
            {
              "reponse_it": "Preferirei un rimborso",
              "suite": "a",
              "replique_it": "Va bene, verifichiamo il rimborso."
            },
            {
              "reponse_it": "Vorrei prendere un altro treno",
              "suite": "b",
              "replique_it": "Controllo le prossime partenze."
            },
            {
              "reponse_it": "Preferirei un altro treno",
              "suite": "b",
              "replique_it": "Controllo le prossime partenze."
            },
            {
              "reponse_it": "Vorrei un treno alternativo",
              "suite": "b",
              "replique_it": "Controllo le prossime partenze."
            }
          ]
        },
        {
          "id": "a",
          "question_it": "Ha ancora il biglietto?",
          "consigne_fr": "Confirmez que vous avez le billet.",
          "reponses_it": [
            "Sì, ce l’ho",
            "Sì, ho ancora il biglietto"
          ],
          "indice_fr": "Utilisez ce l’ho ou ho ancora.",
          "reformulation_it": "Può mostrarci il biglietto?",
          "si_reussi": "fin",
          "si_difficulte": "fin",
          "si_passe": "fin"
        },
        {
          "id": "b",
          "question_it": "Può partire tra un’ora?",
          "consigne_fr": "Dites que vous pouvez attendre une heure.",
          "reponses_it": [
            "Sì, posso aspettare un’ora",
            "Posso aspettare un’ora"
          ],
          "indice_fr": "Utilisez posso aspettare.",
          "reformulation_it": "Un’ora di attesa va bene?",
          "si_reussi": "fin",
          "si_difficulte": "fin",
          "si_passe": "fin"
        },
        {
          "id": "fin",
          "question_it": "Perfetto. Le spiego la procedura.",
          "consigne_fr": "Remerciez poliment.",
          "reponses_it": [
            "Grazie per l’aiuto",
            "La ringrazio per l’aiuto",
            "Grazie mille"
          ],
          "indice_fr": "Utilisez grazie per l’aiuto.",
          "reformulation_it": "Le do tutte le informazioni.",
          "si_reussi": null,
          "si_difficulte": null,
          "si_passe": null
        }
      ]
    },
    {
      "id": "CONV-A2-02",
      "niveau": "A2",
      "apres": "A2-045",
      "titre": "Organiser un séjour : deux envies",
      "mode": "vocal",
      "consigne_fr": "Vous organisez un séjour avec un ami. Choisissez mer ou montagne.",
      "tours": [
        {
          "id": "choix",
          "question_it": "Dove ti piacerebbe andare quest’estate, al mare o in montagna?",
          "consigne_fr": "Indiquez votre préférence.",
          "reponses_it": [
            "Mi piacerebbe andare al mare",
            "Preferirei andare al mare",
            "Vorrei andare al mare",
            "Mi piacerebbe andare in montagna",
            "Preferirei andare in montagna",
            "Vorrei andare in montagna"
          ],
          "indice_fr": "Mi piacerebbe andare…",
          "reformulation_it": "Dove preferiresti andare?",
          "si_reussi": "a",
          "si_difficulte": null,
          "si_passe": null,
          "branches": [
            {
              "reponse_it": "Mi piacerebbe andare al mare",
              "suite": "a",
              "replique_it": "Ottima idea, potremmo cercare una spiaggia tranquilla."
            },
            {
              "reponse_it": "Preferirei andare al mare",
              "suite": "a",
              "replique_it": "Ottima idea, potremmo cercare una spiaggia tranquilla."
            },
            {
              "reponse_it": "Vorrei andare al mare",
              "suite": "a",
              "replique_it": "Ottima idea, potremmo cercare una spiaggia tranquilla."
            },
            {
              "reponse_it": "Mi piacerebbe andare in montagna",
              "suite": "b",
              "replique_it": "Bella idea, potremmo fare delle passeggiate."
            },
            {
              "reponse_it": "Preferirei andare in montagna",
              "suite": "b",
              "replique_it": "Bella idea, potremmo fare delle passeggiate."
            },
            {
              "reponse_it": "Vorrei andare in montagna",
              "suite": "b",
              "replique_it": "Bella idea, potremmo fare delle passeggiate."
            }
          ]
        },
        {
          "id": "a",
          "question_it": "Come ci arriviamo?",
          "consigne_fr": "Proposez le train.",
          "reponses_it": [
            "Potremmo prendere il treno",
            "Possiamo andare in treno",
            "Andiamo in treno"
          ],
          "indice_fr": "Prendere il treno ou andare in treno.",
          "reformulation_it": "Preferisci viaggiare in treno?",
          "si_reussi": "fin",
          "si_difficulte": "fin",
          "si_passe": "fin"
        },
        {
          "id": "b",
          "question_it": "Dove potremmo dormire?",
          "consigne_fr": "Proposez un petit hôtel.",
          "reponses_it": [
            "Potremmo dormire in un piccolo albergo",
            "Cerchiamo un piccolo albergo"
          ],
          "indice_fr": "Albergo = hôtel.",
          "reformulation_it": "Un piccolo albergo ti andrebbe bene?",
          "si_reussi": "fin",
          "si_difficulte": "fin",
          "si_passe": "fin"
        },
        {
          "id": "fin",
          "question_it": "Allora organizziamo tutto per il prossimo fine settimana?",
          "consigne_fr": "Acceptez la proposition.",
          "reponses_it": [
            "Sì, d’accordo",
            "Va bene",
            "Perfetto"
          ],
          "indice_fr": "D’accord : d’accordo.",
          "reformulation_it": "Ti va bene il prossimo fine settimana?",
          "si_reussi": null,
          "si_difficulte": null,
          "si_passe": null
        }
      ]
    },
    {
      "id": "CONV-B1-01",
      "niveau": "B1",
      "apres": "B1-025",
      "titre": "Démarche administrative : canal de contact",
      "mode": "vocal",
      "consigne_fr": "Vous devez remettre un formulaire. Choisissez en ligne ou au guichet.",
      "tours": [
        {
          "id": "choix",
          "question_it": "Preferisce presentare la domanda online o allo sportello?",
          "consigne_fr": "Annoncez votre choix.",
          "reponses_it": [
            "Preferisco presentare la domanda online",
            "Vorrei presentarla online",
            "Preferisco presentare la domanda allo sportello",
            "Vorrei presentarla allo sportello"
          ],
          "indice_fr": "Présenter la demande : presentare la domanda.",
          "reformulation_it": "Vuole usare il sito o venire in ufficio?",
          "si_reussi": "a",
          "si_difficulte": null,
          "si_passe": null,
          "branches": [
            {
              "reponse_it": "Preferisco presentare la domanda online",
              "suite": "a",
              "replique_it": "Perfetto, sul sito trova il modulo."
            },
            {
              "reponse_it": "Vorrei presentarla online",
              "suite": "a",
              "replique_it": "Perfetto, sul sito trova il modulo."
            },
            {
              "reponse_it": "Preferisco presentare la domanda allo sportello",
              "suite": "b",
              "replique_it": "Va bene, possiamo fissare un appuntamento."
            },
            {
              "reponse_it": "Vorrei presentarla allo sportello",
              "suite": "b",
              "replique_it": "Va bene, possiamo fissare un appuntamento."
            }
          ]
        },
        {
          "id": "a",
          "question_it": "Ha già compilato il modulo?",
          "consigne_fr": "Dites que vous ne l’avez pas encore rempli.",
          "reponses_it": [
            "Non l’ho ancora compilato",
            "No, non l’ho ancora compilato"
          ],
          "indice_fr": "Utilisez non… ancora, avec le pronom lo.",
          "reformulation_it": "Il modulo è già pronto?",
          "si_reussi": "fin",
          "si_difficulte": "fin",
          "si_passe": "fin"
        },
        {
          "id": "b",
          "question_it": "È disponibile domani mattina?",
          "consigne_fr": "Dites que vous êtes disponible l’après-midi.",
          "reponses_it": [
            "Sono disponibile solo nel pomeriggio",
            "Domani mattina no, ma sono disponibile nel pomeriggio"
          ],
          "indice_fr": "Utilisez invece ou solo.",
          "reformulation_it": "Può venire nel pomeriggio?",
          "si_reussi": "fin",
          "si_difficulte": "fin",
          "si_passe": "fin"
        },
        {
          "id": "fin",
          "question_it": "Le invierò le istruzioni.",
          "consigne_fr": "Demandez une confirmation par courriel.",
          "reponses_it": [
            "Potrebbe inviarmi una conferma via email",
            "Mi può inviare una conferma via email"
          ],
          "indice_fr": "Potrebbe inviarmi…",
          "reformulation_it": "Le mando le istruzioni.",
          "si_reussi": null,
          "si_difficulte": null,
          "si_passe": null
        }
      ]
    },
    {
      "id": "CONV-B1-02",
      "niveau": "B1",
      "apres": "B1-030",
      "titre": "Projet énergétique : choisir une priorité",
      "mode": "vocal",
      "consigne_fr": "Réunion fictive de copropriété. Proposez soit de réduire la consommation, soit d’installer des panneaux.",
      "tours": [
        {
          "id": "choix",
          "question_it": "Quale intervento proporresti per ridurre i costi energetici?",
          "consigne_fr": "Proposez de réduire la consommation ou d’installer des panneaux solaires.",
          "reponses_it": [
            "Proporrei di ridurre i consumi",
            "Comincerei riducendo i consumi",
            "Proporrei di installare pannelli solari",
            "Installerei dei pannelli solari"
          ],
          "indice_fr": "Proporrei di suivi d’un infinitif.",
          "reformulation_it": "Su quale intervento punteresti?",
          "si_reussi": "a",
          "si_difficulte": null,
          "si_passe": null,
          "branches": [
            {
              "reponse_it": "Proporrei di ridurre i consumi",
              "suite": "a",
              "replique_it": "È una misura che possiamo avviare subito."
            },
            {
              "reponse_it": "Comincerei riducendo i consumi",
              "suite": "a",
              "replique_it": "È una misura che possiamo avviare subito."
            },
            {
              "reponse_it": "Proporrei di installare pannelli solari",
              "suite": "b",
              "replique_it": "È un’opzione da valutare."
            },
            {
              "reponse_it": "Installerei dei pannelli solari",
              "suite": "b",
              "replique_it": "È un’opzione da valutare."
            }
          ]
        },
        {
          "id": "a",
          "question_it": "Da dove cominceresti?",
          "consigne_fr": "Proposez de vérifier l’isolation.",
          "reponses_it": [
            "Comincerei controllando l’isolamento",
            "Controllerei prima l’isolamento"
          ],
          "indice_fr": "Isolamento = isolation.",
          "reformulation_it": "Quale verifica faresti per prima?",
          "si_reussi": "fin",
          "si_difficulte": "fin",
          "si_passe": "fin"
        },
        {
          "id": "b",
          "question_it": "Quali informazioni ti servirebbero?",
          "consigne_fr": "Dites que vous souhaiteriez connaître les coûts.",
          "reponses_it": [
            "Vorrei conoscere i costi",
            "Mi servirebbe una stima dei costi"
          ],
          "indice_fr": "Vorrei conoscere…",
          "reformulation_it": "Che cosa vorresti sapere prima?",
          "si_reussi": "fin",
          "si_difficulte": "fin",
          "si_passe": "fin"
        },
        {
          "id": "fin",
          "question_it": "Prima di decidere, dobbiamo confrontare le opzioni.",
          "consigne_fr": "Exprimez votre accord.",
          "reponses_it": [
            "Sono d’accordo",
            "Sì, confrontiamo le opzioni prima di decidere"
          ],
          "indice_fr": "Sono d’accordo.",
          "reformulation_it": "Confrontiamo le alternative?",
          "si_reussi": null,
          "si_difficulte": null,
          "si_passe": null
        }
      ]
    },
    {
      "id": "CONV-B2-01",
      "niveau": "B2",
      "apres": "B2-025",
      "titre": "Présentation : organiser ses arguments",
      "mode": "vocal",
      "consigne_fr": "Dans une réunion, vous choisissez l’ordre de votre présentation.",
      "tours": [
        {
          "id": "choix",
          "question_it": "Come intende strutturare il suo intervento?",
          "consigne_fr": "Annoncez que vous commencerez par les résultats ou par le contexte.",
          "reponses_it": [
            "Partirei dai risultati",
            "Comincerei presentando i risultati",
            "Partirei dal contesto",
            "Comincerei illustrando il contesto"
          ],
          "indice_fr": "Partirei da… ou Comincerei con…",
          "reformulation_it": "Preferisce illustrare prima i risultati o il contesto?",
          "si_reussi": "a",
          "si_difficulte": null,
          "si_passe": null,
          "branches": [
            {
              "reponse_it": "Partirei dai risultati",
              "suite": "a",
              "replique_it": "Bene, così il pubblico avrà subito un quadro dei dati."
            },
            {
              "reponse_it": "Comincerei presentando i risultati",
              "suite": "a",
              "replique_it": "Bene, così il pubblico avrà subito un quadro dei dati."
            },
            {
              "reponse_it": "Partirei dal contesto",
              "suite": "b",
              "replique_it": "Bene, il pubblico comprenderà meglio il problema."
            },
            {
              "reponse_it": "Comincerei illustrando il contesto",
              "suite": "b",
              "replique_it": "Bene, il pubblico comprenderà meglio il problema."
            }
          ]
        },
        {
          "id": "a",
          "question_it": "Come eviterà interpretazioni affrettate?",
          "consigne_fr": "Dites que vous préciserez les limites des données.",
          "reponses_it": [
            "Preciserei i limiti dei dati",
            "Chiarirei fin dall’inizio i limiti dei dati"
          ],
          "indice_fr": "Préciser : precisare ; limites : limiti.",
          "reformulation_it": "Come presenterà i limiti dell’analisi?",
          "si_reussi": "fin",
          "si_difficulte": "fin",
          "si_passe": "fin"
        },
        {
          "id": "b",
          "question_it": "Come manterrà l’attenzione del pubblico?",
          "consigne_fr": "Dites que vous donnerez un exemple concret.",
          "reponses_it": [
            "Ricorrerei a un esempio concreto",
            "Farei un esempio concreto"
          ],
          "indice_fr": "Ricorrerei a…",
          "reformulation_it": "Come renderà il contesto più concreto?",
          "si_reussi": "fin",
          "si_difficulte": "fin",
          "si_passe": "fin"
        },
        {
          "id": "fin",
          "question_it": "Che cosa farà alla fine dell’intervento?",
          "consigne_fr": "Annoncez une synthèse des points essentiels.",
          "reponses_it": [
            "Riassumerò i punti essenziali",
            "Concluderò con una sintesi dei punti essenziali"
          ],
          "indice_fr": "Riassumere = résumer.",
          "reformulation_it": "Come concluderà?",
          "si_reussi": null,
          "si_difficulte": null,
          "si_passe": null
        }
      ]
    },
    {
      "id": "CONV-B2-02",
      "niveau": "B2",
      "apres": "B2-039",
      "titre": "Énergie : arbitrer entre deux objectifs",
      "mode": "vocal",
      "consigne_fr": "Dans une réunion fictive, choisissez la priorité entre investissement initial et économies à long terme.",
      "tours": [
        {
          "id": "choix",
          "question_it": "Quale criterio dovrebbe prevalere nella scelta?",
          "consigne_fr": "Privilégiez le coût initial ou les économies à long terme.",
          "reponses_it": [
            "Darei la priorità al costo iniziale",
            "Privilegerei il contenimento del costo iniziale",
            "Darei la priorità al risparmio a lungo termine",
            "Privilegerei i risparmi a lungo termine"
          ],
          "indice_fr": "Darei la priorità a…",
          "reformulation_it": "Conta di più il costo iniziale o il risparmio a lungo termine?",
          "si_reussi": "a",
          "si_difficulte": null,
          "si_passe": null,
          "branches": [
            {
              "reponse_it": "Darei la priorità al costo iniziale",
              "suite": "a",
              "replique_it": "Capisco, il bilancio è limitato."
            },
            {
              "reponse_it": "Privilegerei il contenimento del costo iniziale",
              "suite": "a",
              "replique_it": "Capisco, il bilancio è limitato."
            },
            {
              "reponse_it": "Darei la priorità al risparmio a lungo termine",
              "suite": "b",
              "replique_it": "Capisco, punta alla convenienza nel tempo."
            },
            {
              "reponse_it": "Privilegerei i risparmi a lungo termine",
              "suite": "b",
              "replique_it": "Capisco, punta alla convenienza nel tempo."
            }
          ]
        },
        {
          "id": "a",
          "question_it": "Come terrebbe conto dei costi futuri?",
          "consigne_fr": "Proposez de comparer les coûts de gestion.",
          "reponses_it": [
            "Confronterei i costi di gestione",
            "Terrei conto anche dei costi di gestione"
          ],
          "indice_fr": "Confronter : confrontare.",
          "reformulation_it": "Come valuterebbe le spese future?",
          "si_reussi": "fin",
          "si_difficulte": "fin",
          "si_passe": "fin"
        },
        {
          "id": "b",
          "question_it": "Come affronterebbe l’incertezza delle previsioni?",
          "consigne_fr": "Proposez plusieurs scénarios.",
          "reponses_it": [
            "Valuterei più scenari",
            "Confronterei diversi scenari"
          ],
          "indice_fr": "Valutare più scenari.",
          "reformulation_it": "Come gestirebbe l’incertezza?",
          "si_reussi": "fin",
          "si_difficulte": "fin",
          "si_passe": "fin"
        },
        {
          "id": "fin",
          "question_it": "Quale informazione manca ancora?",
          "consigne_fr": "Demandez une estimation fiable.",
          "reponses_it": [
            "Ci serve una stima attendibile",
            "Vorrei una stima attendibile dei costi"
          ],
          "indice_fr": "Stima attendibile.",
          "reformulation_it": "Che dato le servirebbe?",
          "si_reussi": null,
          "si_difficulte": null,
          "si_passe": null
        }
      ]
    },
    {
      "id": "CONV-C1-01",
      "niveau": "C1",
      "apres": "C1-023",
      "titre": "Médiation : trouver un terrain commun",
      "mode": "vocal",
      "consigne_fr": "Deux collègues ne sont pas d’accord sur un délai. Choisissez un point de départ.",
      "tours": [
        {
          "id": "choix",
          "question_it": "Come affronteresti il disaccordo tra i due colleghi?",
          "consigne_fr": "Proposez de clarifier les intérêts ou de vérifier les contraintes.",
          "reponses_it": [
            "Cercherei di chiarire gli interessi di entrambe le parti",
            "Partirei dagli interessi delle due parti",
            "Cercherei di verificare i vincoli effettivi",
            "Partirei dalla verifica dei vincoli"
          ],
          "indice_fr": "Prima di tutto, cercherei di…",
          "reformulation_it": "Partiresti dagli interessi o dai vincoli?",
          "si_reussi": "a",
          "si_difficulte": null,
          "si_passe": null,
          "branches": [
            {
              "reponse_it": "Cercherei di chiarire gli interessi di entrambe le parti",
              "suite": "a",
              "replique_it": "Sì, gli interessi possono essere diversi dalle posizioni dichiarate."
            },
            {
              "reponse_it": "Partirei dagli interessi delle due parti",
              "suite": "a",
              "replique_it": "Sì, gli interessi possono essere diversi dalle posizioni dichiarate."
            },
            {
              "reponse_it": "Cercherei di verificare i vincoli effettivi",
              "suite": "b",
              "replique_it": "Esatto, non tutti i vincoli hanno lo stesso peso."
            },
            {
              "reponse_it": "Partirei dalla verifica dei vincoli",
              "suite": "b",
              "replique_it": "Esatto, non tutti i vincoli hanno lo stesso peso."
            }
          ]
        },
        {
          "id": "a",
          "question_it": "Come impediresti che una parte si senta trascurata?",
          "consigne_fr": "Proposez de donner à chacun le même temps de parole.",
          "reponses_it": [
            "Darei a ciascuno lo stesso tempo di parola",
            "Garantirei a entrambe le parti lo stesso tempo di parola"
          ],
          "indice_fr": "Dare a ciascuno lo stesso tempo di parola.",
          "reformulation_it": "Come garantiresti un ascolto equilibrato?",
          "si_reussi": "fin",
          "si_difficulte": "fin",
          "si_passe": "fin"
        },
        {
          "id": "b",
          "question_it": "Come distingueresti quelli negoziabili dagli altri?",
          "consigne_fr": "Proposez de vérifier lesquels sont réellement contraignants.",
          "reponses_it": [
            "Verificherei quali sono effettivamente vincolanti",
            "Chiederei quali vincoli siano realmente inderogabili"
          ],
          "indice_fr": "Vincolante = contraignant.",
          "reformulation_it": "Come individueresti i vincoli inderogabili?",
          "si_reussi": "fin",
          "si_difficulte": "fin",
          "si_passe": "fin"
        },
        {
          "id": "fin",
          "question_it": "Come concluderesti l’incontro?",
          "consigne_fr": "Proposez de consigner les engagements convenus.",
          "reponses_it": [
            "Metterei per iscritto gli impegni concordati",
            "Proporrei di verbalizzare gli impegni concordati"
          ],
          "indice_fr": "Mettere per iscritto…",
          "reformulation_it": "Come renderesti l’accordo verificabile?",
          "si_reussi": null,
          "si_difficulte": null,
          "si_passe": null
        }
      ]
    },
    {
      "id": "CONV-C1-02",
      "niveau": "C1",
      "apres": "C1-053",
      "titre": "Médiation technique : choisir une analogie",
      "mode": "vocal",
      "consigne_fr": "Vous expliquez un concept technique à un non-spécialiste.",
      "tours": [
        {
          "id": "choix",
          "question_it": "Come renderesti comprensibile un concetto molto astratto?",
          "consigne_fr": "Choisissez une analogie ou un exemple concret.",
          "reponses_it": [
            "Ricorrerei a un’analogia",
            "Userei un’analogia",
            "Ricorrerei a un esempio concreto",
            "Userei un esempio concreto"
          ],
          "indice_fr": "Ricorrerei a…",
          "reformulation_it": "Useresti un’analogia o un caso concreto?",
          "si_reussi": "a",
          "si_difficulte": null,
          "si_passe": null,
          "branches": [
            {
              "reponse_it": "Ricorrerei a un’analogia",
              "suite": "a",
              "replique_it": "Un’analogia può aiutare, purché non sia fuorviante."
            },
            {
              "reponse_it": "Userei un’analogia",
              "suite": "a",
              "replique_it": "Un’analogia può aiutare, purché non sia fuorviante."
            },
            {
              "reponse_it": "Ricorrerei a un esempio concreto",
              "suite": "b",
              "replique_it": "Un caso concreto rende il concetto più accessibile."
            },
            {
              "reponse_it": "Userei un esempio concreto",
              "suite": "b",
              "replique_it": "Un caso concreto rende il concetto più accessibile."
            }
          ]
        },
        {
          "id": "a",
          "question_it": "Quale precauzione adotteresti?",
          "consigne_fr": "Dites que vous préciseriez les limites de l’analogie.",
          "reponses_it": [
            "Preciserei i limiti dell’analogia",
            "Espliciterei i limiti dell’analogia"
          ],
          "indice_fr": "I limiti dell’analogia.",
          "reformulation_it": "Come eviteresti una semplificazione ingannevole?",
          "si_reussi": "fin",
          "si_difficulte": "fin",
          "si_passe": "fin"
        },
        {
          "id": "b",
          "question_it": "Come passeresti dal caso alla regola generale?",
          "consigne_fr": "Dites que vous distingueriez le cas particulier du principe général.",
          "reponses_it": [
            "Distinguerei il caso particolare dal principio generale",
            "Chiarirei la distinzione tra il caso particolare e il principio generale"
          ],
          "indice_fr": "Distinguere il caso particolare dal principio generale.",
          "reformulation_it": "Come eviteresti una generalizzazione indebita?",
          "si_reussi": "fin",
          "si_difficulte": "fin",
          "si_passe": "fin"
        },
        {
          "id": "fin",
          "question_it": "Come verificheresti che il pubblico abbia capito?",
          "consigne_fr": "Demandez une reformulation avec ses propres mots.",
          "reponses_it": [
            "Chiederei al pubblico di riformulare il concetto con parole proprie",
            "Chiederei una riformulazione con parole proprie"
          ],
          "indice_fr": "Riformulare con parole proprie.",
          "reformulation_it": "Come controlleresti la comprensione?",
          "si_reussi": null,
          "si_difficulte": null,
          "si_passe": null
        }
      ]
    },
    {
      "id": "CONV-C2-01",
      "niveau": "C2",
      "apres": "C2-025",
      "titre": "Négociation : distinguer concession et principe",
      "mode": "vocal",
      "consigne_fr": "Une négociation fictive oppose deux organisations. Choisissez d’ouvrir sur le calendrier ou sur le périmètre.",
      "tours": [
        {
          "id": "choix",
          "question_it": "Su quale margine di manovra imposteresti la trattativa?",
          "consigne_fr": "Privilégiez une souplesse sur le calendrier ou sur le périmètre.",
          "reponses_it": [
            "Cercherei un margine di flessibilità sulle scadenze",
            "Negozierei una maggiore flessibilità sul calendario",
            "Cercherei un margine di flessibilità sul perimetro dell’accordo",
            "Negozierei il perimetro dell’accordo"
          ],
          "indice_fr": "Margine di flessibilità ; perimetro dell’accordo.",
          "reformulation_it": "Preferiresti negoziare le scadenze o il perimetro dell’accordo?",
          "si_reussi": "a",
          "si_difficulte": null,
          "si_passe": null,
          "branches": [
            {
              "reponse_it": "Cercherei un margine di flessibilità sulle scadenze",
              "suite": "a",
              "replique_it": "La flessibilità temporale può facilitare l’intesa."
            },
            {
              "reponse_it": "Negozierei una maggiore flessibilità sul calendario",
              "suite": "a",
              "replique_it": "La flessibilità temporale può facilitare l’intesa."
            },
            {
              "reponse_it": "Cercherei un margine di flessibilità sul perimetro dell’accordo",
              "suite": "b",
              "replique_it": "Rivedere il perimetro può ridurre le divergenze."
            },
            {
              "reponse_it": "Negozierei il perimetro dell’accordo",
              "suite": "b",
              "replique_it": "Rivedere il perimetro può ridurre le divergenze."
            }
          ]
        },
        {
          "id": "a",
          "question_it": "Come eviteresti che una proroga diventi un rinvio indefinito?",
          "consigne_fr": "Proposez des échéances intermédiaires vérifiables.",
          "reponses_it": [
            "Fisserei scadenze intermedie verificabili",
            "Subordinerei la proroga a scadenze intermedie verificabili"
          ],
          "indice_fr": "Scadenze intermedie verificabili.",
          "reformulation_it": "Quale garanzia temporale introdurresti?",
          "si_reussi": "fin",
          "si_difficulte": "fin",
          "si_passe": "fin"
        },
        {
          "id": "b",
          "question_it": "Come preserveresti gli interessi irrinunciabili?",
          "consigne_fr": "Proposez de distinguer les éléments essentiels des éléments négociables.",
          "reponses_it": [
            "Distinguerei gli elementi irrinunciabili da quelli negoziabili",
            "Espliciterei quali elementi siano irrinunciabili e quali negoziabili"
          ],
          "indice_fr": "Elementi irrinunciabili et negoziabili.",
          "reformulation_it": "Come tuteleresti i punti non negoziabili?",
          "si_reussi": "fin",
          "si_difficulte": "fin",
          "si_passe": "fin"
        },
        {
          "id": "fin",
          "question_it": "Quale condizione porresti prima della firma?",
          "consigne_fr": "Demandez une formulation sans ambiguïté des engagements.",
          "reponses_it": [
            "Chiederei una formulazione inequivocabile degli impegni",
            "Subordinerei la firma a una formulazione inequivocabile degli impegni"
          ],
          "indice_fr": "Formulazione inequivocabile.",
          "reformulation_it": "Che cosa dovrà essere chiarito prima della firma?",
          "si_reussi": null,
          "si_difficulte": null,
          "si_passe": null
        }
      ]
    },
    {
      "id": "CONV-C2-02",
      "niveau": "C2",
      "apres": "C2-060",
      "titre": "Éditorial : nuancer une interprétation",
      "mode": "vocal",
      "consigne_fr": "Vous analysez une tribune dont l’auteur mêle constat et jugement. Choisissez un angle de critique.",
      "tours": [
        {
          "id": "choix",
          "question_it": "Da quale aspetto partiresti nell’analisi della tesi dell’autore?",
          "consigne_fr": "Choisissez la solidité des preuves ou les présupposés implicites.",
          "reponses_it": [
            "Partirei dall’attendibilità delle prove",
            "Verificherei anzitutto la solidità delle prove",
            "Partirei dai presupposti impliciti",
            "Esaminerei anzitutto i presupposti impliciti"
          ],
          "indice_fr": "Attendibilità delle prove ; presupposti impliciti.",
          "reformulation_it": "Esamineresti prima le prove o i presupposti?",
          "si_reussi": "a",
          "si_difficulte": null,
          "si_passe": null,
          "branches": [
            {
              "reponse_it": "Partirei dall’attendibilità delle prove",
              "suite": "a",
              "replique_it": "Un controllo delle prove aiuta a circoscrivere le conclusioni legittime."
            },
            {
              "reponse_it": "Verificherei anzitutto la solidità delle prove",
              "suite": "a",
              "replique_it": "Un controllo delle prove aiuta a circoscrivere le conclusioni legittime."
            },
            {
              "reponse_it": "Partirei dai presupposti impliciti",
              "suite": "b",
              "replique_it": "Esplicitare i presupposti permette di valutare la tenuta dell’argomentazione."
            },
            {
              "reponse_it": "Esaminerei anzitutto i presupposti impliciti",
              "suite": "b",
              "replique_it": "Esplicitare i presupposti permette di valutare la tenuta dell’argomentazione."
            }
          ]
        },
        {
          "id": "a",
          "question_it": "Come tratteresti un dato compatibile con più interpretazioni?",
          "consigne_fr": "Dites que vous éviteriez de présenter une interprétation comme nécessaire.",
          "reponses_it": [
            "Eviterei di presentare come necessaria un’interpretazione non univoca",
            "Segnalerei che il dato non impone un’unica interpretazione"
          ],
          "indice_fr": "Interpretazione necessaria ; non univoca.",
          "reformulation_it": "Come distingueresti compatibilità e necessità?",
          "si_reussi": "fin",
          "si_difficulte": "fin",
          "si_passe": "fin"
        },
        {
          "id": "b",
          "question_it": "Come eviteresti di attribuire all’autore un’intenzione non dimostrata?",
          "consigne_fr": "Distinguez le présupposé textuel de l’intention supposée.",
          "reponses_it": [
            "Distinguerei il presupposto testuale dall’intenzione ipotizzata",
            "Non confonderei il presupposto testuale con un’intenzione attribuita all’autore"
          ],
          "indice_fr": "Presupposto testuale ; intenzione ipotizzata.",
          "reformulation_it": "Come separeresti testo e intenzione?",
          "si_reussi": "fin",
          "si_difficulte": "fin",
          "si_passe": "fin"
        },
        {
          "id": "fin",
          "question_it": "Come formuleresti il giudizio conclusivo?",
          "consigne_fr": "Proposez un jugement proportionné aux éléments disponibles.",
          "reponses_it": [
            "Formulerei un giudizio proporzionato agli elementi disponibili",
            "Limiterei il giudizio a quanto consentito dagli elementi disponibili"
          ],
          "indice_fr": "Proporzionato agli elementi disponibili.",
          "reformulation_it": "Come circoscriveresti la conclusione?",
          "si_reussi": null,
          "si_difficulte": null,
          "si_passe": null
        }
      ]
    }
  ]
};
const deepFreeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(deepFreeze);Object.freeze(x);}return x;};
const A=g.ItaliaActivities||(typeof require==='function'?require('./activities-core.js'):null);
const type=A.types.find(t=>t.kind==='dialogues-complementaires');const catalogue=deepFreeze({type,status:'loaded',activities:A.validate(raw,type),error:''});
g.ItaliaConversation={catalogue,raw:deepFreeze(raw),isScenario:key=>typeof key==='string'&&key.startsWith('dialogues-complementaires:CONV-')};if(typeof module!=='undefined')module.exports=g.ItaliaConversation;
})(typeof window==='undefined'?globalThis:window);
