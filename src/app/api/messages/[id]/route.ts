import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { isAdminAuthenticated, typeormRequest } from "@/lib/typeorm";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const token = (await cookies()).get("buildvision_session")?.value;
  if (!(await isAdminAuthenticated(token)))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id))
    return NextResponse.json({ error: "Invalid message ID" }, { status: 400 });

  try {
    const rows = await typeormRequest<Record<string, unknown>[]>("messages", {
      method: "DELETE",
      query: `?id=eq.${encodeURIComponent(id)}`,
    });
    if (!rows.length)
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Could not delete message",
      },
      { status: 503 },
    );
  }
}
