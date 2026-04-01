import { useState, useCallback, useEffect, useRef } from 'react';
import { useDBQuery, dbQuery } from '@/hooks/useDB';
import type { ReminderList, Reminder } from '@/db';

// --- Types ---
type SmartList = 'today' | 'scheduled' | 'all' | 'flagged' | 'completed';

interface ListCount {
  list_id: number;
  count: string;
}

// --- Color utilities ---
const LIST_COLORS: Record<string, string> = {
  '#007AFF': 'bg-blue-500',
  '#FF9500': 'bg-orange-500',
  '#34C759': 'bg-green-500',
  '#FF2D55': 'bg-pink-500',
  '#AF52DE': 'bg-purple-500',
  '#5856D6': 'bg-indigo-500',
  '#FF3B30': 'bg-red-500',
  '#00C7BE': 'bg-teal-500',
};

const COLOR_OPTIONS = [
  { value: '#007AFF', label: 'Blue', tw: 'bg-blue-500' },
  { value: '#FF9500', label: 'Orange', tw: 'bg-orange-500' },
  { value: '#34C759', label: 'Green', tw: 'bg-green-500' },
  { value: '#FF2D55', label: 'Pink', tw: 'bg-pink-500' },
  { value: '#AF52DE', label: 'Purple', tw: 'bg-purple-500' },
  { value: '#5856D6', label: 'Indigo', tw: 'bg-indigo-500' },
  { value: '#FF3B30', label: 'Red', tw: 'bg-red-500' },
  { value: '#00C7BE', label: 'Teal', tw: 'bg-teal-500' },
];

function getColorClass(color: string) {
  return LIST_COLORS[color] || 'bg-blue-500';
}

function getTextColor(color: string) {
  return color;
}

// --- Smart list icons ---
function TodayIcon() {
  const day = new Date().getDate();
  return (
    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500 text-white">
      <span className="text-xs font-bold leading-none">{day}</span>
    </div>
  );
}

function ScheduledIcon() {
  return (
    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red-500 text-white">
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>
    </div>
  );
}

function AllIcon() {
  return (
    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-500 text-white">
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg>
    </div>
  );
}

function FlaggedIcon() {
  return (
    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-500 text-white">
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15" strokeWidth="2"/></svg>
    </div>
  );
}

function CompletedIcon() {
  return (
    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-400 text-white">
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
    </div>
  );
}

function ListIcon({ color }: { color: string }) {
  return (
    <div className={`flex h-8 w-8 items-center justify-center rounded-full ${getColorClass(color)} text-white`}>
      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" x2="21" y1="6" y2="6"/><line x1="8" x2="21" y1="12" y2="12"/><line x1="8" x2="21" y1="18" y2="18"/><line x1="3" x2="3.01" y1="6" y2="6"/><line x1="3" x2="3.01" y1="12" y2="12"/><line x1="3" x2="3.01" y1="18" y2="18"/></svg>
    </div>
  );
}

// --- Priority badge ---
function PriorityIndicator({ priority }: { priority: number }) {
  if (priority === 0) return null;
  const colors = { 1: 'text-blue-500', 2: 'text-orange-500', 3: 'text-red-500' };
  const labels = { 1: '!', 2: '!!', 3: '!!!' };
  return (
    <span className={`text-xs font-bold ${colors[priority as 1 | 2 | 3]}`}>
      {labels[priority as 1 | 2 | 3]}
    </span>
  );
}

// --- Main component ---
export default function Reminders() {
  const [activeList, setActiveList] = useState<SmartList | number>('all');
  const [editingReminder, setEditingReminder] = useState<number | null>(null);
  const [addingReminder, setAddingReminder] = useState(false);
  const [newReminderTitle, setNewReminderTitle] = useState('');
  const [addingList, setAddingList] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [newListColor, setNewListColor] = useState('#007AFF');
  const [searchQuery, setSearchQuery] = useState('');
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const addInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
  }, [theme]);

  // --- Data queries ---
  const { rows: lists, refetch: refetchLists } = useDBQuery<ReminderList>(
    'SELECT * FROM reminder_lists ORDER BY created_at ASC'
  );

  const reminderQuery = buildReminderQuery(activeList, searchQuery);
  const { rows: reminders, refetch: refetchReminders } = useDBQuery<Reminder>(
    reminderQuery.sql,
    reminderQuery.params
  );

  const { rows: listCounts, refetch: refetchCounts } = useDBQuery<ListCount>(
    'SELECT list_id, COUNT(*)::text as count FROM reminders WHERE completed = false GROUP BY list_id'
  );

  const { rows: [smartCounts] } = useDBQuery<{
    total: string; flagged: string; completed: string; today: string; scheduled: string;
  }>(
    `SELECT
      COUNT(*) FILTER (WHERE completed = false)::text as total,
      COUNT(*) FILTER (WHERE flagged = true AND completed = false)::text as flagged,
      COUNT(*) FILTER (WHERE completed = true)::text as completed,
      COUNT(*) FILTER (WHERE due_date IS NOT NULL AND due_date::date = CURRENT_DATE AND completed = false)::text as today,
      COUNT(*) FILTER (WHERE due_date IS NOT NULL AND completed = false)::text as scheduled
    FROM reminders`
  );

  const refetchAll = useCallback(() => {
    refetchReminders();
    refetchLists();
    refetchCounts();
  }, [refetchReminders, refetchLists, refetchCounts]);

  // --- Actions ---
  async function toggleComplete(id: number, current: boolean) {
    await dbQuery('UPDATE reminders SET completed = $1 WHERE id = $2', [!current, id]);
    refetchAll();
  }

  async function toggleFlag(id: number, current: boolean) {
    await dbQuery('UPDATE reminders SET flagged = $1 WHERE id = $2', [!current, id]);
    refetchAll();
  }

  async function deleteReminder(id: number) {
    await dbQuery('DELETE FROM reminders WHERE id = $1', [id]);
    refetchAll();
  }

  async function addReminder() {
    if (!newReminderTitle.trim()) return;
    const listId = typeof activeList === 'number' ? activeList : (lists[0]?.id ?? 1);
    await dbQuery(
      'INSERT INTO reminders (title, list_id) VALUES ($1, $2)',
      [newReminderTitle.trim(), listId]
    );
    setNewReminderTitle('');
    setAddingReminder(false);
    refetchAll();
  }

  async function addList() {
    if (!newListName.trim()) return;
    await dbQuery(
      'INSERT INTO reminder_lists (name, color) VALUES ($1, $2)',
      [newListName.trim(), newListColor]
    );
    setNewListName('');
    setNewListColor('#007AFF');
    setAddingList(false);
    refetchAll();
  }

  async function deleteList(id: number) {
    await dbQuery('DELETE FROM reminders WHERE list_id = $1', [id]);
    await dbQuery('DELETE FROM reminder_lists WHERE id = $1', [id]);
    setActiveList('all');
    refetchAll();
  }

  async function updateReminderField(id: number, field: string, value: unknown) {
    const col = field === 'dueDate' ? 'due_date' : field;
    await dbQuery(`UPDATE reminders SET ${col} = $1 WHERE id = $2`, [value, id]);
    refetchAll();
  }

  // Focus the add input when adding
  useEffect(() => {
    if (addingReminder && addInputRef.current) {
      addInputRef.current.focus();
    }
  }, [addingReminder]);

  function getListCount(listId: number) {
    return parseInt(listCounts.find(c => c.list_id === listId)?.count ?? '0', 10);
  }

  const activeListName = getActiveListName(activeList, lists);
  const activeListColor = typeof activeList === 'number'
    ? lists.find(l => l.id === activeList)?.color ?? '#007AFF'
    : getSmartListColor(activeList);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-foreground">
      {/* Sidebar */}
      <aside className="flex w-72 flex-col border-r border-border/50 bg-card/50 backdrop-blur-xl">
        {/* Search */}
        <div className="p-3">
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <input
              type="text"
              placeholder="Search"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full rounded-lg bg-muted/50 py-1.5 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring/50"
            />
          </div>
        </div>

        {/* Smart lists */}
        <div className="grid grid-cols-2 gap-2 px-3 pb-2">
          <SmartListCard
            icon={<TodayIcon />}
            label="Today"
            count={parseInt(smartCounts?.today ?? '0', 10)}
            active={activeList === 'today'}
            onClick={() => setActiveList('today')}
          />
          <SmartListCard
            icon={<ScheduledIcon />}
            label="Scheduled"
            count={parseInt(smartCounts?.scheduled ?? '0', 10)}
            active={activeList === 'scheduled'}
            onClick={() => setActiveList('scheduled')}
          />
          <SmartListCard
            icon={<AllIcon />}
            label="All"
            count={parseInt(smartCounts?.total ?? '0', 10)}
            active={activeList === 'all'}
            onClick={() => setActiveList('all')}
          />
          <SmartListCard
            icon={<FlaggedIcon />}
            label="Flagged"
            count={parseInt(smartCounts?.flagged ?? '0', 10)}
            active={activeList === 'flagged'}
            onClick={() => setActiveList('flagged')}
          />
          <SmartListCard
            icon={<CompletedIcon />}
            label="Completed"
            count={parseInt(smartCounts?.completed ?? '0', 10)}
            active={activeList === 'completed'}
            onClick={() => setActiveList('completed')}
            className="col-span-2"
          />
        </div>

        <div className="mx-3 border-t border-border/40" />

        {/* My Lists */}
        <div className="flex items-center justify-between px-4 pt-3 pb-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">My Lists</span>
        </div>

        <div className="flex-1 overflow-y-auto px-1.5">
          {lists.map(list => (
            <button
              key={list.id}
              onClick={() => setActiveList(list.id)}
              className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors ${
                activeList === list.id
                  ? 'bg-primary/10 text-foreground'
                  : 'text-foreground/80 hover:bg-muted/50'
              }`}
            >
              <ListIcon color={list.color} />
              <span className="flex-1 truncate text-sm font-medium">{list.name}</span>
              <span className="text-xs text-muted-foreground">{getListCount(list.id) || ''}</span>
            </button>
          ))}
        </div>

        {/* Add List + Theme toggle */}
        <div className="border-t border-border/40 p-3">
          {addingList ? (
            <div className="space-y-2">
              <input
                type="text"
                placeholder="List Name"
                value={newListName}
                onChange={e => setNewListName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addList()}
                autoFocus
                className="w-full rounded-lg bg-muted/50 px-3 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring/50"
              />
              <div className="flex gap-1.5">
                {COLOR_OPTIONS.map(c => (
                  <button
                    key={c.value}
                    onClick={() => setNewListColor(c.value)}
                    className={`h-6 w-6 rounded-full ${c.tw} transition-transform ${
                      newListColor === c.value ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-background' : 'opacity-60 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
              <div className="flex gap-2">
                <button onClick={addList} className="flex-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90">
                  Add
                </button>
                <button onClick={() => setAddingList(false)} className="flex-1 rounded-lg bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted/80">
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <button
                onClick={() => setAddingList(true)}
                className="flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary/80"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 12h8"/><path d="M12 8v8"/></svg>
                Add List
              </button>
              <button
                onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                title="Toggle theme"
              >
                {theme === 'dark' ? (
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
                )}
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main content */}
      <main className="flex flex-1 flex-col overflow-hidden">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-border/30 px-6 py-4">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: activeListColor }}>
              {activeListName}
            </h1>
            <p className="text-sm text-muted-foreground">
              {reminders.length} reminder{reminders.length !== 1 ? 's' : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {typeof activeList === 'number' && (
              <button
                onClick={() => deleteList(activeList)}
                className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                title="Delete list"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
              </button>
            )}
          </div>
        </header>

        {/* Reminders list */}
        <div className="flex-1 overflow-y-auto px-6 py-2">
          {reminders.map((reminder) => (
            <ReminderRow
              key={reminder.id}
              reminder={reminder}
              lists={lists}
              isEditing={editingReminder === reminder.id}
              onToggleComplete={() => toggleComplete(reminder.id, reminder.completed)}
              onToggleFlag={() => toggleFlag(reminder.id, reminder.flagged)}
              onDelete={() => deleteReminder(reminder.id)}
              onEdit={() => setEditingReminder(editingReminder === reminder.id ? null : reminder.id)}
              onUpdateField={(field, value) => updateReminderField(reminder.id, field, value)}
              showListName={typeof activeList !== 'number'}
              listColor={lists.find(l => l.id === reminder.listId)?.color ?? '#007AFF'}
            />
          ))}

          {reminders.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="mb-4 opacity-30"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg>
              <p className="text-sm">No reminders</p>
            </div>
          )}
        </div>

        {/* Add reminder bar */}
        {activeList !== 'completed' && (
          <div className="border-t border-border/30 px-6 py-3">
            {addingReminder ? (
              <div className="flex items-center gap-3">
                <div className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-muted-foreground/30" />
                <input
                  ref={addInputRef}
                  type="text"
                  placeholder="New Reminder"
                  value={newReminderTitle}
                  onChange={e => setNewReminderTitle(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') addReminder();
                    if (e.key === 'Escape') { setAddingReminder(false); setNewReminderTitle(''); }
                  }}
                  className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                />
                <button onClick={addReminder} className="rounded-lg bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90">
                  Add
                </button>
                <button onClick={() => { setAddingReminder(false); setNewReminderTitle(''); }} className="text-xs text-muted-foreground hover:text-foreground">
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setAddingReminder(true)}
                className="flex items-center gap-2 text-sm font-medium text-primary hover:text-primary/80"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 12h8"/><path d="M12 8v8"/></svg>
                New Reminder
              </button>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

// --- Subcomponents ---

function SmartListCard({
  icon,
  label,
  count,
  active,
  onClick,
  className = '',
}: {
  icon: React.ReactNode;
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-3 rounded-xl p-3 text-left transition-colors ${
        active ? 'bg-primary/10 ring-1 ring-primary/20' : 'bg-muted/30 hover:bg-muted/50'
      } ${className}`}
    >
      {icon}
      <div className="flex flex-col">
        <span className="text-xl font-bold leading-none text-foreground">{count}</span>
        <span className="text-[11px] text-muted-foreground">{label}</span>
      </div>
    </button>
  );
}

function ReminderRow({
  reminder,
  lists,
  isEditing,
  onToggleComplete,
  onToggleFlag,
  onDelete,
  onEdit,
  onUpdateField,
  showListName,
  listColor,
}: {
  reminder: Reminder;
  lists: ReminderList[];
  isEditing: boolean;
  onToggleComplete: () => void;
  onToggleFlag: () => void;
  onDelete: () => void;
  onEdit: () => void;
  onUpdateField: (field: string, value: unknown) => void;
  showListName: boolean;
  listColor: string;
}) {
  const listName = lists.find(l => l.id === reminder.listId)?.name;
  const [editTitle, setEditTitle] = useState(reminder.title);
  const [editNotes, setEditNotes] = useState(reminder.notes ?? '');

  return (
    <div className={`group border-b border-border/20 transition-colors ${isEditing ? 'bg-muted/20 rounded-xl border-transparent my-1' : ''}`}>
      <div className="flex items-start gap-3 py-2.5 px-1">
        {/* Checkbox */}
        <button
          onClick={onToggleComplete}
          className="mt-0.5 flex-shrink-0"
        >
          <div
            className={`flex h-[22px] w-[22px] items-center justify-center rounded-full border-2 transition-colors ${
              reminder.completed
                ? 'border-transparent bg-gray-400'
                : `border-muted-foreground/30 hover:border-muted-foreground/50`
            }`}
            style={!reminder.completed && reminder.priority > 0 ? { borderColor: listColor } : undefined}
          >
            {reminder.completed && (
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            )}
          </div>
        </button>

        {/* Content */}
        <button type="button" className="flex-1 min-w-0 text-left cursor-pointer" onClick={onEdit}>
          <div className="flex items-center gap-2">
            <PriorityIndicator priority={reminder.priority} />
            <span className={`text-sm ${reminder.completed ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
              {reminder.title}
            </span>
          </div>
          {reminder.notes && !isEditing && (
            <p className="mt-0.5 text-xs text-muted-foreground truncate">{reminder.notes}</p>
          )}
          <div className="flex items-center gap-2 mt-0.5">
            {showListName && listName && (
              <span className="text-[11px] text-muted-foreground">{listName}</span>
            )}
            {reminder.dueDate && (
              <span className={`text-[11px] ${
                new Date(reminder.dueDate) < new Date() && !reminder.completed
                  ? 'text-red-500'
                  : 'text-muted-foreground'
              }`}>
                {formatDate(new Date(reminder.dueDate))}
              </span>
            )}
          </div>
        </button>

        {/* Flag */}
        <button
          onClick={onToggleFlag}
          className={`mt-0.5 flex-shrink-0 transition-opacity ${
            reminder.flagged
              ? 'text-orange-500'
              : 'text-muted-foreground/30 opacity-0 group-hover:opacity-100'
          }`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill={reminder.flagged ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/></svg>
        </button>

        {/* Delete */}
        <button
          onClick={onDelete}
          className="mt-0.5 flex-shrink-0 text-muted-foreground/30 opacity-0 group-hover:opacity-100 hover:text-destructive transition-opacity"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        </button>
      </div>

      {/* Edit panel */}
      {isEditing && (
        <div className="pb-3 px-9 space-y-2 animate-fade-in">
          <input
            type="text"
            value={editTitle}
            onChange={e => setEditTitle(e.target.value)}
            onBlur={() => { if (editTitle !== reminder.title) onUpdateField('title', editTitle); }}
            onKeyDown={e => { if (e.key === 'Enter') { onUpdateField('title', editTitle); onEdit(); } }}
            className="w-full rounded-lg bg-muted/50 px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring/50"
          />
          <textarea
            value={editNotes}
            onChange={e => setEditNotes(e.target.value)}
            onBlur={() => { if (editNotes !== (reminder.notes ?? '')) onUpdateField('notes', editNotes || null); }}
            placeholder="Add Notes"
            rows={2}
            className="w-full rounded-lg bg-muted/50 px-3 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring/50 resize-none"
          />
          <div className="flex items-center gap-3">
            <select
              value={reminder.priority}
              onChange={e => onUpdateField('priority', parseInt(e.target.value))}
              className="rounded-lg bg-muted/50 px-3 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring/50"
            >
              <option value={0}>No Priority</option>
              <option value={1}>Low</option>
              <option value={2}>Medium</option>
              <option value={3}>High</option>
            </select>
            <select
              value={reminder.listId}
              onChange={e => onUpdateField('list_id', parseInt(e.target.value))}
              className="rounded-lg bg-muted/50 px-3 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring/50"
            >
              {lists.map(l => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
            <input
              type="date"
              value={reminder.dueDate ? new Date(reminder.dueDate).toISOString().slice(0, 10) : ''}
              onChange={e => onUpdateField('dueDate', e.target.value ? new Date(e.target.value).toISOString() : null)}
              className="rounded-lg bg-muted/50 px-3 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring/50"
            />
          </div>
        </div>
      )}
    </div>
  );
}

// --- Helpers ---

function buildReminderQuery(activeList: SmartList | number, searchQuery: string) {
  let sql = 'SELECT * FROM reminders';
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (typeof activeList === 'number') {
    conditions.push(`list_id = $${params.length + 1}`);
    params.push(activeList);
    conditions.push('completed = false');
  } else {
    switch (activeList) {
      case 'today':
        conditions.push('due_date IS NOT NULL');
        conditions.push('due_date::date = CURRENT_DATE');
        conditions.push('completed = false');
        break;
      case 'scheduled':
        conditions.push('due_date IS NOT NULL');
        conditions.push('completed = false');
        break;
      case 'flagged':
        conditions.push('flagged = true');
        conditions.push('completed = false');
        break;
      case 'completed':
        conditions.push('completed = true');
        break;
      case 'all':
        conditions.push('completed = false');
        break;
    }
  }

  if (searchQuery.trim()) {
    conditions.push(`(title ILIKE $${params.length + 1} OR notes ILIKE $${params.length + 1})`);
    params.push(`%${searchQuery.trim()}%`);
  }

  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }
  sql += ' ORDER BY created_at DESC';

  return { sql, params };
}

function getActiveListName(activeList: SmartList | number, lists: ReminderList[]) {
  if (typeof activeList === 'number') {
    return lists.find(l => l.id === activeList)?.name ?? 'List';
  }
  const names: Record<SmartList, string> = {
    today: 'Today',
    scheduled: 'Scheduled',
    all: 'All',
    flagged: 'Flagged',
    completed: 'Completed',
  };
  return names[activeList];
}

function getSmartListColor(list: SmartList) {
  const colors: Record<SmartList, string> = {
    today: '#007AFF',
    scheduled: '#FF3B30',
    all: '#6B7280',
    flagged: '#FF9500',
    completed: '#9CA3AF',
  };
  return colors[list];
}

function formatDate(date: Date) {
  const now = new Date();
  const diffDays = Math.floor((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays === -1) return 'Yesterday';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
