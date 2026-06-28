// Root URL is redirected to /login by `src/proxy.ts`. Fallback if proxy is bypassed.
import { redirect } from "next/navigation";

export default function RootPage() {
  redirect("/login");
}
