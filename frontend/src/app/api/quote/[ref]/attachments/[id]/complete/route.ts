import type { NextRequest } from "next/server";

import { proxyUpload } from "@/lib/uploadProxy";

export async function POST(req: NextRequest, { params }: { params: Promise<{ ref: string; id: string }> }) {
  const { ref, id } = await params;
  return proxyUpload(req, ref, id);
}
