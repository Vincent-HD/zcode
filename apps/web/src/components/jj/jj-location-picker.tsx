import type { JjLocation } from "@t3tools/contracts";
import { useGT } from "gt-react";
import { GitBranch } from "lucide-react";
import { useState } from "react";
import { Button } from "~/components/ui/button";
import {
  Combobox,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxPopup,
  ComboboxSearchInput,
  ComboboxTrigger,
} from "~/components/ui/combobox";

const TRUNK = "trunk()";

/** Where the working copy is, and a search over trunk and local bookmarks to start work on one. */
export const JjLocationPicker = (props: {
  location: JjLocation | undefined;
  bookmarkNames: ReadonlyArray<string>;
  disabled: boolean;
  onSwitch: (bookmark: string | undefined) => void;
}) => {
  const gt = useGT();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const location = props.location;
  const base = location?.bookmark ?? (location?.trunk ? "trunk" : "@");
  const items = [TRUNK, ...props.bookmarkNames.filter((name) => !name.includes("@"))];
  const needle = query.trim().toLowerCase();
  const filtered = items.filter((item) => item.toLowerCase().includes(needle)).slice(0, 200);
  return (
    <Combobox
      items={items}
      filteredItems={filtered}
      autoHighlight
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
      value={null}
      onValueChange={(item) => {
        if (typeof item !== "string") return;
        setOpen(false);
        setQuery("");
        props.onSwitch(item === TRUNK ? undefined : item);
      }}
    >
      <ComboboxTrigger
        render={
          <Button
            variant="ghost"
            size="xs"
            className="min-w-0 max-w-full"
            aria-label={gt`Working copy is on ${{ base }}. Switch to another bookmark`}
            disabled={props.disabled}
          />
        }
      >
        <GitBranch />
        <span className="truncate font-mono">{base}</span>
        {location && location.ahead > 0 && (
          <span className="shrink-0 text-muted-foreground">+{location.ahead}</span>
        )}
      </ComboboxTrigger>
      <ComboboxPopup align="start" className="w-[min(20rem,var(--available-width))]">
        <ComboboxSearchInput
          aria-label={gt`Search bookmarks`}
          placeholder={gt`Switch to a bookmark or trunk…`}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <ComboboxEmpty>{gt`No matching bookmarks.`}</ComboboxEmpty>
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} hideIndicator value={item}>
              <span className="min-w-0 flex-1 truncate font-mono text-xs">{item}</span>
              {item === location?.bookmark && location.ahead === 0 && (
                <span className="shrink-0 text-muted-foreground text-xs">
                  {gt({ context: "jj bookmark badge, the working copy sits on it" })`current`}
                </span>
              )}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxPopup>
    </Combobox>
  );
};
