import { Action, ActionPanel, Icon, Widget } from "@raycast/api";
import { usePinnedObjects } from "../use-pins";
import { useCachedState } from "@raycast/utils";
import { pinIndex } from "../pins";
import { CardItem, openView, useCardPreviews } from "./shared";

export default function TopOfMindWidget() {
  const { scope, objects, isLoading, error, refresh } = usePinnedObjects(true);
  const [selectedId, setSelectedId] = useCachedState<string>(`top-of-mind-selection-${scope}`, "");
  const index = pinIndex(objects, selectedId);
  const item = objects[index];
  const { previews, loadingPreviews } = useCardPreviews(scope, item ? [item] : []);

  function move(direction: 1 | -1) {
    const next = objects[pinIndex(objects, selectedId, direction)];
    if (next) setSelectedId(next.id);
  }

  return (
    <Widget.List
      layout="tiles"
      isLoading={isLoading || loadingPreviews}
      actions={
        <ActionPanel>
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
      {item && (
        <CardItem
          item={item}
          preview={previews[item.id]}
          position={objects.length > 1 ? `${index + 1} / ${objects.length}` : undefined}
        />
      )}
    </Widget.List>
  );
}
