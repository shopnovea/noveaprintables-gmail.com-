import { redirect } from "next/navigation";

/** Printables are all free since 12/21 (owner), so there are no prices to show.
 * The old pricing page is in git history. */
export default function Pricing() { redirect("/free-coloring-pages"); }
