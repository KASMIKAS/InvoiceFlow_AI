import os
from dotenv import load_dotenv
from mistralai.client import Mistral
import json
from models import Invoice


load_dotenv()


client = Mistral(
    api_key=os.getenv("MISTRAL_API_KEY")
)


def extract_invoice_data(text: str) -> Invoice:
    """
    Extrait les informations d'une facture depuis un texte.
    """

    prompt = f"""
Tu es un système d'extraction automatique de données de factures.

Ta mission est d'analyser le texte d'une facture et de retourner uniquement un JSON respectant exactement la structure demandée ci-dessous.

Règles obligatoires :
- Tu dois retourner uniquement un objet JSON valide.
- Respecte exactement les noms des champs et la structure fournie.
- Ne change pas les noms des clés.
- Ne crée aucun champ supplémentaire.
- Ne jamais inventer une information.
- Si une information n'est pas présente, pas lisible ou incertaine, utilise la valeur null.
- Pour chaque information mise à null, ajoute une explication claire dans le tableau "avertissements".
- Si toutes les informations sont correctement extraites, retourne un tableau "avertissements" vide.
- Signale dans le tableau "avertissements" toute présence de caractères ou séquences inhabituels pouvant indiquer une corruption du texte ou un problème d'encodage ; si cette anomalie rend une information incertaine, retourne ce champ à null sans jamais corriger ou deviner sa valeur.

Structure JSON obligatoire :

{{
    "nom_fournisseur": "string ou null",
    "date": "string ou null",
    "numero_facture": "string ou null",
    "lignes_produits": [
        {{
            "designation": "string ou null",
            "quantite": "integer ou null",
            "prix_unitaire": "number ou null"
        }}
    ],
    "total_HT": "number ou null",
    "total_TTC": "number ou null",
    "avertissements": [
        "string"
    ]
}}

Consignes supplémentaires :
- Les montants doivent être des nombres sans symbole monétaire.
- La quantité doit être numérique.
- Ne pas calculer ou déduire une valeur manquante.
- Ne pas remplacer une valeur illisible par une estimation.
- Les lignes de produits doivent correspondre uniquement aux produits réellement présents dans la facture.

Texte de la facture :
---------------------
{text}
---------------------
"""

    #
    response = client.chat.complete(
        model="mistral-small-latest",
        messages=[
            {
                "role": "user",
                "content": prompt
            }
        ]
    )

    response_text = response.choices[0].message.content


    # Nettoyage des balises Markdown
    response_text = response_text.replace("```json", "")
    response_text = response_text.replace("```", "")
    response_text = response_text.strip()


    # Conversion JSON texte -> dictionnaire Python
    data = json.loads(response_text)


    # Validation Pydantic
    invoice = Invoice(**data)


    return invoice

