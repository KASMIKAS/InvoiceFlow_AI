# Pipeline extraction de factures (B1) + Interface web (B2)

Ce projet permet d'extraire automatiquement les informations d'une facture PDF :
- extraction du texte depuis un PDF classique ;
- passage par Mistral OCR si le PDF est un scan non exploitable ;
- extraction structurée avec un LLM Mistral ;
- validation du résultat avec Pydantic ;
- visualisation du JSON généré via une interface web.

---

## Installation 

### 1. Cloner le projet

```bash
git clone <url-du-repo>
cd <nom-du-repo>
```

### 2. Installer les dépendances Python

```bash
pip install pymupdf mistralai python-dotenv pydantic
```


### 3. Configurer la clé API Mistral

Créer un fichier `.env` à la racine du projet :

```env
MISTRAL_API_KEY=votre_cle_api_mistral
```

---

# B1 - Pipeline d'extraction

Le pipeline prend un PDF en entrée et produit un JSON structuré.

Flux :

```
PDF
 |
 |-- Extraction texte classique
 |
 |-- Si texte insuffisant → Mistral OCR
 |
 ↓
Texte extrait
 |
 ↓
Mistral LLM
 |
 ↓
JSON validé par Pydantic
 |
 ↓
Fichier JSON généré
```


## Choisir le PDF à traiter

Avant de lancer le pipeline, modifier la variable `pdf_path` dans `pipeline_ocr_normal.py` avec le chemin du fichier PDF à analyser :

```python
pdf_path = (
    r"C:\chemin\vers\votre\facture.pdf"
)
```

Lancement :

```bash
python pipeline_ocr_normal.py
```

Le script affiche le résultat dans la console et génère un fichier :

```
facture_xxx.json
```

contenant :

- nom du fournisseur ;
- date ;
- numéro de facture ;
- lignes produits ;
- total HT ;
- total TTC ;
- avertissements en cas d'information incertaine.

---

# B2 - Interface web

L'interface permet de consulter et vérifier les informations extraites depuis le fichier JSON généré par le pipeline B1.

Fonctionnalités :
- chargement du fichier JSON d'une facture ;
- affichage des informations générales ;
- affichage des lignes produits ;
- affichage des montants ;
- affichage des avertissements nécessitant une vérification humaine.



Lancement :
Se placer dans le dossier frontend :

```bash
cd frontend
```

Installer les dépendances :
```bash
npm install
```

Démarrer l'application :
```bash
npm run dev
```

Puis ouvrir l'adresse indiquée par Vite dans le navigateur.

## Utilisation

1. Lancer le pipeline B1 afin de générer un fichier JSON de facture.
2. Ouvrir l'interface web.
3. Cliquer sur **"Importer un fichier JSON"**.
4. Sélectionner le fichier `facture_xxx.json` généré par le pipeline.

L'interface affiche ensuite :
- les informations générales de la facture ;
- les lignes produits extraites ;
- les montants HT et TTC ;
- les avertissements nécessitant une vérification humaine.
---

## Structure simplifiée

```
.
├── pipeline_ocr_normal.py    # Pipeline principal B1
├── extraction_normal.py      # Extraction texte PDF
├── extraction_ocr.py         # OCR Mistral
├── llm_extraction.py        # Extraction structurée LLM
├── models.py                # Schémas Pydantic
├── *.json                   # Résultats générés
└── frontend/src/App.tsx          # Interface React/TypeScript B2
```

---

## Technologies utilisées

- Python
- Mistral OCR API
- Mistral LLM API
- Pydantic
- PyMuPDF
- React + TypeScript