from pydantic import BaseModel
from typing import List, Optional


class ProductLine(BaseModel):
    designation: Optional[str] = None
    quantite: Optional[int] = None
    prix_unitaire: Optional[float] = None


class Invoice(BaseModel):
    nom_fournisseur: Optional[str] = None
    date: Optional[str] = None
    numero_facture: Optional[str] = None

    lignes_produits: List[ProductLine] = []

    total_HT: Optional[float] = None
    total_TTC: Optional[float] = None

    avertissements: List[str] = []