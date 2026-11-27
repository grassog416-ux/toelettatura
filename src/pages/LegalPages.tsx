import { useApp } from '../context/AppContext';

export function PrivacyPolicyPage() {
  const { businessInfo } = useApp();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 space-y-6 text-sm text-slate-700 leading-relaxed">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
          Informativa sulla Privacy (GDPR)
        </h1>
        <p className="text-xs text-slate-500">
          Informativa redatta ai sensi dell’art. 13 del Regolamento (UE) 2016/679 (GDPR). Modello
          personalizzabile dal titolare.
        </p>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-slate-900">1. Titolare del trattamento</h2>
          <p>
            <strong>{businessInfo.name}</strong> · {businessInfo.address} · Tel. {businessInfo.phone}
            {businessInfo.email ? ` · Email: ${businessInfo.email}` : ''}.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-slate-900">
            2. Dati raccolti e finalità
          </h2>
          <p>
            Attraverso il modulo di prenotazione online e il modulo di contatto raccogliamo
            esclusivamente i dati necessari a gestire la richiesta: nome e cognome, numero di
            telefono, eventuale indirizzo email, informazioni sull’animale domestico (nome, specie,
            razza, taglia ed eventuali note di cura).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-slate-900">
            3. Base giuridica e conservazione
          </h2>
          <p>
            Il trattamento si basa sull’esecuzione di misure precontrattuali o contrattuali su
            richiesta dell’interessato e sul consenso espresso al momento dell’invio del modulo. I
            dati vengono conservati per il tempo necessario alla gestione degli appuntamenti e degli
            obblighi amministrativi applicabili.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-slate-900">
            4. Diritti dell’interessato
          </h2>
          <p>
            Puoi richiedere in qualsiasi momento l’accesso, la rettifica o la cancellazione dei tuoi
            dati contattandoci telefonicamente al numero {businessInfo.phone} o di persona presso la
            nostra sede.
          </p>
        </section>
      </div>
    </div>
  );
}

export function CookiePolicyPage() {
  const { businessInfo } = useApp();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 space-y-6 text-sm text-slate-700 leading-relaxed">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
          Cookie Policy
        </h1>
        <p>
          Il sito web di <strong>{businessInfo.name}</strong> utilizza esclusivamente cookie e
          strumenti di archiviazione tecnica strettamente necessari al funzionamento della
          navigazione e dell’autenticazione dell’area riservata.
        </p>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Nessun cookie di profilazione o analisi senza consenso
          </h2>
          <p>
            Non vengono installati cookie pubblicitari né strumenti di tracciamento di terze parti a
            fini di marketing o analisi statistica. L’eventuale mappa integrata nella pagina Contatti
            è fornita da Google Maps e viene caricata solo su richiesta del browser durante la
            visualizzazione della pagina.
          </p>
        </section>
      </div>
    </div>
  );
}
