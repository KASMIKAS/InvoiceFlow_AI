import fitz
from llm_extraction import extract_invoice_data


def extract_text_from_pdf(pdf_path: str) -> str:


    doc = fitz.open(pdf_path)

    output = []

    for page_num, page in enumerate(doc, start=1):

        output.append(f"===== Page {page_num} =====\n\n")

        # Récupération des mots avec leurs coordonnées
        words = page.get_text("words")

        # Trier par position verticale puis horizontale
        words.sort(key=lambda w: (w[1], w[0]))

        lines = []

        current_line = []
        current_y = None

        # Regrouper les mots appartenant à une même ligne
        for word in words:

            x0, y0, x1, y1, text, *_ = word

            if current_y is None:
                current_y = y0

            if abs(y0 - current_y) < 6:
                current_line.append((x0, text))
            else:
                lines.append(current_line)
                current_line = [(x0, text)]
                current_y = y0

        if current_line:
            lines.append(current_line)

        # Reconstruction de chaque ligne
        for line in lines:

            line.sort(key=lambda x: x[0])

            reconstructed = ""
            previous_x = 0

            for x, text in line:

                spaces = int((x - previous_x) / 4)

                reconstructed += " " * max(spaces, 1)
                reconstructed += text

                previous_x = x + len(text) * 4

            output.append(reconstructed + "\n")

        output.append("\n")

    doc.close()

    return "".join(output)


#if __name__ == "__main__":

 #   pdf_path = r"C:\Users\KASMI\Downloads\test_technique_JUWA\factures\facture_3_scan_2009.pdf"

   # text = extract_text_from_pdf(pdf_path)

 #   #print(text)

 #   invoice = extract_invoice_data(text)

 #   invoice_json = invoice.model_dump_json(indent=4)

 #   print(invoice_json)
