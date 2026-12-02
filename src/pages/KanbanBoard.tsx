
import { useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  Search,
  Plus,
  CalendarDays,
  Circle,
  Clock3,
  CheckCircle2,
  GripVertical,
  X,
  Sparkles,
} from 'lucide-react'
import './KanbanBoard.css'

export type TaskStatus = 'todo' | 'progress' | 'done'

export type BoardTask = {
  id: string
  title: string
  description: string
  status: TaskStatus
  priority: 'High' | 'Medium' | 'Low'
  assignee: string
  initials: string
  dueDate: string
}

type KanbanBoardProps = {
  tasks: BoardTask[]
  onStatusChange: (taskId: string, status: TaskStatus) => void
  onAddTask: () => void
}

const columns = [
  {
    id: 'todo' as TaskStatus,
    title: 'To Do',
    subtitle: 'Ready to be picked up',
    icon: Circle,
    color: '#94a3b8',
  },
  {
    id: 'progress' as TaskStatus,
    title: 'In Progress',
    subtitle: 'Currently being worked on',
    icon: Clock3,
    color: '#a78bfa',
  },
  {
    id: 'done' as TaskStatus,
    title: 'Done',
    subtitle: 'Completed successfully',
    icon: CheckCircle2,
    color: '#34d399',
  },
]

export default function KanbanBoard({
  tasks,
  onStatusChange,
  onAddTask,
}: KanbanBoardProps) {
  const [search, setSearch] = useState('')
  const [draggedTask, setDraggedTask] = useState<string | null>(null)
  const [activeDrop, setActiveDrop] = useState<TaskStatus | null>(null)

  const filteredTasks = tasks.filter((task) =>
    `${task.title} ${task.description} ${task.assignee}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  )

  const getColumnTasks = (status: TaskStatus) =>
    filteredTasks.filter((task) => task.status === status)

  const moveTask = (taskId: string, status: TaskStatus) => {
    onStatusChange(taskId, status)
  }

  return (
    <div className="kanban-page">
      <motion.div
        className="kanban-header"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div>
          <div className="kanban-eyebrow">
            <Sparkles size={14} />
            PROJECT MANAGEMENT
          </div>

          <h1>Kanban Board</h1>

          <p>
            Organize tasks, track progress, and move your project forward.
          </p>
        </div>

        <button
          className="kanban-add-button"
          onClick={onAddTask}
        >
          <Plus size={17} />
          Create Task
        </button>
      </motion.div>

      <div className="kanban-toolbar">
        <div className="kanban-search">
          <Search size={17} />
          <input
            placeholder="Search tasks, descriptions or people..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          {search && (
            <button onClick={() => setSearch('')} aria-label="Clear search">
              <X size={15} />
            </button>
          )}
        </div>

        <div className="kanban-summary">
          <span>{tasks.length} total tasks</span>
          <span className="kanban-summary-dot">·</span>
          <span>{tasks.filter((task) => task.status === 'done').length} completed</span>
        </div>
      </div>

      <div className="kanban-columns">
        {columns.map((column, columnIndex) => {
          const ColumnIcon = column.icon
          const columnTasks = getColumnTasks(column.id)

          return (
            <motion.div
              key={column.id}
              className={`kanban-column ${
                activeDrop === column.id ? 'kanban-drop-active' : ''
              }`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: columnIndex * 0.08 }}
              onDragOver={(event) => {
                event.preventDefault()
                setActiveDrop(column.id)
              }}
              onDragLeave={() => setActiveDrop(null)}
              onDrop={(event) => {
                event.preventDefault()

                if (draggedTask !== null) {
                  moveTask(draggedTask, column.id)
                }

                setDraggedTask(null)
                setActiveDrop(null)
              }}
            >
              <div className="kanban-column-header">
                <div className="kanban-column-title">
                  <ColumnIcon size={17} color={column.color} />
                  <h3>{column.title}</h3>
                  <span className="kanban-count">{columnTasks.length}</span>
                </div>

                <p>{column.subtitle}</p>
              </div>

              <div className="kanban-card-list">
                <AnimatePresence mode="popLayout">
                  {columnTasks.map((task, index) => (
                    <motion.div
                      key={task.id}
                      className={`kanban-task-card priority-${task.priority.toLowerCase()}`}
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.92 }}
                      transition={{ duration: 0.2 }}
                      draggable
                      onDragStart={() => setDraggedTask(task.id)}
                      onDragEnd={() => {
                        setDraggedTask(null)
                        setActiveDrop(null)
                      }}
                      style={{ animationDelay: `${index * 40}ms` }}
                    >
                      <div className="kanban-card-top">
                        <span className={`kanban-priority ${task.priority.toLowerCase()}`}>
                          <span />
                          {task.priority}
                        </span>

                        <GripVertical size={16} className="kanban-grip" />
                      </div>

                      <h4>{task.title}</h4>

                      <p className="kanban-task-description">
                        {task.description}
                      </p>

                      <div className="kanban-card-footer">
                        <div className="kanban-assignee">
                          <span className="kanban-avatar">
                            {task.initials}
                          </span>
                          <span>{task.assignee}</span>
                        </div>

                        <div className="kanban-due-date">
                          <CalendarDays size={13} />
                          {task.dueDate}
                        </div>
                      </div>

                      <div className="kanban-card-actions">
                        {column.id !== 'todo' && (
                          <button onClick={() => moveTask(task.id, 'todo')}>
                            ← To Do
                          </button>
                        )}

                        {column.id !== 'progress' && (
                          <button onClick={() => moveTask(task.id, 'progress')}>
                            In Progress →
                          </button>
                        )}

                        {column.id !== 'done' && (
                          <button onClick={() => moveTask(task.id, 'done')}>
                            Mark Done ✓
                          </button>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>

                {columnTasks.length === 0 && (
                  <div className="kanban-empty">
                    <div className="kanban-empty-icon">
                      <ColumnIcon size={20} color={column.color} />
                    </div>
                    <p>No tasks here yet</p>
                    <span>Drag tasks here to update their status</span>
                  </div>
                )}
              </div>

              {column.id === 'todo' && (
                <button
                  className="kanban-column-add"
                  onClick={onAddTask}
                >
                  <Plus size={16} />
                  Add a task
                </button>
              )}
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
