import FreeBrowse from "../FreeBrowse";

/** Activity Center: all free since 12/21 (owner: "no printables for sale").
 * The old bundle shop is in git history. */
export default function ActivityCenter() {
  return <FreeBrowse sections={["activities", "cursive"]} title="Activity Center, all free"
    intro="Brain games, puzzles and mazes, word fun, early learning, seasonal fun and cursive practice. Enter your email and we'll send you a download link, free."/>;
}
