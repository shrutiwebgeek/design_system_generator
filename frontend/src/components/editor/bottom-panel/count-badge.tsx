import { panelCount } from "@/styles/editor.styles";

/**
 * How many rows a panel holds, beside its title ("HISTORY 3"). Hidden at 0, as
 * VS Code hides an empty badge. Screen readers hear "History, 3 changes".
 */
export function CountBadge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <>
      <span aria-hidden="true" className={panelCount}>
        {count}
      </span>
      <span className="sr-only">
        , {count} {count === 1 ? "change" : "changes"}
      </span>
    </>
  );
}
