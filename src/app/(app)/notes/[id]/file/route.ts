import { NextResponse, type NextRequest } from "next/server";
import { canPreview } from "@/lib/files";
import { createClient } from "@/lib/supabase/server";

/** Sends the student to a link that opens the file and stops working after a minute. */
export async function GET(request: NextRequest, { params }: RouteContext<"/notes/[id]/file">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: note } = await supabase.from("notes").select("file_path, file_name").eq("id", id).maybeSingle();
  if (!note) return NextResponse.redirect(new URL(`/notes/${id}`, request.url));

  const preview = request.nextUrl.searchParams.has("preview") && canPreview(note.file_name);
  const { data, error } = await supabase.storage
    .from("notes").createSignedUrl(note.file_path, 60, preview ? undefined : { download: note.file_name });
  if (error) return new NextResponse("The file could not be opened. Try again.", { status: 502 });
  if (!preview) await supabase.rpc("record_download", { note_id: id });
  return NextResponse.redirect(data.signedUrl, { headers: { "Cache-Control": "no-store" } });
}
