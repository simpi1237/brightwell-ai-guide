/** Builds a small one-page PDF so demo reports can really be viewed and downloaded. */
export function samplePdf(title: string, lines: string[]): Blob {
  const escape = (text: string) => text.replace(/[\\()]/g, "\\$&").replace(/[^\x20-\x7e]/g, "-");
  const text = [
    "BT /F2 20 Tf 56 770 Td 0.05 0.39 0.47 rg (Healthcare AI+) Tj ET",
    `BT /F2 15 Tf 56 730 Td 0.08 0.16 0.22 rg (${escape(title)}) Tj ET`,
    ...lines.map(
      (line, i) => `BT /F1 11 Tf 56 ${698 - i * 20} Td 0.2 0.28 0.35 rg (${escape(line)}) Tj ET`,
    ),
    "BT /F1 9 Tf 56 48 Td 0.45 g (Sample document for demonstration. Not a real medical record.) Tj ET",
  ].join("\n");

  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>",
    `<< /Length ${text.length} >>\nstream\n${text}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
  ];

  let body = "%PDF-1.4\n";
  const offsets = objects.map((object, i) => {
    const offset = body.length;
    body += `${i + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  body += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([body], { type: "application/pdf" });
}
