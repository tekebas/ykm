import type { NextRequest } from "next/server";

import { proxyUpload } from "@/lib/uploadProxy";

export async function POST(req: NextRequest, { params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  return proxyUpload(req, ref);
}
