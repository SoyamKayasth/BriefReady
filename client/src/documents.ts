import { copies, groups, line, type Base } from "shared";
import normal from "@expo-google-fonts/noto-sans-devanagari/400Regular/NotoSansDevanagari_400Regular.ttf?url";
import bold from "@expo-google-fonts/noto-sans-devanagari/700Bold/NotoSansDevanagari_700Bold.ttf?url";

function sections(d: Base) {
  const { checklist, questions } = copies(d);
  const items = groups(d).map(([title, rows]) => ({
    title,
    lines: rows.map(line),
  }));
  if (checklist)
    items.push({ title: "Checklist", lines: checklist.split("\n") });
  if (questions)
    items.push({ title: "Questions", lines: questions.split("\n") });
  return items;
}
type Sections = ReturnType<typeof sections>;
async function font(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw Error("Font unavailable");
  const blob = await res.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.readAsDataURL(blob);
  });
}
async function pdf(items: Sections) {
  const [{ default: make }, regular, heavy] = await Promise.all([
    import("pdfmake/build/pdfmake"),
    font(normal),
    font(bold),
  ]);
  const file = make.createPdf(
    {
      pageSize: "A4",
      pageMargins: [48, 50, 48, 50],
      defaultStyle: {
        font: "Noto",
        fontSize: 11,
        color: "#172f36",
        lineHeight: 1.22,
      },
      content: [
        { text: "Project brief", fontSize: 24, bold: true },
        ...items.flatMap(({ title, lines }) => [
          {
            text: title,
            bold: true,
            fontSize: 15,
            color: "#007568",
            marginTop: 14,
            marginBottom: 5,
          },
          ...lines.map((text) => ({ text, marginBottom: 4 })),
        ]),
      ],
      footer: (n, total) => ({
        text: "BriefReady   /   " + n + " of " + total,
        alignment: "right",
        fontSize: 9,
        marginRight: 48,
      }),
    },
    undefined,
    { Noto: { normal: "n.ttf", bold: "b.ttf" } },
    { "n.ttf": regular, "b.ttf": heavy },
  );
  return new Promise<Blob>((resolve, reject) => {
    const timer = setTimeout(() => reject(Error("PDF timed out")), 30000);
    file.getBlob((blob) => {
      clearTimeout(timer);
      resolve(blob);
    });
  });
}
async function word(items: Sections) {
  const { Document, Packer, Paragraph, TextRun, HeadingLevel } =
    await import("docx");
  return Packer.toBlob(
    new Document({
      creator: "BriefReady",
      sections: [
        {
          children: [
            new Paragraph({
              text: "Project brief",
              heading: HeadingLevel.TITLE,
            }),
            ...items.flatMap(({ title, lines }) => [
              new Paragraph({
                text: title,
                heading: HeadingLevel.HEADING_1,
                keepNext: true,
              }),
              ...lines.flatMap((text) =>
                text
                  .split(/\r?\n/)
                  .map(
                    (t) =>
                      new Paragraph({
                        children: [new TextRun({ text: t, color: "172F36" })],
                        spacing: { after: 110 },
                      }),
                  ),
              ),
            ]),
          ],
        },
      ],
    }),
  );
}
export async function downloadBrief(d: Base, format: "pdf" | "docx") {
  const items = sections(d);
  if (!items.length) throw Error("Empty brief");
  const file = await (format === "pdf" ? pdf(items) : word(items));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = "BriefReady." + format;
  try {
    a.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
}
