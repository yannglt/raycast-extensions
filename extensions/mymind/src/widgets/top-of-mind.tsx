import { useEffect, useState } from "react";
import { Action, ActionPanel, Icon, Widget } from "@raycast/api";
import { usePinnedObjects } from "../use-pins";
import { useCachedState } from "@raycast/utils";
import { pinIndex } from "../pins";
import { CardActions, cardPresentation, openView, useCardPreviews } from "./shared";

export default function TopOfMindWidget() {
  const { scope, objects, isLoading, error, refresh } = usePinnedObjects(true);
  const [selectedId, setSelectedId] = useCachedState<string>(`top-of-mind-selection-${scope}`, "");
  const index = pinIndex(objects, selectedId);
  const item = objects[index];
  const { previews, loadingPreviews } = useCardPreviews(scope, item ? [item] : []);

  const card = item && cardPresentation(item, previews[item.id]);
  const [playing, setPlaying] = useState(false);
  const busy = isLoading || loadingPreviews;
  const nextId = objects.length > 1 ? objects[(index + 1) % objects.length].id : undefined;

  useEffect(() => {
    if (!playing || busy) return;
    if (!nextId) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setSelectedId(nextId), 15000);
    return () => clearTimeout(timer);
  }, [playing, busy, nextId, setSelectedId]);

  function move(direction: 1 | -1) {
    const next = objects[pinIndex(objects, selectedId, direction)];
    if (next) setSelectedId(next.id);
  }

  return (
    <Widget.Media
      media={
        card
          ? {
              title: card.title,
              artist: objects.length > 1 ? `${index + 1} / ${objects.length} · Top of Mind` : "Top of Mind",
              artwork: card.artwork,
              position: 0,
              observedAt: Date.now(),
              isPlaying: playing,
            }
          : undefined
      }
      isLoading={busy}
      onTogglePlayback={nextId ? () => setPlaying((value) => !value) : undefined}
      actions={
        <ActionPanel>
          {item && <CardActions item={item} />}
          {objects.length > 1 && (
            <>
              <Action
                title="Next Card"
                icon={Icon.ArrowRight}
                shortcut={{ macOS: { modifiers: ["cmd"], key: "]" }, Windows: { modifiers: ["ctrl"], key: "]" } }}
                onAction={() => move(1)}
              />
              <Action
                title="Previous Card"
                icon={Icon.ArrowLeft}
                shortcut={{ macOS: { modifiers: ["cmd"], key: "[" }, Windows: { modifiers: ["ctrl"], key: "[" } }}
                onAction={() => move(-1)}
              />
            </>
          )}
          <Action title="Show Top of Mind" icon={Icon.Pin} onAction={() => openView("top-of-mind")} />
          <Action title="Refresh Pins" icon={Icon.ArrowClockwise} onAction={refresh} />
        </ActionPanel>
      }
    >
      <Widget.EmptyState
        title={error ? "Couldn't load pins" : "No pinned cards"}
        subtitle={error ? "Refresh to try again" : "Add an item to Top of Mind"}
      />
    </Widget.Media>
  );
}
