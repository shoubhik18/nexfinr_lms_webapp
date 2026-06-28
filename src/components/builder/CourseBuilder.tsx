'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FiArrowDown,
  FiArrowUp,
  FiEdit2,
  FiPlus,
  FiTrash2,
} from 'react-icons/fi';

import {
  apiDelete,
  apiGet,
  apiPost,
  apiPut,
} from '@/lib/apiClient';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { getApiErrorMessage } from '@/lib/errors';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Input } from '@/components/ui/Input';
import { Spinner } from '@/components/ui/Spinner';
import { VimeoPlayer } from '@/components/courses/VimeoPlayer';
import type { Assignment, Course, CourseModule, Lesson } from '@/types';
import { ModuleItem } from './ModuleItem';
import { LessonItem } from './LessonItem';
import { AssignmentDrawer } from './AssignmentDrawer';

export interface CourseBuilderProps {
  courseId: string;
  courseType: 'recorded' | 'ongoing';
}

interface PendingDelete {
  kind: 'module' | 'lesson' | 'assignment';
  id: string;
  parentModuleId?: string;
  label: string;
}

// ---------------------------------------------------------------------------
// Module / lesson editor sub-components keyed on the entity id, so each new
// selection mounts fresh — no syncing useEffect required.
// ---------------------------------------------------------------------------

interface ModuleEditorProps {
  module: CourseModule;
  canDelete: boolean;
  onSave: (title: string) => Promise<void>;
  onDelete: () => void;
  saving: boolean;
}

function ModuleEditor({
  module,
  canDelete,
  onSave,
  onDelete,
  saving,
}: ModuleEditorProps) {
  const [title, setTitle] = useState(module.title);
  return (
    <div className="mx-auto max-w-xl space-y-5 p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Module details</h2>
        <div className="flex items-center gap-2">
          {canDelete ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={onDelete}
              className="!text-red-600 hover:!bg-red-50"
            >
              <FiTrash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          ) : null}
          <Button
            variant="primary"
            size="sm"
            loading={saving}
            onClick={() => onSave(title)}
          >
            Save
          </Button>
        </div>
      </div>
      <Input
        label="Module title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
    </div>
  );
}

interface LessonEditorProps {
  lesson: Lesson;
  module?: CourseModule | null;
  contextLabel?: string;
  courseType: 'recorded' | 'ongoing';
  canDelete: boolean;
  assignments: Assignment[];
  loadingAssignments: boolean;
  onSave: (data: {
    title: string;
    vimeoUrl: string;
    isPublished: boolean;
  }) => Promise<void>;
  onDelete: () => void;
  onAddAssignment: () => void;
  onEditAssignment: (assignment: Assignment) => void;
  onDeleteAssignment: (assignment: Assignment) => void;
  onMoveAssignment: (assignment: Assignment, dir: 'up' | 'down') => void;
  saving: boolean;
}

function LessonEditor({
  lesson,
  module,
  contextLabel,
  courseType,
  canDelete,
  assignments,
  loadingAssignments,
  onSave,
  onDelete,
  onAddAssignment,
  onEditAssignment,
  onDeleteAssignment,
  onMoveAssignment,
  saving,
}: LessonEditorProps) {
  const [title, setTitle] = useState(lesson.title);
  const [vimeoUrl, setVimeoUrl] = useState(lesson.vimeoUrl);
  const [published, setPublished] = useState(lesson.isPublished);
  const sectionLabel =
    contextLabel ?? module?.title ?? (courseType === 'ongoing' ? 'Videos' : '');

  return (
    <div className="mx-auto max-w-2xl space-y-5 p-6">
      <div className="flex items-center justify-between">
        <div>
          {sectionLabel ? (
            <p className="text-xs uppercase tracking-wide text-gray-500">
              {sectionLabel}
            </p>
          ) : null}
          <h2 className="text-lg font-semibold text-gray-900">
            {courseType === 'ongoing' ? 'Video details' : 'Lesson details'}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {canDelete ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={onDelete}
              className="!text-red-600 hover:!bg-red-50"
            >
              <FiTrash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          ) : null}
          <Button
            variant="primary"
            size="sm"
            loading={saving}
            onClick={() =>
              onSave({ title, vimeoUrl, isPublished: published })
            }
          >
            Save
          </Button>
        </div>
      </div>

      <Input
        label={courseType === 'ongoing' ? 'Video title' : 'Lesson title'}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <Input
        label="Vimeo URL"
        value={vimeoUrl}
        onChange={(e) => setVimeoUrl(e.target.value)}
        hint="Paste a full https://vimeo.com/<id> URL."
      />
      <VimeoPlayer url={vimeoUrl} title="Lesson preview" />

      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input
          type="checkbox"
          checked={published}
          onChange={(e) => setPublished(e.target.checked)}
          className="h-4 w-4 rounded border-gray-300 text-indigo-600"
        />
        Published
      </label>

      {courseType === 'recorded' ? (
      <div className="rounded-xl border border-gray-100 bg-gray-50/40 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-900">
            Assignments for this lesson
          </h3>
          <Button variant="primary" size="sm" onClick={onAddAssignment}>
            <FiPlus className="h-4 w-4" />
            Add Assignment
          </Button>
        </div>
        <div className="space-y-2">
          {loadingAssignments ? (
            <div className="flex items-center justify-center py-4">
              <Spinner size="sm" />
            </div>
          ) : assignments.length === 0 ? (
            <p className="text-xs text-gray-500">
              No assignments yet. Add one to create a quiz checkpoint.
            </p>
          ) : (
            assignments.map((a, i) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between rounded-md border border-gray-200 bg-white px-3 py-2"
                >
                  <button
                    type="button"
                    onClick={() => onEditAssignment(a)}
                    className="min-w-0 flex-1 text-left transition hover:opacity-80"
                  >
                    <p className="truncate text-sm font-medium text-gray-900">
                      {a.title}
                    </p>
                    {a.type === 'mcq' ? (
                      <p className="truncate text-xs text-gray-500">
                        {a.questions?.length ?? 0} question
                        {(a.questions?.length ?? 0) === 1 ? '' : 's'}
                      </p>
                    ) : a.description ? (
                      <p className="truncate text-xs text-gray-500">
                        {a.description}
                      </p>
                    ) : null}
                  </button>
                  <Badge
                    variant={
                      a.type === 'mcq'
                        ? 'indigo'
                        : a.type === 'text'
                          ? 'info'
                          : 'warning'
                    }
                    className="ml-2 shrink-0"
                  >
                    {a.type}
                  </Badge>
                  <div className="ml-2 flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEditAssignment(a)}
                      className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-indigo-600"
                      aria-label="Edit assignment"
                    >
                      <FiEdit2 className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveAssignment(a, 'up')}
                      disabled={i === 0}
                      className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-30"
                      aria-label="Move assignment up"
                    >
                      <FiArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveAssignment(a, 'down')}
                      disabled={i === assignments.length - 1}
                      className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-30"
                      aria-label="Move assignment down"
                    >
                      <FiArrowDown className="h-3 w-3" />
                    </button>
                    {canDelete ? (
                      <button
                        type="button"
                        onClick={() => onDeleteAssignment(a)}
                        className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-600"
                        aria-label="Delete assignment"
                      >
                        <FiTrash2 className="h-3 w-3" />
                      </button>
                    ) : null}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Course builder shell
// ---------------------------------------------------------------------------

export function CourseBuilder({ courseId, courseType }: CourseBuilderProps) {
  const { canDelete } = useAuth();
  const { showToast } = useToast();

  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(
    null,
  );
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);
  const [savingDetail, setSavingDetail] = useState(false);
  const [lessonAssignments, setLessonAssignments] = useState<Assignment[]>([]);
  const [loadingAssignments, setLoadingAssignments] = useState(false);

  const refresh = useCallback(
    async (signal?: AbortSignal) => {
      const res = await apiGet<Course>(`/courses/${courseId}`, { signal });
      if (signal?.aborted) return;
      if (res.success && res.data) setCourse(res.data);
    },
    [courseId],
  );

  const refreshAssignments = useCallback(
    async (lessonId: string, signal?: AbortSignal) => {
      const res = await apiGet<Assignment[]>(
        `/lessons/${lessonId}/assignments`,
        { signal },
      );
      if (signal?.aborted) return;
      if (res.success && res.data) setLessonAssignments(res.data);
    },
    [],
  );

  // Canonical fetch-on-mount (course detail).
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const controller = new AbortController();
    refresh(controller.signal)
      .catch(() => {
        if (!controller.signal.aborted)
          showToast('Failed to load course', 'error');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [refresh, showToast]);

  // Load assignments for the selected lesson (recorded courses only).
  useEffect(() => {
    if (!selectedLessonId || courseType === 'ongoing') {
      setLessonAssignments([]);
      return;
    }
    const controller = new AbortController();
    setLoadingAssignments(true);
    refreshAssignments(selectedLessonId, controller.signal)
      .catch(() => {
        /* swallow — toast not useful for transient lesson switches */
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingAssignments(false);
      });
    return () => controller.abort();
  }, [selectedLessonId, courseType, refreshAssignments]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const modules = useMemo<CourseModule[]>(
    () => course?.modules ?? [],
    [course],
  );

  const flatLessons = useMemo<Lesson[]>(
    () => course?.lessons ?? [],
    [course],
  );

  const isRecorded = courseType === 'recorded';
  const isOngoing = courseType === 'ongoing';

  const selectedModule = useMemo(
    () => modules.find((m) => m.id === selectedModuleId) ?? null,
    [modules, selectedModuleId],
  );

  const selectedLesson = useMemo<Lesson | null>(() => {
    if (isOngoing) {
      return flatLessons.find((l) => l.id === selectedLessonId) ?? null;
    }
    for (const m of modules) {
      const found = m.lessons?.find((l) => l.id === selectedLessonId);
      if (found) return found;
    }
    return null;
  }, [modules, flatLessons, selectedLessonId, isOngoing]);

  // ---- module actions -----------------------------------------------------

  async function addModule() {
    const orderIndex =
      Math.max(0, ...modules.map((m) => m.orderIndex)) + 1 || 0;
    try {
      const res = await apiPost<CourseModule>(
        `/courses/${courseId}/modules`,
        { title: 'New Module', orderIndex },
      );
      if (res.success && res.data) {
        showToast('Module created', 'success');
        await refresh();
        setSelectedModuleId(res.data.id);
        setSelectedLessonId(null);
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to create module'), 'error');
    }
  }

  async function reorderModules(moduleId: string, dir: 'up' | 'down') {
    const idx = modules.findIndex((m) => m.id === moduleId);
    const swapWith = dir === 'up' ? idx - 1 : idx + 1;
    if (idx === -1 || swapWith < 0 || swapWith >= modules.length) return;
    const a = modules[idx];
    const b = modules[swapWith];
    try {
      await apiPut(`/courses/${courseId}/modules/reorder`, [
        { id: a.id, orderIndex: b.orderIndex },
        { id: b.id, orderIndex: a.orderIndex },
      ]);
      await refresh();
    } catch {
      showToast('Failed to reorder', 'error');
    }
  }

  async function saveModule(title: string) {
    if (!selectedModule) return;
    setSavingDetail(true);
    try {
      await apiPut(`/courses/${courseId}/modules/${selectedModule.id}`, {
        title: title.trim() || 'Untitled module',
      });
      showToast('Module saved', 'success');
      await refresh();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to save'), 'error');
    } finally {
      setSavingDetail(false);
    }
  }

  async function addOngoingLesson() {
    const orderIndex =
      flatLessons.reduce((max, l) => Math.max(max, l.orderIndex), -1) + 1;
    try {
      const res = await apiPost<Lesson>(`/courses/${courseId}/lessons`, {
        title: 'New Video',
        vimeoUrl: 'https://vimeo.com/000000000',
        orderIndex,
        isPublished: true,
      });
      if (res.success && res.data) {
        showToast('Video created', 'success');
        await refresh();
        setSelectedLessonId(res.data.id);
        setSelectedModuleId(null);
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to create video'), 'error');
    }
  }

  async function reorderOngoingLessons(lesson: Lesson, dir: 'up' | 'down') {
    const idx = flatLessons.findIndex((l) => l.id === lesson.id);
    const swapWith = dir === 'up' ? idx - 1 : idx + 1;
    if (idx === -1 || swapWith < 0 || swapWith >= flatLessons.length) return;
    const a = flatLessons[idx];
    const b = flatLessons[swapWith];
    try {
      await apiPut(`/courses/${courseId}/lessons/reorder`, [
        { id: a.id, orderIndex: b.orderIndex },
        { id: b.id, orderIndex: a.orderIndex },
      ]);
      await refresh();
    } catch {
      showToast('Failed to reorder', 'error');
    }
  }

  // ---- lesson actions -----------------------------------------------------

  async function addLesson(moduleId: string) {
    const m = modules.find((x) => x.id === moduleId);
    const orderIndex =
      (m?.lessons?.reduce((max, l) => Math.max(max, l.orderIndex), -1) ?? -1) +
      1;
    try {
      const res = await apiPost<Lesson>(`/modules/${moduleId}/lessons`, {
        title: 'New Lesson',
        vimeoUrl: 'https://vimeo.com/000000000',
        orderIndex,
        isPublished: true,
      });
      if (res.success && res.data) {
        showToast('Lesson created', 'success');
        await refresh();
        setSelectedModuleId(moduleId);
        setSelectedLessonId(res.data.id);
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to create lesson'), 'error');
    }
  }

  async function reorderLessons(
    moduleId: string,
    lesson: Lesson,
    dir: 'up' | 'down',
  ) {
    const m = modules.find((x) => x.id === moduleId);
    if (!m?.lessons?.length) return;
    const idx = m.lessons.findIndex((l) => l.id === lesson.id);
    const swapWith = dir === 'up' ? idx - 1 : idx + 1;
    if (swapWith < 0 || swapWith >= m.lessons.length) return;
    const a = m.lessons[idx];
    const b = m.lessons[swapWith];
    try {
      await apiPut(`/modules/${moduleId}/lessons/reorder`, [
        { id: a.id, orderIndex: b.orderIndex },
        { id: b.id, orderIndex: a.orderIndex },
      ]);
      await refresh();
    } catch {
      showToast('Failed to reorder', 'error');
    }
  }

  async function saveLesson(data: {
    title: string;
    vimeoUrl: string;
    isPublished: boolean;
  }) {
    if (!selectedLesson) return;
    setSavingDetail(true);
    try {
      await apiPut(`/lessons/${selectedLesson.id}`, {
        title: data.title.trim() || 'Untitled lesson',
        vimeoUrl: data.vimeoUrl.trim(),
        isPublished: data.isPublished,
      });
      showToast(isOngoing ? 'Video saved' : 'Lesson saved', 'success');
      await refresh();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to save'), 'error');
    } finally {
      setSavingDetail(false);
    }
  }

  // ---- assignment actions -------------------------------------------------

  async function moveAssignment(assignment: Assignment, dir: 'up' | 'down') {
    const idx = lessonAssignments.findIndex((x) => x.id === assignment.id);
    const swapWith = dir === 'up' ? idx - 1 : idx + 1;
    if (swapWith < 0 || swapWith >= lessonAssignments.length) return;
    const a = lessonAssignments[idx];
    const b = lessonAssignments[swapWith];
    try {
      // The assignments router has no /reorder endpoint, so swap via two PUTs.
      await apiPut(`/assignments/${a.id}`, { orderIndex: b.orderIndex });
      await apiPut(`/assignments/${b.id}`, { orderIndex: a.orderIndex });
      if (selectedLessonId) await refreshAssignments(selectedLessonId);
    } catch {
      showToast('Failed to reorder assignments', 'error');
    }
  }

  // ---- delete flow --------------------------------------------------------

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      if (pendingDelete.kind === 'module') {
        await apiDelete(`/courses/${courseId}/modules/${pendingDelete.id}`);
        if (selectedModuleId === pendingDelete.id) {
          setSelectedModuleId(null);
          setSelectedLessonId(null);
        }
        await refresh();
      } else if (pendingDelete.kind === 'lesson') {
        await apiDelete(`/lessons/${pendingDelete.id}`);
        if (selectedLessonId === pendingDelete.id) {
          setSelectedLessonId(null);
        }
        await refresh();
      } else if (pendingDelete.kind === 'assignment') {
        await apiDelete(`/assignments/${pendingDelete.id}`);
        if (selectedLessonId) await refreshAssignments(selectedLessonId);
      }
      showToast(`${pendingDelete.kind} deleted`, 'success');
      setPendingDelete(null);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete'), 'error');
    } finally {
      setDeleting(false);
    }
  }

  // ---- render -------------------------------------------------------------

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="flex h-full">
      <aside className="flex w-72 flex-col border-r border-gray-200 bg-gray-50">
        <div className="border-b border-gray-200 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            {isOngoing ? 'Videos' : 'Course Content'}
          </p>
        </div>
        <div className="flex-1 space-y-2 overflow-y-auto p-3">
          {isRecorded ? (
            modules.length === 0 ? (
              <p className="px-2 py-6 text-center text-xs text-gray-500">
                No modules yet. Click &ldquo;Add Module&rdquo; to get started.
              </p>
            ) : (
              modules.map((m, i) => (
                <ModuleItem
                  key={m.id}
                  module={m}
                  isSelected={selectedModuleId === m.id && !selectedLessonId}
                  isFirst={i === 0}
                  isLast={i === modules.length - 1}
                  selectedLessonId={selectedLessonId}
                  courseType={courseType}
                  onSelectModule={() => {
                    setSelectedModuleId(m.id);
                    setSelectedLessonId(null);
                  }}
                  onSelectLesson={(lessonId) => {
                    setSelectedModuleId(m.id);
                    setSelectedLessonId(lessonId);
                  }}
                  onMoveModuleUp={() => reorderModules(m.id, 'up')}
                  onMoveModuleDown={() => reorderModules(m.id, 'down')}
                  onMoveLessonUp={(l) => reorderLessons(m.id, l, 'up')}
                  onMoveLessonDown={(l) => reorderLessons(m.id, l, 'down')}
                  onAddLesson={() => addLesson(m.id)}
                />
              ))
            )
          ) : flatLessons.length === 0 ? (
            <p className="px-2 py-6 text-center text-xs text-gray-500">
              No videos yet. Click &ldquo;Add Video&rdquo; to get started.
            </p>
          ) : (
            flatLessons.map((lesson, i) => (
              <LessonItem
                key={lesson.id}
                lesson={lesson}
                isSelected={selectedLessonId === lesson.id}
                isFirst={i === 0}
                isLast={i === flatLessons.length - 1}
                showAssignmentBadge={false}
                assignmentCount={0}
                onSelect={() => {
                  setSelectedModuleId(null);
                  setSelectedLessonId(lesson.id);
                }}
                onMoveUp={() => reorderOngoingLessons(lesson, 'up')}
                onMoveDown={() => reorderOngoingLessons(lesson, 'down')}
              />
            ))
          )}
        </div>
        <div className="border-t border-gray-200 p-3">
          {isRecorded ? (
            <Button variant="primary" fullWidth onClick={addModule}>
              <FiPlus className="h-4 w-4" />
              Add Module
            </Button>
          ) : (
            <Button variant="primary" fullWidth onClick={addOngoingLesson}>
              <FiPlus className="h-4 w-4" />
              Add Video
            </Button>
          )}
        </div>
      </aside>

      <section className="flex-1 overflow-y-auto bg-white">
        {!selectedModule && !selectedLesson ? (
          <div className="flex h-full items-center justify-center px-6 py-12 text-center">
            <p className="max-w-sm text-sm text-gray-500">
              {isOngoing
                ? 'Select a video on the left to edit its details, or click "Add Video" to create one.'
                : 'Select a module or lesson on the left to edit its details. Use "Add Module" to start building this course.'}
            </p>
          </div>
        ) : selectedLesson ? (
          <LessonEditor
            key={selectedLesson.id}
            lesson={selectedLesson}
            module={selectedModule}
            courseType={courseType}
            canDelete={canDelete}
            assignments={lessonAssignments}
            loadingAssignments={loadingAssignments}
            saving={savingDetail}
            onSave={saveLesson}
            onAddAssignment={() => {
              setEditingAssignment(null);
              setDrawerOpen(true);
            }}
            onEditAssignment={(a) => {
              setEditingAssignment(a);
              setDrawerOpen(true);
            }}
            onDelete={() =>
              setPendingDelete({
                kind: 'lesson',
                id: selectedLesson.id,
                parentModuleId: selectedModule?.id,
                label: selectedLesson.title,
              })
            }
            onDeleteAssignment={(a) =>
              setPendingDelete({
                kind: 'assignment',
                id: a.id,
                label: a.title,
              })
            }
            onMoveAssignment={moveAssignment}
          />
        ) : selectedModule ? (
          <ModuleEditor
            key={selectedModule.id}
            module={selectedModule}
            canDelete={canDelete}
            saving={savingDetail}
            onSave={saveModule}
            onDelete={() =>
              setPendingDelete({
                kind: 'module',
                id: selectedModule.id,
                label: selectedModule.title,
              })
            }
          />
        ) : null}
      </section>

      {drawerOpen && selectedLesson && isRecorded ? (
        <AssignmentDrawer
          key={editingAssignment?.id ?? 'new'}
          lessonId={selectedLesson.id}
          assignment={editingAssignment}
          isOpen
          onClose={() => {
            setDrawerOpen(false);
            setEditingAssignment(null);
          }}
          onSaved={async () => {
            setDrawerOpen(false);
            setEditingAssignment(null);
            if (selectedLessonId)
              await refreshAssignments(selectedLessonId);
            await refresh();
          }}
        />
      ) : null}

      <ConfirmDialog
        isOpen={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
        title={`Delete ${pendingDelete?.kind ?? ''}?`}
        message={`This will permanently remove "${pendingDelete?.label ?? ''}" and any nested content. This action cannot be undone.`}
        loading={deleting}
      />
    </div>
  );
}

export default CourseBuilder;
