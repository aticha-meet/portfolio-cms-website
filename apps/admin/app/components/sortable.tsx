import {
  DndContext,
  closestCenter,
  useSensor,
  useSensors,
  PointerSensor,
  KeyboardSensor,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  arrayMove,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import type { ReactNode } from "react";
function Row({ id, children }: { id: string; children: ReactNode }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      className="sortable"
      style={{
        position: "relative",
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 2 : undefined,
      }}
    >
      <button
        {...attributes}
        {...listeners}
        aria-label="ลากเพื่อเรียงลำดับ"
        className="bare grip"
      >
        <GripVertical size={19} />
      </button>
      {children}
    </div>
  );
}
export function Sortable<T>({
  items,
  identify,
  change,
  render,
  className = "",
}: {
  items: T[];
  identify: (item: T, i: number) => string;
  change: (rows: T[]) => void;
  render: (item: T, i: number) => ReactNode;
  className?: string;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const ids = items.map(identify);
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={({ active, over }) => {
        if (over && active.id !== over.id)
          change(
            arrayMove(
              items,
              ids.indexOf(String(active.id)),
              ids.indexOf(String(over.id)),
            ),
          );
      }}
    >
      <SortableContext items={ids}>
        <div className={className}>
          {items.map((item, i) => (
            <Row key={ids[i]} id={ids[i]}>
              {render(item, i)}
            </Row>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
