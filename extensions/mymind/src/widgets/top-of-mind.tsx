import { Action, ActionPanel, Icon, Widget } from "@raycast/api";
import { usePinnedObjects } from "../use-pins";
import { useCachedState } from "@raycast/utils";
import { pinPage } from "../pins";
import { CardItem, openView, useCardPreviews } from "./shared";

export default function TopOfMindWidget() {
  const { scope, objects, isLoading, error, refresh } = usePinnedObjects(true);
  const [selectedId, setSelectedId] = useCachedState<string>(`top-of-mind-selection-${scope}`, "");
  const pins = pinPage(objects, selectedId);
  const { previews, loadingPreviews } = useCardPreviews(scope, pins);

  function move(direction: 1 | -1) {
    const [first] = pinPage(objects, selectedId, direction);
    if (first) setSelectedId(first.id);
  }

  return (
    <Widget.List
      layout="rows"
      isLoading={isLoading || loadingPreviews}
      actions={
        <ActionPanel>
          <Action title="Show Top of Mind" icon={Icon.Pin} onAction={() => openView("top-of-mind")} />
          {objects.length > pins.length && (
            <>
              <Action
                title="Next Page"
                icon={Icon.ArrowRight}
                shortcut={{ macOS: { modifiers: ["cmd"], key: "]" }, Windows: { modifiers: ["ctrl"], key: "]" } }}
                onAction={() => move(1)}
              />
              <Action
                title="Previous Page"
                icon={Icon.ArrowLeft}
                shortcut={{ macOS: { modifiers: ["cmd"], key: "[" }, Windows: { modifiers: ["ctrl"], key: "[" } }}
                onAction={() => move(-1)}
              />
            </>
          )}
          <Action title="Refresh Pins" icon={Icon.ArrowClockwise} onAction={refresh} />
        </ActionPanel>
      }
    >
      <Widget.EmptyState
        title={error ? "Couldn't load pins" : "No pinned cards"}
        subtitle={error ? "Refresh to try again" : "Add an item to Top of Mind"}
      />
      {pins.map((item) => (
        <CardItem key={item.id} item={item} preview={previews[item.id]} />
      ))}
    </Widget.List>
  );
}
