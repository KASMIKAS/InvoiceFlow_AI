import { useEffect, useState } from 'react';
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

// URL de l'API FastAPI. En Vite, on peut la surcharger via une variable
// d'environnement VITE_API_URL (fichier .env) sans toucher au code.
const API_URL =
  (import.meta as unknown as { env?: Record<string, string> }).env
    ?.VITE_API_URL ?? 'http://localhost:8000';

// Un champ est considéré "manquant" s'il est undefined, null, vide, ou NaN
function estManquant(valeur: unknown): boolean {
  if (valeur === undefined || valeur === null) return true;
  if (typeof valeur === 'string') return valeur.trim() === '';
  if (typeof valeur === 'number') return Number.isNaN(valeur);
  return false;
}

function App() {
  const [facture, setFacture] = useState<Facture | null>(null);
  const [nomFichier, setNomFichier] = useState<string>('');
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [erreurImport, setErreurImport] = useState<string>('');
  const [chargement, setChargement] = useState<boolean>(false);

  // Libère l'URL objet du PDF quand le composant se démonte
  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  const importerPDF = async (event: ChangeEvent<HTMLInputElement>) => {
    const fichier = event.target.files?.[0];
    event.target.value = ''; // permet de réimporter le même fichier deux fois de suite

    if (!fichier) return;

    const estUnPDF =
      fichier.type === 'application/pdf' ||
      fichier.name.toLowerCase().endsWith('.pdf');

    if (!estUnPDF) {
      setErreurImport(`Le fichier "${fichier.name}" n'est pas un PDF.`);
      return;
    }

    setChargement(true);
    setErreurImport('');

    try {
      const formData = new FormData();
      formData.append('file', fichier);

      const reponse = await fetch(`${API_URL}/extract-invoice`, {
        method: 'POST',
        body: formData,
      });

      if (!reponse.ok) {
        const corpsErreur = await reponse.json().catch(() => null);
        throw new Error(
          corpsErreur?.detail ?? `Erreur serveur (code ${reponse.status})`
        );
      }

      const donnees: Facture = await reponse.json();

      // Prévisualisation du PDF source, pour la traçabilité
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
      setPdfUrl(URL.createObjectURL(fichier));

      setFacture(donnees);
      setNomFichier(fichier.name);
    } catch (erreur) {
      const message =
        erreur instanceof Error
          ? erreur.message
          : "Erreur inconnue lors de l'extraction.";

      setErreurImport(
        `Échec de l'extraction pour "${fichier.name}" : ${message}. ` +
          `Vérifiez que le serveur d'extraction est démarré et réessayez.`
      );
    } finally {
      setChargement(false);
    }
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

  const champsManquantsInfos = estCharge
    ? [facture?.nom_fournisseur, facture?.date, facture?.numero_facture].filter(
        estManquant
      ).length
    : 0;

  const champsManquantsLignes = lignes.reduce((total, ligne) => {
    return (
      total +
      [ligne.designation, ligne.quantite, ligne.prix_unitaire].filter(
        estManquant
      ).length
    );
  }, 0);

  const champsManquantsMontants = estCharge
    ? [facture?.total_HT, facture?.total_TTC].filter(estManquant).length
    : 0;

  const totalChampsManquants =
    champsManquantsInfos + champsManquantsLignes + champsManquantsMontants;

  const documentFiable =
    estCharge && totalChampsManquants === 0 && avertissements.length === 0;

  return (
    <div style={styles.page}>
      <div style={styles.shell}>
        {/* En-tête */}
        <header style={styles.header}>
          <div>
            <p style={styles.eyebrow}>GARNIER INDUSTRIE — CONTRÔLE FACTURES</p>
            <h1 style={styles.titre}>Consultation de facture</h1>
          </div>

          <label
            style={{
              ...styles.boutonImport,
              opacity: chargement ? 0.6 : 1,
              cursor: chargement ? 'wait' : 'pointer',
            }}
          >
            {chargement ? '⏳ Extraction en cours…' : '📁 Importer une facture PDF'}
            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={importerPDF}
              disabled={chargement}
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
            {estCharge && facture?.numero_facture && (
              <> · Facture n° {facture.numero_facture}</>
            )}
          </span>
          {pdfUrl && (
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={styles.lienPdf}
            >
              📄 Voir le PDF original
            </a>
          )}
        </div>

        {/* Bandeau statut global — visible en 5 secondes */}
        {estCharge && (
          <div
            style={{
              ...styles.bandeauStatutGlobal,
              background: documentFiable ? '#f3faf7' : '#fff8e6',
              borderColor: documentFiable ? '#bfe0bf' : '#f0d48a',
              color: documentFiable ? '#1f6f54' : '#8a6a1a',
            }}
          >
            {documentFiable ? (
              <>✅ Document complet — aucune vérification requise</>
            ) : (
              <>
                🟡 {totalChampsManquants} champ
                {totalChampsManquants > 1 ? 's' : ''} manquant
                {totalChampsManquants > 1 ? 's' : ''}
                {avertissements.length > 0 &&
                  ` et ${avertissements.length} avertissement${
                    avertissements.length > 1 ? 's' : ''
                  }`}{' '}
                — vérification humaine nécessaire avant validation
              </>
            )}
          </div>
        )}

        {erreurImport && (
          <div style={styles.bandeauErreur}>⚠ {erreurImport}</div>
        )}

        {/* Informations générales */}
        <section style={styles.section}>
          <div style={styles.enTeteSection}>
            <h2 style={styles.titreSection}>📄 Informations facture</h2>
            {estCharge && (
              <span style={styles.tagSource}>📎 source : {nomFichier}</span>
            )}
          </div>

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
          <div style={styles.enTeteSection}>
            <h2 style={styles.titreSection}>🧾 Prestations extraites</h2>
            {estCharge && (
              <span style={styles.tagSource}>📎 source : {nomFichier}</span>
            )}
          </div>

          {estCharge && lignes.length > 0 && (
            <p style={styles.legende}>
              <span style={styles.pastilleLegende} /> fond jauni = donnée non
              détectée par l'extraction, à vérifier manuellement
            </p>
          )}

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
                lignes.map((ligne, index) => {
                  const designationManquante = estManquant(ligne.designation);
                  const quantiteManquante = estManquant(ligne.quantite);
                  const prixManquant = estManquant(ligne.prix_unitaire);

                  return (
                    <tr key={index}>
                      <td style={{ ...styles.cellule, textAlign: 'center' }}>
                        <input
                          type="text"
                          value={ligne.designation ?? ''}
                          onChange={(e) =>
                            modifierLigne(index, 'designation', e.target.value)
                          }
                          placeholder="⚠ Non détectée"
                          style={{
                            ...styles.inputCellule,
                            textAlign: 'center',
                            background: designationManquante
                              ? '#fff8e6'
                              : 'transparent',
                            color: designationManquante
                              ? '#8a6a1a'
                              : '#1c2320',
                            border: designationManquante
                              ? '1px solid #f0d48a'
                              : '1px solid transparent',
                          }}
                        />
                      </td>
                      <td style={{ ...styles.cellule, textAlign: 'right' }}>
                        <input
                          type="number"
                          value={ligne.quantite ?? ''}
                          onChange={(e) =>
                            modifierLigne(index, 'quantite', e.target.value)
                          }
                          placeholder="⚠ Manquante"
                          style={{
                            ...styles.inputCellule,
                            textAlign: 'right',
                            background: quantiteManquante
                              ? '#fff8e6'
                              : 'transparent',
                            color: quantiteManquante ? '#8a6a1a' : '#1c2320',
                            border: quantiteManquante
                              ? '1px solid #f0d48a'
                              : '1px solid transparent',
                          }}
                        />
                      </td>
                      <td style={{ ...styles.cellule, textAlign: 'right' }}>
                        <input
                          type="number"
                          step="0.01"
                          value={ligne.prix_unitaire ?? ''}
                          onChange={(e) =>
                            modifierLigne(
                              index,
                              'prix_unitaire',
                              e.target.value
                            )
                          }
                          placeholder="⚠ Manquant"
                          style={{
                            ...styles.inputCellule,
                            textAlign: 'right',
                            background: prixManquant ? '#fff8e6' : 'transparent',
                            color: prixManquant ? '#8a6a1a' : '#1c2320',
                            border: prixManquant
                              ? '1px solid #f0d48a'
                              : '1px solid transparent',
                          }}
                        />
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td style={styles.celluleVide} colSpan={3}>
                    {chargement
                      ? 'Extraction des prestations en cours…'
                      : estCharge
                        ? 'Aucune prestation trouvée dans ce document'
                        : "Le tableau se remplira après l'import du PDF"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>

        {/* Totaux */}
        <section style={styles.section}>
          <div style={styles.enTeteSection}>
            <h2 style={styles.titreSection}>💰 Montants</h2>
            {estCharge && (
              <span style={styles.tagSource}>📎 source : {nomFichier}</span>
            )}
          </div>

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

        {/* Validation */}
        <div style={styles.zoneValidation}>
          <span style={styles.texteValidationInfo}>
            {estCharge
              ? documentFiable
                ? 'Ce document peut être validé.'
                : 'Corrigez ou vérifiez les champs signalés avant validation.'
              : 'Importez un document pour activer la validation.'}
          </span>
          <button
            type="button"
            disabled
            title="Fonctionnalité de validation à venir — bouton illustratif, non fonctionnel"
            style={styles.boutonValider}
          >
            ✅ Valider la facture
          </button>
        </div>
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
  const manquant = estManquant(valeur);
  return (
    <div style={styles.champ}>
      <span style={styles.labelChamp}>{label}</span>
      <input
        type="text"
        value={valeur ?? ''}
        onChange={(e) => onChange?.(e.target.value)}
        disabled={disabled}
        placeholder={manquant ? '⚠ Non détecté' : ''}
        style={{
          ...styles.inputChamp,
          background: manquant ? '#fff8e6' : 'transparent',
          color: manquant ? '#8a6a1a' : '#1c2320',
          border: manquant ? '1px solid #f0d48a' : '1px solid transparent',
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
  const manquant = estManquant(valeur);
  return (
    <div
      style={{
        ...styles.blocMontant,
        borderColor: manquant ? '#f0d48a' : accent ? '#1f6f54' : '#e2e2e5',
        background: manquant ? '#fff8e6' : accent ? '#f3faf7' : '#fafafa',
      }}
    >
      <span style={styles.labelChamp}>
        {label} {manquant && <span style={styles.marqueurManquant}>⚠</span>}
      </span>
      <input
        type="number"
        step="0.01"
        value={valeur ?? ''}
        onChange={(e) => onChange?.(e.target.value)}
        disabled={disabled}
        placeholder="⚠ Non détecté"
        style={{
          ...styles.inputMontant,
          color: manquant ? '#8a6a1a' : accent ? '#1f6f54' : styles.montant.color,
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
    flexWrap: 'wrap',
  },
  bandeauStatutGlobal: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '10px 16px',
    borderRadius: 8,
    border: '1px solid',
    marginBottom: 12,
    fontSize: 14,
    fontWeight: 600,
  },
  texteSource: {
    fontSize: 14,
    color: '#3a3f3c',
  },
  lienPdf: {
    marginLeft: 'auto',
    fontSize: 13,
    fontWeight: 600,
    color: '#1f6f54',
    textDecoration: 'none',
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
  enTeteSection: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  titreSection: {
    margin: 0,
    fontSize: 16,
    fontWeight: 700,
    color: '#1c2320',
  },
  tagSource: {
    fontSize: 11,
    color: '#9a9f9b',
    fontStyle: 'italic',
  },
  legende: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    fontSize: 12,
    color: '#8a6a1a',
    margin: '-8px 0 12px',
  },
  pastilleLegende: {
    display: 'inline-block',
    width: 10,
    height: 10,
    borderRadius: 2,
    background: '#fff8e6',
    border: '1px solid #f0d48a',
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
  marqueurManquant: {
    color: '#c98a1a',
    textTransform: 'none',
    letterSpacing: 0,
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
    borderRadius: 6,
    padding: '4px 6px',
    fontFamily: 'inherit',
    outline: 'none',
    textAlign: 'center',
  },
  inputCellule: {
    fontSize: 14,
    color: '#1c2320',
    borderRadius: 6,
    padding: '4px 6px',
    width: '100%',
    fontFamily: 'inherit',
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
  zoneValidation: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    padding: '16px 4px 0',
  },
  texteValidationInfo: {
    fontSize: 13,
    color: '#6f7570',
  },
  boutonValider: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    background: '#c8ccc9',
    color: '#6f7570',
    padding: '12px 22px',
    borderRadius: 8,
    fontSize: 14,
    fontWeight: 700,
    border: 'none',
    cursor: 'not-allowed',
    whiteSpace: 'nowrap',
  },
};

export default App;
