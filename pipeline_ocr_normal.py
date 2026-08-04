from extraction_normal import extract_text_from_pdf
from extraction_ocr import extract_text_with_ocr
from llm_extraction import extract_invoice_data
import json
from pathlib import Path


def get_text_from_pdf(pdf_path: str) -> str:


    # 1. Tentative extraction classique
    text = extract_text_from_pdf(pdf_path)

    # 2. Vérification qualité extraction
    if len(text.strip()) < 50:

        print("Texte insuffisant détecté.")
        print("Passage par Mistral OCR...")

        text = extract_text_with_ocr(pdf_path)

        print("OCR terminé.")

    else:
        print("Extraction texte classique réussie.")

    return text


def process_invoice(pdf_path: str):


    texte = get_text_from_pdf(pdf_path)

    invoice = extract_invoice_data(texte)

    return invoice

if __name__ == "__main__":

    pdf_path = (
        r"C:\\Users\\KASMI\Downloads\\InvoiceFlow_AI\\factures\\facture_4_hydrofluid_encodage.pdf"
    )

    texte = get_text_from_pdf(pdf_path)


    print("\n===== EXTRACTION STRUCTUREE =====\n")

    invoice = extract_invoice_data(texte)

    # Conversion en JSON formaté
    invoice_json = invoice.model_dump_json(indent=4)

    # Affichage console
    print(invoice_json)

    #   Récupérer uniquement le nom du PDF
    pdf_name = Path(pdf_path).stem

    # Nom du fichier JSON
    output_file = f"{pdf_name}.json"

    #    Sauvegarde dans le dossier courant
    with open(output_file, "w", encoding="utf-8") as f:
        f.write(invoice_json)

    print(f"\nJSON généré : {output_file}")