import { redirect } from "next/navigation";

// The About content is now the home page; keep old /about links working.
export default function AboutRedirect() {
  redirect("/");
}
