import { useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { useSortable, SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowUpRight,
  Columns3,
  GripVertical,
  LayoutList,
  MapPin,
  NotebookPen,
  Trash2,
} from "lucide-react";
import { useStore } from "../lib/store";
import { useToast } from "../lib/toast";
import { STAGES, STAGE_META, relativeDay, type Application, type Stage } from "../lib/applications";
import type { RouteId } from "../lib/nav";
import { cn } from "../lib/cn";
import { m } from "../lib/motion";
import { Button, IconButton } from "../components/ui/Button";
import { CompanyMark, EmptyState, PageHeader, Segmented } from "../components/ui/Layout";
import { ScorePill } from "../components/ui/DataViz";
import { Sheet } from "../components/ui/Overlays";
import { JobDetail } from "../components/JobDetail";

type View = "board" | "list";

export function TrackerPage({ onNavigate }: { onNavigate: (route: RouteId) => void }) {
  const { applications, moveApplication, removeApplication, updateApplication } = useStore();
  const toast = useToast();

  const [view, setView] = useState<View>("board");
  const [dragging, setDragging] = useState<Application | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [notesId, setNotesId] = useState<string | null>(null);

  const sensors = useSensors(
    // A small distance threshold keeps taps on the panel from starting a drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );

  const byStage = useMemo(
    () =>
      Object.fromEntries(
        STAGES.map((stage) => [stage, applications.filter((item) => item.stage === stage)]),
      ) as Record<Stage, Application[]>,
    [applications],
  );

  const opened = applications.find((item) => item.id === openId) ?? null;
  const noting = applications.find((item) => item.id === notesId) ?? null;

  const onDragStart = (event: DragStartEvent) => {
    setDragging(applications.find((item) => item.id === event.active.id) ?? null);
  };

  const onDragEnd = (event: DragEndEvent) => {
    setDragging(null);
    const { active, over } = event;
    if (!over) return;

    const target = (over.data.current?.stage ?? over.id) as Stage;
    if (!STAGES.includes(target)) return;

    const application = applications.find((item) => item.id === active.id);
    if (!application || application.stage === target) return;

    moveApplication(String(active.id), target);
    toast.info(`Moved to ${STAGE_META[target].label}`, application.job.title);
  };

  if (!applications.length) {
    return (
      <div className="pb-4">
        <PageHeader
          title="Tracker"
          description="Roles you save move through this board: shortlisted, applied, interviewing, offer"
        />
        <div className="mt-6 border-t border-line/12">
          <EmptyState
            title="Nothing tracked yet"
            description="Save a role from search and it lands in Shortlisted. Drag it across as the application moves"
            action={
              <Button variant="primary" onClick={() => onNavigate("roles")}>
                Find roles
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="pb-4">
      <PageHeader
        title="Tracker"
        description="Drag a panel to move it between stages. Everything is stored in this browser."
        actions={
          <Segmented<View>
            value={view}
            onChange={setView}
            options={[
              { value: "board", label: "Board", icon: <Columns3 size={16} /> },
              { value: "list", label: "List", icon: <LayoutList size={16} /> },
            ]}
          />
        }
      />

      <div className="mt-6">
        {view === "board" ? (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
          >
            <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-3 scrollbar-slim sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
              {STAGES.map((stage) => (
                <Column
                  key={stage}
                  stage={stage}
                  items={byStage[stage]}
                  onOpen={setOpenId}
                  onNotes={setNotesId}
                  onRemove={(id, title) => {
                    removeApplication(id);
                    toast.info("Removed from tracker", title);
                  }}
                />
              ))}
            </div>

            <DragOverlay>
              {dragging && (
                <div className="w-[17rem] rotate-2 opacity-95">
                  <ApplicationCard application={dragging} dragging />
                </div>
              )}
            </DragOverlay>
          </DndContext>
        ) : (
          <div className="divide-hairline border-t border-line/12">
            {applications.map((application) => (
              <ListRow
                key={application.id}
                application={application}
                onOpen={() => setOpenId(application.id)}
                onNotes={() => setNotesId(application.id)}
                onStage={(stage) => moveApplication(application.id, stage)}
                onRemove={() => {
                  removeApplication(application.id);
                  toast.info("Removed from tracker", application.job.title);
                }}
              />
            ))}
          </div>
        )}
      </div>

      <Sheet open={Boolean(opened)} onOpenChange={(open) => !open && setOpenId(null)} label="Role details">
        {opened && <JobDetail job={opened.job} onClose={() => setOpenId(null)} />}
      </Sheet>

      <Sheet open={Boolean(noting)} onOpenChange={(open) => !open && setNotesId(null)} label="Notes" side="bottom">
        {noting && (
          <div className="p-5">
            <h2 className="text-md font-medium">{noting.job.title}</h2>
            <p className="mt-0.5 text-sm text-fg-2">{noting.job.company}</p>
            <label htmlFor="app-notes" className="label mt-5">
              Your notes
            </label>
            <textarea
              id="app-notes"
              rows={6}
              value={noting.notes}
              onChange={(event) => updateApplication(noting.id, { notes: event.target.value })}
              placeholder="Referral contact, deadline, questions to ask, where it stands"
              className="field resize-none py-2.5"
            />
            <div className="mt-4 flex justify-end">
              <Button variant="primary" onClick={() => setNotesId(null)}>
                Done
              </Button>
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}

function Column({
  stage,
  items,
  onOpen,
  onNotes,
  onRemove,
}: {
  stage: Stage;
  items: Application[];
  onOpen: (id: string) => void;
  onNotes: (id: string) => void;
  onRemove: (id: string, title: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage, data: { stage } });
  const meta = STAGE_META[stage];

  return (
    <div
      ref={setNodeRef}
      className={cn("flex w-[17.5rem] shrink-0 flex-col rounded-xl border bg-surface-2/50 transition-colors duration-200",
        isOver ? "border-accent/50 bg-accent/5" : "border-line/12",
      )}
    >
      <div className="flex items-center gap-2 border-b border-line/12 px-3.5 py-3">
        <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
        <h2 className="text-sm font-medium">{meta.label}</h2>
        <span className="tnum ml-auto rounded-md bg-surface-3 px-1.5 py-0.5 text-xs font-medium text-fg-3">
          {items.length}
        </span>
      </div>

      <SortableContext items={items.map((item) => item.id)} strategy={verticalListSortingStrategy}>
        <div className="flex min-h-[7rem] flex-1 flex-col gap-2 p-2.5">
          {items.map((application) => (
            <SortableCard
              key={application.id}
              application={application}
              onOpen={() => onOpen(application.id)}
              onNotes={() => onNotes(application.id)}
              onRemove={() => onRemove(application.id, application.job.title)}
            />
          ))}
          {!items.length && (
            <p className="px-2 py-6 text-center text-xs text-fg-3">Drag a panel here</p>
          )}
        </div>
      </SortableContext>
    </div>
  );
}

function SortableCard({
  application,
  onOpen,
  onNotes,
  onRemove,
}: {
  application: Application;
  onOpen: () => void;
  onNotes: () => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: application.id,
    data: { stage: application.stage },
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(isDragging && "opacity-40")}
    >
      <ApplicationCard
        application={application}
        onOpen={onOpen}
        onNotes={onNotes}
        onRemove={onRemove}
        handleProps={{ ...attributes, ...listeners }}
      />
    </div>
  );
}

function ApplicationCard({
  application,
  onOpen,
  onNotes,
  onRemove,
  handleProps,
  dragging,
}: {
  application: Application;
  onOpen?: () => void;
  onNotes?: () => void;
  onRemove?: () => void;
  handleProps?: Record<string, unknown>;
  dragging?: boolean;
}) {
  const { job, deepScore, notes, updatedAt } = application;

  return (
    <m.div layout={!dragging} className="panel group p-3 transition-shadow hover:">
      <div className="flex items-start gap-2.5">
        <button
          type="button"
          className="-ml-1 mt-0.5 cursor-grab touch-none rounded p-1 text-fg-3 opacity-60 transition hover:text-fg active:cursor-grabbing [@media(pointer:coarse)]:p-2"
          aria-label="Drag to another stage"
          {...handleProps}
        >
          <GripVertical size={16} />
        </button>

        <CompanyMark name={job.company} size={30} />

        <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
          <p className="line-clamp-2 text-sm font-medium leading-snug">{job.title}</p>
          <p className="mt-0.5 truncate text-xs text-fg-3">{job.company}</p>
        </button>

        {deepScore !== undefined && <ScorePill score={deepScore} className="shrink-0" />}
      </div>

      <div className="mt-2.5 flex items-center gap-2 text-xs text-fg-3">
        <span className="inline-flex min-w-0 items-center gap-1">
          <MapPin size={10} />
          <span className="truncate">{job.location}</span>
        </span>
        <span className="ml-auto shrink-0">{relativeDay(updatedAt)}</span>
      </div>

      {notes && (
        <p className="mt-2 line-clamp-2 rounded-md bg-surface-2 px-2 py-1.5 text-xs leading-relaxed text-fg-2">
          {notes}
        </p>
      )}

      {!dragging && (
        <div className="mt-2.5 flex items-center gap-0.5 border-t border-line/12 pt-2">
          <button
            type="button"
            onClick={onNotes}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-fg-3 transition hover:bg-surface-3 hover:text-fg [@media(pointer:coarse)]:min-h-[2rem] [@media(pointer:coarse)]:px-2.5"
          >
            <NotebookPen size={11} />
            {notes ? "Edit note" : "Note"}
          </button>
          {job.apply_url && (
            <a
              href={job.apply_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-fg-3 transition hover:bg-surface-3 hover:text-accent [@media(pointer:coarse)]:min-h-[2rem] [@media(pointer:coarse)]:px-2.5"
            >
              <ArrowUpRight size={11} />
              Apply
            </a>
          )}
          <button
            type="button"
            onClick={onRemove}
            className="ml-auto rounded-md p-1 text-fg-3 transition hover:bg-negative/10 hover:text-negative [@media(pointer:coarse)]:p-2"
            aria-label={`Remove ${job.title}`}
          >
            <Trash2 size={11} />
          </button>
        </div>
      )}
    </m.div>
  );
}

function ListRow({
  application,
  onOpen,
  onNotes,
  onStage,
  onRemove,
}: {
  application: Application;
  onOpen: () => void;
  onNotes: () => void;
  onStage: (stage: Stage) => void;
  onRemove: () => void;
}) {
  const { job, stage, deepScore, updatedAt } = application;

  return (
    <div className="flex items-center gap-3.5 px-4 py-3.5">
      <CompanyMark name={job.company} size={36} />

      <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
        <p className="truncate text-base font-medium">{job.title}</p>
        <p className="mt-0.5 truncate text-xs text-fg-3">
          {job.company} · {job.location} · {relativeDay(updatedAt)}
        </p>
      </button>

      {deepScore !== undefined && <ScorePill score={deepScore} className="hidden shrink-0 sm:inline-flex" />}

      <select
        value={stage}
        onChange={(event) => onStage(event.target.value as Stage)}
        className="field w-[8.5rem] shrink-0 py-1.5 text-xs"
        aria-label={`Stage for ${job.title}`}
      >
        {STAGES.map((item) => (
          <option key={item} value={item}>
            {STAGE_META[item].label}
          </option>
        ))}
      </select>

      <IconButton label="Notes" icon={<NotebookPen size={16} />} onClick={onNotes} className="hidden sm:inline-grid" />
      <IconButton
        label={`Remove ${job.title}`}
        icon={<Trash2 size={16} />}
        onClick={onRemove}
        className="hover:text-negative"
      />
    </div>
  );
}
