import shutil
import tempfile
import traceback
from pathlib import Path

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from pipeline_ocr_normal import process_invoice


app = FastAPI(title="InvoiceFlow AI - API d'extraction de factures")


# Autorise le frontend React à communiquer avec l'API FastAPI

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict:
    """
    Endpoint simple pour vérifier que l'API fonctionne.
    """
    return {"status": "ok"}


@app.post("/extract-invoice")
def extract_invoice(file: UploadFile = File(...)) -> dict:
    """
    Reçoit un PDF, exécute le pipeline complet
    et retourne les données structurées de la facture.
    """

    nom_fichier = file.filename or "document.pdf"

    if not nom_fichier.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail=f'Le fichier "{nom_fichier}" n\'est pas un PDF.',
        )

    tmp_path: str | None = None

    try:
        # Sauvegarde temporaire du PDF
        with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
            shutil.copyfileobj(file.file, tmp)
            tmp_path = tmp.name


        # Appel du pipeline centralisé
        invoice = process_invoice(tmp_path)


        # Retour JSON compatible avec React
        return invoice.model_dump(mode="json")


    except HTTPException:
        raise


    except Exception as exc:
        traceback.print_exc()

        raise HTTPException(
            status_code=500,
            detail=f"Erreur lors du traitement de la facture : {exc}",
        ) from exc


    finally:
        # Suppression du fichier temporaire
        if tmp_path:
            Path(tmp_path).unlink(missing_ok=True)

        file.file.close()