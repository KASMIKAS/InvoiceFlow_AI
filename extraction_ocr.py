import os
from dotenv import load_dotenv
from mistralai.client import Mistral
from llm_extraction import extract_invoice_data


load_dotenv()

client = Mistral(
    api_key=os.getenv("MISTRAL_API_KEY")
)


def extract_text_with_ocr(pdf_path: str) -> str:
    """
    Extraction du texte d'un PDF scanné avec Mistral OCR.
    Retourne directement le texte extrait.
    """

    # 1. Upload du PDF
    uploaded_file = client.files.upload(
        file={
            "file_name": pdf_path,
            "content": open(pdf_path, "rb"),
        },
        purpose="ocr",
    )

    # 2. Traitement OCR
    ocr_response = client.ocr.process(
        model="mistral-ocr-latest",
        document={
            "type": "file",
            "file_id": uploaded_file.id
        }
    )

    # 3. Récupération du texte
    texte_extrait = ""

    for page in ocr_response.pages:
        texte_extrait += page.markdown + "\n"

    return texte_extrait


#text = extract_text_with_ocr("C:\\Users\\KASMI\\Downloads\\test_technique_JUWA\\factures\\facture_2_studio_botanica.pdf")
#print(text)

#invoice = extract_invoice_data(text)

#print(invoice.model_dump_json(indent=4))