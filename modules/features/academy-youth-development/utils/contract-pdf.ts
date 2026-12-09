/**
 * Minimal single-page PDF generator for contract documents
 * sent to the e-signature provider. Produces a valid PDF 1.4
 * with the contract title and terms as text lines.
 */
function pdfEscape(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

export function buildContractPdf(input: {
  title: string;
  terms?: string | null;
  agreementId: string;
}): Buffer {
  const lines: string[] = [
    "Academy Player Contract",
    "",
    `Agreement: ${input.agreementId}`,
    `Title: ${input.title}`,
    "",
    "Terms:",
    ...(input.terms ?? "").split("\n").slice(0, 40),
  ];

  const content = lines
    .map(
      (line, i) =>
        `BT /F1 11 Tf 50 ${780 - i * 16} Td (${pdfEscape(line)}) Tj ET`,
    )
    .join("\n");

  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] " +
      "/Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((obj, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (const off of offsets) {
    pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
  }
  pdf +=
    `trailer\n<< /Size ${objects.length + 1} ` +
    `/Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return Buffer.from(pdf, "latin1");
}
