import { useState } from 'react';
import type { CSSProperties, ChangeEvent } from 'react';

interface LigneProduit {
  designation?: string;
  quantite?: number;
  prix_unitaire?: number;
}

interface Facture {
  nom_fournisseur?: string;
  date?: string;
  numero_facture?: string;
  lignes_produits?: LigneProduit[];
  total_HT?: number;
  total_TTC?: number;
  avertissements?: string[];
}

function App() {
  const [facture, setFacture] = useState<Facture | null>(null);
  const [nomFichier, setNomFichier] = useState<string>('');
  const [erreurImport, setErreurImport] = useState<string>('');

  const importerJSON = (event: ChangeEvent<HTMLInputElement>) => {
    const fichier = event.target.files?.[0];

    if (!fichier) return;

    const lecteur = new FileReader();

    lecteur.onload = (e) => {
      try {
        const contenu = e.target?.result as string;
        const donnees = JSON.parse(contenu);

        setFacture(donnees);
        setNomFichier(fichier.name);
        setErreurImport('');
      } catch (erreur) {
        setErreurImport(
          `Le fichier "${fichier.name}" n'est pas un JSON valide. Veuillez vérifier le fichier et réessayer.`
        );
      }
    };

    lecteur.readAsText(fichier);

    // permet de réimporter le même fichier deux fois de suite
    event.target.value = '';
  };

  const modifierChamp = (champ: keyof Facture, valeur: string) => {
    setFacture((prev) => (prev ? { ...prev, [champ]: valeur } : prev));
  };

  const modifierLigne = (
    index: number,
    champ: keyof LigneProduit,
    valeur: string
  ) => {
    setFacture((prev) => {
      if (!prev) return prev;
      const nouvellesLignes = [...(prev.lignes_produits ?? [])];
      const ligne = { ...nouvellesLignes[index] };

      if (champ === 'quantite' || champ === 'prix_unitaire') {
        ligne[champ] = valeur === '' ? undefined : parseFloat(valeur);
      } else {
        ligne[champ] = valeur;
      }

      nouvellesLignes[index] = ligne;
      return { ...prev, lignes_produits: nouvellesLignes };
    });
  };

  const modifierMontant = (champ: 'total_HT' | 'total_TTC', valeur: string) => {
    setFacture((prev) =>
      prev
        ? { ...prev, [champ]: valeur === '' ? undefined : parseFloat(valeur) }
        : prev
    );
  };

  const estCharge = facture !== null;

  const lignes = facture?.lignes_produits ?? [];
  const avertissements = facture?.avertissements ?? [];

  return (
    <div style={styles.page}>
      <div style={styles.shell}>
        {/* En-tête */}
        <header style={styles.header}>
          <div>
            <p style={styles.eyebrow}>GARNIER INDUSTRIE — CONTRÔLE FACTURES</p>
            <h1 style={styles.titre}>Consultation de facture</h1>
          </div>

          <label style={styles.boutonImport}>
            📁 Importer un fichier JSON
            <input
              type="file"
              accept=".json,application/json"
              onChange={importerJSON}
              style={{ display: 'none' }}
            />
          </label>
        </header>

        {/* Bandeau statut source */}
        <div
          style={{
            ...styles.bandeauSource,
            background: estCharge ? '#eef6ee' : '#f4f4f5',
            borderColor: estCharge ? '#bfe0bf' : '#e2e2e5',
          }}
        >
          <span style={{ fontSize: 18 }}>{estCharge ? '✅' : '📄'}</span>
          <span style={styles.texteSource}>
            <strong>Document source :</strong>{' '}
            {estCharge ? nomFichier : 'Aucun document chargé'}
          </span>
        </div>

        {erreurImport && (
          <div style={styles.bandeauErreur}>⚠ {erreurImport}</div>
        )}

        {/* Informations générales */}
        <section style={styles.section}>
          <h2 style={styles.titreSection}>📄 Informations facture</h2>

          <div style={styles.grilleChamps}>
            <Champ
              label="Fournisseur"
              valeur={facture?.nom_fournisseur}
              onChange={(v) => modifierChamp('nom_fournisseur', v)}
              disabled={!estCharge}
            />
            <Champ
              label="Date"
              valeur={facture?.date}
              onChange={(v) => modifierChamp('date', v)}
              disabled={!estCharge}
            />
            <Champ
              label="Numéro de facture"
              valeur={facture?.numero_facture}
              onChange={(v) => modifierChamp('numero_facture', v)}
              disabled={!estCharge}
            />
          </div>
        </section>

        {/* Produits */}
        <section style={styles.section}>
          <h2 style={styles.titreSection}>🧾 Prestations extraites</h2>

          <table style={styles.tableau}>
            <thead>
              <tr>
                <th style={{ ...styles.enTeteCellule, textAlign: 'center' }}>
                  Désignation
                </th>
                <th style={{ ...styles.enTeteCellule, textAlign: 'right' }}>
                  Quantité
                </th>
                <th style={{ ...styles.enTeteCellule, textAlign: 'right' }}>
                  Prix unitaire
                </th>
              </tr>
            </thead>

            <tbody>
              {estCharge && lignes.length > 0 ? (
                lignes.map((ligne, index) => (
                  <tr key={index}>
                    <td style={{ ...styles.cellule, textAlign: 'center' }}>
                      <input
                        type="text"
                        value={ligne.designation ?? ''}
                        onChange={(e) =>
                          modifierLigne(index, 'designation', e.target.value)
                        }
                        placeholder="Non renseignée"
                        style={{ ...styles.inputCellule, textAlign: 'center' }}
                      />
                    </td>
                    <td style={{ ...styles.cellule, textAlign: 'right' }}>
                      <input
                        type="number"
                        value={ligne.quantite ?? ''}
                        onChange={(e) =>
                          modifierLigne(index, 'quantite', e.target.value)
                        }
                        placeholder="—"
                        style={{ ...styles.inputCellule, textAlign: 'right' }}
                      />
                    </td>
                    <td style={{ ...styles.cellule, textAlign: 'right' }}>
                      <input
                        type="number"
                        step="0.01"
                        value={ligne.prix_unitaire ?? ''}
                        onChange={(e) =>
                          modifierLigne(index, 'prix_unitaire', e.target.value)
                        }
                        placeholder="—"
                        style={{ ...styles.inputCellule, textAlign: 'right' }}
                      />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td style={styles.celluleVide} colSpan={3}>
                    {estCharge
                      ? 'Aucune prestation trouvée dans ce document'
                      : "Le tableau se remplira après l'import du fichier"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>

        {/* Totaux */}
        <section style={styles.section}>
          <h2 style={styles.titreSection}>💰 Montants</h2>

          <div style={styles.grilleMontants}>
            <BlocMontant
              label="Total HT"
              valeur={facture?.total_HT}
              onChange={(v) => modifierMontant('total_HT', v)}
              disabled={!estCharge}
            />
            <BlocMontant
              label="Total TTC"
              valeur={facture?.total_TTC}
              onChange={(v) => modifierMontant('total_TTC', v)}
              accent
              disabled={!estCharge}
            />
          </div>
        </section>

        {/* Avertissements */}
        <section style={styles.section}>
          <h2 style={styles.titreSection}>⚠ Vérifications nécessaires</h2>

          {!estCharge ? (
            <p style={styles.texteNeutre}>Aucun document chargé</p>
          ) : avertissements.length > 0 ? (
            <div style={styles.blocAvertissement}>
              <p style={styles.enteteAvertissement}>
                {avertissements.length} point
                {avertissements.length > 1 ? 's' : ''} à vérifier avant
                validation
              </p>
              <ul style={styles.listeAvertissements}>
                {avertissements.map((alerte, index) => (
                  <li key={index} style={styles.itemAvertissement}>
                    {alerte}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p style={styles.texteOk}>
              ✅ Aucun avertissement détecté sur ce document
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

function Champ({
  label,
  valeur,
  onChange,
  disabled,
}: {
  label: string;
  valeur?: string;
  onChange?: (valeur: string) => void;
  disabled?: boolean;
}) {
  const estManquant = !valeur;
  return (
    <div style={styles.champ}>
      <span style={styles.labelChamp}>{label}</span>
      <input
        type="text"
        value={valeur ?? ''}
        onChange={(e) => onChange?.(e.target.value)}
        disabled={disabled}
        placeholder={estManquant ? '⚠ Non détecté' : ''}
        style={{
          ...styles.inputChamp,
          background: estManquant ? '#fff8e6' : 'transparent',
          color: estManquant ? '#8a6a1a' : '#1c2320',
        }}
      />
    </div>
  );
}

function BlocMontant({
  label,
  valeur,
  onChange,
  accent,
  disabled,
}: {
  label: string;
  valeur?: number;
  onChange?: (valeur: string) => void;
  accent?: boolean;
  disabled?: boolean;
}) {
  return (
    <div
      style={{
        ...styles.blocMontant,
        borderColor: accent ? '#1f6f54' : '#e2e2e5',
        background: accent ? '#f3faf7' : '#fafafa',
      }}
    >
      <span style={styles.labelChamp}>{label}</span>
      <input
        type="number"
        step="0.01"
        value={valeur ?? ''}
        onChange={(e) => onChange?.(e.target.value)}
        disabled={disabled}
        placeholder="Non chargé"
        style={{
          ...styles.inputMontant,
          color: accent ? '#1f6f54' : styles.montant.color,
        }}
      />
    </div>
  );
}

const styles: { [key: string]: CSSProperties } = {
  page: {
    minHeight: '100vh',
    background: '#f6f6f4',
    fontFamily:
      "'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Arial, sans-serif",
    padding: '32px 16px',
  },
  shell: {
    maxWidth: 880,
    margin: '0 auto',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 20,
  },
  eyebrow: {
    margin: 0,
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: '0.08em',
    color: '#7a8a80',
  },
  titre: {
    margin: '4px 0 0',
    fontSize: 26,
    fontWeight: 700,
    color: '#1c2320',
  },
  boutonImport: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    background: '#1f6f54',
    color: '#fff',
    padding: '10px 18px',
    borderRadius: 8,
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  bandeauSource: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '10px 16px',
    borderRadius: 8,
    border: '1px solid',
    marginBottom: 12,
  },
  texteSource: {
    fontSize: 14,
    color: '#3a3f3c',
  },
  bandeauErreur: {
    background: '#fdeceb',
    border: '1px solid #f3b8b3',
    color: '#8a2e24',
    padding: '10px 16px',
    borderRadius: 8,
    fontSize: 14,
    marginBottom: 12,
  },
  section: {
    background: '#ffffff',
    border: '1px solid #e6e6e2',
    borderRadius: 10,
    padding: '20px 24px',
    marginBottom: 16,
  },
  titreSection: {
    margin: '0 0 16px',
    fontSize: 16,
    fontWeight: 700,
    color: '#1c2320',
  },
  grilleChamps: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: 16,
  },
  champ: {
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
    alignItems: 'center',
  },
  labelChamp: {
    fontSize: 12,
    fontWeight: 600,
    color: '#8a8f8c',
    textTransform: 'uppercase',
    letterSpacing: '0.03em',
  },
  valeurChamp: {
    fontSize: 15,
    color: '#1c2320',
    fontWeight: 500,
  },
  valeurManquante: {
    fontSize: 14,
    color: '#a7aca9',
    fontStyle: 'italic',
  },
  inputChamp: {
    fontSize: 15,
    color: '#1c2320',
    fontWeight: 500,
    border: '1px solid transparent',
    borderRadius: 6,
    padding: '4px 6px',
    fontFamily: 'inherit',
    background: 'transparent',
    outline: 'none',
    textAlign: 'center',
  },
  inputCellule: {
    fontSize: 14,
    color: '#1c2320',
    border: '1px solid transparent',
    borderRadius: 6,
    padding: '4px 6px',
    width: '100%',
    fontFamily: 'inherit',
    background: 'transparent',
    outline: 'none',
    boxSizing: 'border-box',
  },
  inputMontant: {
    fontSize: 20,
    fontWeight: 700,
    border: '1px solid transparent',
    borderRadius: 6,
    padding: '2px 4px',
    fontFamily: 'inherit',
    background: 'transparent',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box',
  },
  tableau: {
    width: '100%',
    borderCollapse: 'collapse',
  },
  enTeteCellule: {
    textAlign: 'left',
    fontSize: 12,
    fontWeight: 700,
    color: '#6f7570',
    textTransform: 'uppercase',
    letterSpacing: '0.03em',
    borderBottom: '2px solid #e6e6e2',
    padding: '8px 10px',
  },
  cellule: {
    borderBottom: '1px solid #eeeeec',
    padding: '10px',
    fontSize: 14,
    color: '#1c2320',
  },
  celluleVide: {
    padding: '18px 10px',
    fontSize: 14,
    color: '#a7aca9',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  grilleMontants: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: 16,
  },
  blocMontant: {
    border: '1px solid',
    borderRadius: 8,
    padding: '14px 16px',
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  montant: {
    fontSize: 20,
    fontWeight: 700,
    color: '#1c2320',
  },
  texteNeutre: {
    fontSize: 14,
    color: '#a7aca9',
    fontStyle: 'italic',
    margin: 0,
  },
  texteOk: {
    fontSize: 14,
    color: '#1f6f54',
    margin: 0,
  },
  blocAvertissement: {
    background: '#fff8e6',
    border: '1px solid #f0d48a',
    borderRadius: 8,
    padding: '14px 18px',
  },
  enteteAvertissement: {
    margin: '0 0 8px',
    fontSize: 13,
    fontWeight: 700,
    color: '#8a6a1a',
  },
  listeAvertissements: {
    margin: 0,
    paddingLeft: 20,
  },
  itemAvertissement: {
    fontSize: 14,
    color: '#5c4a12',
    marginBottom: 6,
  },
};

export default App;
