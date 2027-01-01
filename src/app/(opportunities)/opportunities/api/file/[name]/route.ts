import { Refused } from "../../../../../(zetamath)/zetamath/_server/db";
import { ownerFile } from "../../../../../_owner/server";

/* The private PDFs on the overview, for the owner alone. */

const FILES = new Set(["resume.pdf", "transcript.pdf"]);

export async function GET(request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const no = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });
  if (!FILES.has(name)) return no(404);
  try {
    const file = await ownerFile(name);
    if (!file) return no(404);
    const download = new URL(request.url).searchParams.has("download");
    return new Response(new Uint8Array(file.bytes), {
      headers: {
        "Content-Type": file.type,
        "Content-Length": String(file.bytes.length),
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="BrendanLo_${name}"`,
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch (e) {
    if (e instanceof Refused) return no(403);
    console.error("owner file:", e);
    return no(503);
  }
}
