import { Action, ActionPanel, Icon, Widget } from "@raycast/api";
import { usePinnedObjects } from "../use-pins";
import { CardItem, openView } from "./shared";

export default function TopOfMindWidget() {
  const { objects, isLoading, error, refresh } = usePinnedObjects(true);
  return (
    <Widget.List
      layout="rows"
      isLoading={isLoading}
      actions={
        <ActionPanel>
          <Action title="Show Top of Mind" icon={Icon.Pin} onAction={() => openView("top-of-mind")} />
          <Action title="Refresh Pins" icon={Icon.ArrowClockwise} onAction={refresh} />
        </ActionPanel>
      }
    >
      <Widget.EmptyState
        title={error ? "Couldn't load pins" : "No pinned cards"}
        subtitle={error ? "Refresh to try again" : "Add an item to Top of Mind"}
      />
      {objects.slice(0, 12).map((item) => (
        <CardItem key={item.id} item={item} />
      ))}
    </Widget.List>
  );
}
