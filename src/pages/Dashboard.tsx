
import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import KanbanBoard, {
  type BoardTask,
  type TaskStatus,
} from './KanbanBoard'
import {
  Orbit,
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  FileText,
  Users,
  BarChart3,
  Settings,
  Search,
  Bell,
  Plus,
  ArrowUpRight,
  ArrowRight,
  MoreHorizontal,
  CalendarDays,
  Clock3,
  Zap,
  ChevronDown,
  Command,
  Sparkles,
  Circle,
  Filter,
  X,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import './Dashboard.css'

const navigation = [
  { label: 'Dashboard', icon: LayoutDashboard },
  { label: 'Projects', icon: FolderKanban },
  { label: 'My Tasks', icon: CheckSquare },
  { label: 'Documents', icon: FileText },
  { label: 'Team', icon: Users },
  { label: 'Analytics', icon: BarChart3 },
]

const teamMembers = [
  { id: 'AD', name: 'Workspace Owner', role: 'Workspace Admin', color: '#c4b5fd' },
  { id: 'JD', name: 'Jordan Davis', role: 'Product Manager', color: '#a78bfa' },
  { id: 'AK', name: 'Alex Kim', role: 'UI/UX Designer', color: '#67e8f9' },
  { id: 'SM', name: 'Sarah Miller', role: 'Frontend Developer', color: '#f9a8d4' },
  { id: 'RL', name: 'Ryan Lee', role: 'Backend Developer', color: '#86efac' },
  { id: 'MK', name: 'Maya Kapoor', role: 'QA Engineer', color: '#fcd34d' },
  { id: 'DP', name: 'Daniel Patel', role: 'Product Designer', color: '#fdba74' },
]

type Project = {
  id: string
  name: string
  description: string
  color: string
  progress: number
  tasks: string
  members: string[]
  deadline: string
  status: 'Active' | 'Completed' | 'Archived'
}

const initialProjects: Project[] = []

type Task = {
  id: string
  projectId: string
  title: string
  project: string
  priority: string
  color: string
  due: string
  assignee: string
  description?: string
}

const initialTasks: Task[] = []

const activity = [
  {
    initials: 'JD',
    color: '#a78bfa',
    text: 'Jordan completed',
    detail: 'Homepage wireframes',
    time: '12 min ago',
  },
  {
    initials: 'AK',
    color: '#67e8f9',
    text: 'Alex created',
    detail: 'Mobile onboarding task',
    time: '38 min ago',
  },
  {
    initials: 'SM',
    color: '#f9a8d4',
    text: 'Sarah commented on',
    detail: 'Marketing strategy',
    time: '1 hour ago',
  },
]

function Avatar({
  initials,
  color,
}: {
  initials: string
  color: string
}) {
  return (
    <span className="orbit-avatar" style={{ background: color }}>
      {initials}
    </span>
  )
}

function getMember(initials: string) {
  return teamMembers.find((member) => member.id === initials) ?? teamMembers[0]
}

function getTaskId(task: Task) {
  return task.id
}

function ProjectCard({
  project,
  index,
  onClick,
}: {
  project: Project
  index: number
  onClick?: () => void
}) {
  return (
    <motion.div
      className="project-card"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      whileHover={{ y: -4 }}
      onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
    >
      <div className="project-card-top">
        <div className="project-name-wrap">
          <span
            className="project-icon"
            style={{
              background: `${project.color}18`,
              color: project.color,
            }}
          >
            <FolderKanban size={17} />
          </span>

          <div>
            <strong>{project.name}</strong>
            <span>{project.tasks}</span>
          </div>
        </div>

        <button
          className="more-button"
          onClick={(event) => event.stopPropagation()}
          aria-label={`More options for ${project.name}`}
        >
          <MoreHorizontal size={17} />
        </button>
      </div>

      <div className="project-progress-label">
        <span>Progress</span>
        <strong>{project.progress}%</strong>
      </div>

      <div className="project-progress-track">
        <motion.div
          className="project-progress-fill"
          style={{ background: project.color }}
          initial={{ width: 0 }}
          animate={{ width: `${project.progress}%` }}
          transition={{ duration: 0.8, delay: 0.15 }}
        />
      </div>

      <div className="project-card-bottom">
        <div className="project-members">
          {project.members.slice(0, 4).map((member) => (
            <Avatar
              key={`${project.name}-${member}`}
              initials={member}
              color={getMember(member).color}
            />
          ))}
        </div>

        <span className="project-deadline">
          <CalendarDays size={13} />
          {project.deadline}
        </span>
      </div>
    </motion.div>
  )
}

export default function Dashboard() {
  const [activeNav, setActiveNav] = useState('Dashboard')

  const [taskStatuses, setTaskStatuses] = useState<Record<string, TaskStatus>>({})
  const [taskItems, setTaskItems] = useState<Task[]>(initialTasks)
  const [projectItems, setProjectItems] = useState<Project[]>(initialProjects)
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [currentUserName, setCurrentUserName] = useState('Your workspace')
  const [loadingWorkspace, setLoadingWorkspace] = useState(true)
  const [databaseError, setDatabaseError] = useState('')

  // Real workspace members from Supabase
  const [workspaceMembers, setWorkspaceMembers] = useState<
    {
      id: string
      name: string
      role: string
      color: string
    }[]
  >([])

  const formatDate = (value: string | null) => {
    if (!value) return 'No date'
    return new Date(`${value}T00:00:00`).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    })
  }

  const loadWorkspaceData = async () => {
    setLoadingWorkspace(true)
    setDatabaseError('')

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser()

      if (authError) throw authError

      const user = authData.user

      if (!user) {
        throw new Error('Your session has expired. Please log in again.')
      }

      setCurrentUserId(user.id)

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', user.id)
        .maybeSingle()

      if (profileError) throw profileError

      setCurrentUserName(
        profile?.full_name || user.email || 'Your workspace'
      )

      const { data: membership, error: membershipError } = await supabase
        .from('workspace_members')
        .select('workspace_id')
        .eq('user_id', user.id)
        .limit(1)
        .maybeSingle()

      if (membershipError) throw membershipError

      if (!membership?.workspace_id) {
        throw new Error('No workspace was found for this account.')
      }

      const activeWorkspaceId = membership.workspace_id as string
      setWorkspaceId(activeWorkspaceId)

      // Fetch actual workspace members
      const { data: memberRows, error: memberError } = await supabase
        .from('workspace_members')
        .select('user_id, role')
        .eq('workspace_id', activeWorkspaceId)

      if (memberError) throw memberError

      const memberIds = (memberRows || []).map(
        (member: any) => member.user_id
      )

      const { data: profiles, error: membersProfileError } = memberIds.length
        ? await supabase
            .from('profiles')
            .select('id, full_name')
            .in('id', memberIds)
        : { data: [], error: null }

      if (membersProfileError) throw membersProfileError

      const profileMap = new Map(
        (profiles || []).map((profile: any) => [
          profile.id,
          profile.full_name,
        ])
      )

      const colors = [
        '#c4b5fd',
        '#67e8f9',
        '#f9a8d4',
        '#86efac',
        '#fcd34d',
        '#fdba74',
      ]

      const realMembers = (memberRows || []).map(
        (member: any, index: number) => {
          const name =
            profileMap.get(member.user_id) || 'Workspace member'

          return {
            id: member.user_id,
            name,
            role:
              member.role.charAt(0).toUpperCase() +
              member.role.slice(1),
            color: colors[index % colors.length],
          }
        }
      )

      setWorkspaceMembers(realMembers)

      const [
        { data: projects, error: projectsError },
        { data: tasks, error: tasksError },
      ] = await Promise.all([
        supabase
          .from('projects')
          .select('id, name, description, color, status')
          .eq('workspace_id', activeWorkspaceId)
          .order('created_at', { ascending: false }),

        supabase
          .from('tasks')
          .select(
            'id, project_id, title, description, status, priority, due_date, assignee_id'
          )
          .eq('workspace_id', activeWorkspaceId)
          .order('created_at', { ascending: false }),
      ])

      if (projectsError) throw projectsError
      if (tasksError) throw tasksError

      const mappedProjects: Project[] = (projects || []).map(
        (item: any) => ({
          id: item.id,
          name: item.name,
          description: item.description || '',
          color: item.color || '#8b5cf6',
          progress: 0,
          tasks: '0 / 0 tasks',
          members: ['AD'],
          deadline: 'No deadline',
          status:
            item.status === 'completed'
              ? 'Completed'
              : item.status === 'archived'
                ? 'Archived'
                : 'Active',
        })
      )

      const projectNames = new Map(
        mappedProjects.map((project) => [project.id, project.name])
      )

      const mappedTasks: Task[] = (tasks || []).map((item: any) => ({
        id: item.id,
        projectId: item.project_id,
        title: item.title,
        project: projectNames.get(item.project_id) || 'Unknown project',
        priority:
          (item.priority || 'medium').charAt(0).toUpperCase() +
          (item.priority || 'medium').slice(1),
        color:
          item.priority === 'high' || item.priority === 'urgent'
            ? 'purple'
            : item.priority === 'low'
              ? 'amber'
              : 'cyan',
        due: formatDate(item.due_date),
        assignee: item.assignee_id === user.id ? 'AD' : 'AD',
        description: item.description || '',
      }))

      setProjectItems(mappedProjects)
      setTaskItems(mappedTasks)

      setTaskStatuses(
        Object.fromEntries(
          (tasks || []).map((item: any) => [
            item.id,
            item.status as TaskStatus,
          ])
        )
      )
    } catch (error) {
      console.error('Could not load Orbit workspace:', error)

      setDatabaseError(
        error instanceof Error
          ? error.message
          : 'Could not load workspace data.'
      )
    } finally {
      setLoadingWorkspace(false)
    }
  }

  useEffect(() => {
    void loadWorkspaceData()
  }, [])

  const [selectedProject, setSelectedProject] = useState<Project | null>(null)

  // Task creation
  const [showTaskForm, setShowTaskForm] = useState(false)
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [newTaskProject, setNewTaskProject] = useState('')
  const [newTaskDescription, setNewTaskDescription] = useState('')
  const [newTaskPriority, setNewTaskPriority] = useState('Medium')
  const [newTaskAssignee, setNewTaskAssignee] = useState('AD')
  const [newTaskDue, setNewTaskDue] = useState('')

  // Project creation
  const [showProjectForm, setShowProjectForm] = useState(false)
  const [newProjectName, setNewProjectName] = useState('')
  const [newProjectDescription, setNewProjectDescription] = useState('')
  const [newProjectDeadline, setNewProjectDeadline] = useState('')
  const [newProjectColor, setNewProjectColor] = useState('#8b5cf6')

  // Project searching and filtering
  const [projectSearch, setProjectSearch] = useState('')
  const [projectFilter, setProjectFilter] = useState('All')

  // Save task status changes to Supabase.
  const updateTaskStatus = async (
    taskId: string,
    newStatus: TaskStatus
  ) => {
    setTaskStatuses((previous) => ({
      ...previous,
      [taskId]: newStatus,
    }))

    const { error } = await supabase
      .from('tasks')
      .update({ status: newStatus })
      .eq('id', taskId)

    if (error) {
      console.error('Could not update task status:', error)
      setDatabaseError(error.message)
      void loadWorkspaceData()
    }
  }

  const toggleTask = (taskId: string) => {
    const currentStatus = taskStatuses[taskId] ?? 'todo'

    void updateTaskStatus(
      taskId,
      currentStatus === 'done' ? 'todo' : 'done'
    )
  }

  // Create tasks in the selected Supabase workspace.
  const addTask = async () => {
    if (!newTaskTitle.trim() || !workspaceId || !currentUserId) return

    const project =
      projectItems.find((item) => item.id === newTaskProject) ||
      selectedProject ||
      projectItems[0]

    if (!project) {
      setDatabaseError('Create a project before adding a task.')
      return
    }

    const priority = newTaskPriority.toLowerCase()

    const { error } = await supabase.from('tasks').insert({
      workspace_id: workspaceId,
      project_id: project.id,
      title: newTaskTitle.trim(),
      description: newTaskDescription.trim() || null,
      status: 'todo',
      priority: ['low', 'medium', 'high', 'urgent'].includes(priority)
        ? priority
        : 'medium',
      due_date: newTaskDue || null,
      assignee_id: null,
      created_by: currentUserId,
    })

    if (error) {
      setDatabaseError(error.message)
      return
    }

    setNewTaskTitle('')
    setNewTaskDescription('')
    setNewTaskPriority('Medium')
    setNewTaskAssignee('AD')
    setNewTaskDue('')
    setShowTaskForm(false)

    await loadWorkspaceData()
  }

  // Create projects in Supabase.
  const addProject = async () => {
    if (!newProjectName.trim() || !workspaceId || !currentUserId) return

    const { error } = await supabase.from('projects').insert({
      workspace_id: workspaceId,
      name: newProjectName.trim(),
      description: newProjectDescription.trim() || null,
      color: newProjectColor,
      status: 'active',
      created_by: currentUserId,
    })

    if (error) {
      setDatabaseError(error.message)
      return
    }

    setNewProjectName('')
    setNewProjectDescription('')
    setNewProjectDeadline('')
    setNewProjectColor('#8b5cf6')
    setShowProjectForm(false)

    await loadWorkspaceData()
  }

  const openProject = (project: Project) => {
    setSelectedProject(project)
    setActiveNav('Projects')
  }

  const goBackToProjects = () => {
    setSelectedProject(null)
    setActiveNav('Projects')
  }

  // Global task statistics.
  const completedCount = taskItems.filter(
    (task) => (taskStatuses[getTaskId(task)] ?? 'todo') === 'done'
  ).length

  const remainingCount = taskItems.length - completedCount

  // Calculate live project progress from actual task data.
  const liveProjectItems: Project[] = projectItems.map((project) => {
    const projectTasks = taskItems.filter(
      (task) => task.projectId === project.id
    )

    const completed = projectTasks.filter(
      (task) => (taskStatuses[getTaskId(task)] ?? 'todo') === 'done'
    ).length

    const progress =
      projectTasks.length > 0
        ? Math.round((completed / projectTasks.length) * 100)
        : 0

    return {
      ...project,
      progress,
      tasks: `${completed} / ${projectTasks.length} tasks`,
    }
  })

  const filteredProjects = liveProjectItems.filter((project) => {
    const matchesSearch =
      project.name.toLowerCase().includes(projectSearch.toLowerCase()) ||
      project.description.toLowerCase().includes(projectSearch.toLowerCase())

    const matchesFilter =
      projectFilter === 'All' ||
      (projectFilter === 'Active' && project.status === 'Active') ||
      (projectFilter === 'Completed' && project.status === 'Completed')

    return matchesSearch && matchesFilter
  })

  // Tasks belonging to the selected project.
  const selectedProjectTasks = selectedProject
    ? taskItems.filter((task) => task.projectId === selectedProject.id)
    : []

  const selectedProjectCompleted = selectedProjectTasks.filter(
    (task) => (taskStatuses[getTaskId(task)] ?? 'todo') === 'done'
  ).length

  const selectedProjectProgress =
    selectedProjectTasks.length > 0
      ? Math.round(
          (selectedProjectCompleted / selectedProjectTasks.length) * 100
        )
      : 0

  // Convert dashboard tasks into Kanban board tasks.
  const kanbanTasks: BoardTask[] = selectedProjectTasks.map((task) => {
    const member = getMember(task.assignee)
    const taskId = getTaskId(task)

    return {
      id: taskId,
      title: task.title,
      description: task.description || `Task for ${task.project}`,
      status: taskStatuses[taskId] ?? 'todo',
      priority: (task.priority === 'Urgent'
        ? 'High'
        : task.priority) as 'High' | 'Medium' | 'Low',
      assignee: member.name,
      initials: member.id,
      dueDate: task.due,
    }
  })

  // Kanban updates the same status state used by the Dashboard.
  const handleKanbanStatusChange = (
    taskId: string,
    status: TaskStatus
  ) => {
    void updateTaskStatus(taskId, status)
  }

  return (
    <div className="orbit-app">
      {databaseError && (
        <div
          role="alert"
          style={{
            position: 'fixed',
            top: 12,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 1000,
            background: '#3b1f2b',
            color: '#fff',
            padding: '10px 16px',
            borderRadius: 10,
            maxWidth: '90vw',
          }}
        >
          {databaseError}
          <button
            onClick={() => setDatabaseError('')}
            style={{ marginLeft: 12 }}
          >
            ×
          </button>
        </div>
      )}

      {loadingWorkspace && (
        <div
          style={{
            position: 'fixed',
            bottom: 18,
            right: 18,
            zIndex: 1000,
            background: '#24212f',
            color: '#fff',
            padding: '9px 14px',
            borderRadius: 10,
          }}
        >
          Loading your workspace…
        </div>
      )}

      <motion.aside
        className="orbit-sidebar"
        initial={{ x: -35, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.55, ease: 'easeOut' }}
      >
        <div className="orbit-brand">
          <div className="orbit-brand-icon">
            <Orbit size={22} />
          </div>
          <span>orbit</span>
        </div>

        <button className="workspace-switcher">
          <div className="workspace-avatar">O</div>
          <div className="workspace-info">
            <strong>Orbit Labs</strong>
            <span>Free workspace</span>
          </div>
          <ChevronDown size={15} />
        </button>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="orbit-navigation">
          {navigation.map((item) => {
            const Icon = item.icon
            const active = activeNav === item.label

            return (
              <button
                key={item.label}
                className={`nav-item ${active ? 'active' : ''}`}
                onClick={() => {
                  setActiveNav(item.label)
                  setSelectedProject(null)
                }}
              >
                <Icon size={17} />
                <span>{item.label}</span>

                {item.label === 'My Tasks' && (
                  <span className="nav-count">{remainingCount}</span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="sidebar-label projects-label">
          YOUR PROJECTS
          <button
            aria-label="Add project"
            onClick={() => {
              setSelectedProject(null)
              setActiveNav('Projects')
              setShowProjectForm(true)
            }}
          >
            <Plus size={14} />
          </button>
        </div>

        {liveProjectItems.slice(0, 5).map((project) => (
          <button
            className="sidebar-project"
            key={project.name}
            onClick={() => openProject(project)}
          >
            <span
              className="sidebar-project-dot"
              style={{ background: project.color }}
            />
            {project.name}
          </button>
        ))}

        <div className="sidebar-bottom">
          <button
            className={`nav-item ${activeNav === 'Settings' ? 'active' : ''}`}
            onClick={() => {
              setActiveNav('Settings')
              setSelectedProject(null)
            }}
          >
            <Settings size={17} />
            <span>Settings</span>
          </button>

          <div className="sidebar-profile">
            <Avatar initials="AD" color="#c4b5fd" />
            <div>
              <strong>{currentUserName}</strong>
              <span>Personal account</span>
            </div>
            <MoreHorizontal size={17} />
          </div>
        </div>
      </motion.aside>

      <main className="orbit-main">
        <header className="orbit-topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-separator">/</span>
            <strong>
              {selectedProject ? selectedProject.name : activeNav}
            </strong>
          </div>

          <div className="topbar-actions">
            <button className="search-button">
              <Search size={16} />
              <span>Search anything...</span>
              <kbd>
                <Command size={11} /> K
              </kbd>
            </button>

            <button className="icon-button notification-button">
              <Bell size={17} />
              <span className="notification-dot" />
            </button>

            <Avatar initials="AD" color="#c4b5fd" />
          </div>
        </header>

        <div className="dashboard-content">
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedProject ? `project-${selectedProject.name}` : activeNav}
              className="dashboard-page"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              {/* PROJECT WORKSPACE */}

              {selectedProject ? (
                <div className="project-workspace">
                  <button className="text-button" onClick={goBackToProjects}>
                    <ArrowRight
                      size={15}
                      style={{ transform: 'rotate(180deg)' }}
                    />
                    Back to projects
                  </button>

                  <div className="project-workspace-header">
                    <div>
                      <div className="welcome-eyebrow">
                        <Sparkles size={14} />
                        PROJECT WORKSPACE
                      </div>

                      <h1>
                        {selectedProject.name} <span>✦</span>
                      </h1>

                      <p>{selectedProject.description}</p>
                    </div>

                    <button
                      className="create-button"
                      onClick={() => {
                        setNewTaskProject(selectedProject.id)
                        setShowTaskForm(true)
                      }}
                    >
                      <Plus size={16} />
                      Add project task
                    </button>
                  </div>

                  <div className="project-workspace-stats">
                    <div className="projects-overview-card">
                      <span>Project status</span>
                      <strong>{selectedProject.status}</strong>
                      <small>
                        {selectedProject.status === 'Completed'
                          ? 'Delivered'
                          : 'Currently active'}
                      </small>
                    </div>

                    <div className="projects-overview-card">
                      <span>Deadline</span>
                      <strong>{selectedProject.deadline}</strong>
                      <small>Target completion</small>
                    </div>

                    <div className="projects-overview-card">
                      <span>Team members</span>
                      <strong>{selectedProject.members.length}</strong>
                      <small>Assigned to project</small>
                    </div>

                    <div className="projects-overview-card">
                      <span>Project progress</span>
                      <strong>{selectedProjectProgress}%</strong>
                      <small>
                        {selectedProjectTasks.length > 0
                          ? `${selectedProjectCompleted} of ${selectedProjectTasks.length} tasks completed`
                          : 'No tasks added yet'}
                      </small>
                    </div>
                  </div>

                  <section className="dashboard-panel project-workspace-panel">
                    <KanbanBoard
                      tasks={kanbanTasks}
                      onStatusChange={handleKanbanStatusChange}
                      onAddTask={() => {
                        setNewTaskProject(selectedProject.id)
                        setShowTaskForm(true)
                      }}
                    />
                  </section>

                  <section className="dashboard-panel project-workspace-panel">
                    <div className="panel-header">
                      <div>
                        <h2>Project team</h2>
                        <p>People collaborating on this project</p>
                      </div>
                    </div>

                    <div className="sample-team-grid">
                      {selectedProject.members.map((memberId) => {
                        const member = getMember(memberId)

                        return (
                          <div
                            className="sample-member-card"
                            key={memberId}
                          >
                            <Avatar
                              initials={member.id}
                              color={member.color}
                            />
                            <div>
                              <strong>{member.name}</strong>
                              <span>{member.role}</span>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </section>
                </div>
              ) : activeNav === 'Projects' ? (
                <div className="projects-page">
                  <div className="projects-page-heading">
                    <div>
                      <div className="welcome-eyebrow">
                        <Sparkles size={14} />
                        PROJECT WORKSPACE
                      </div>
                      <h1>
                        Your projects <span>✦</span>
                      </h1>
                      <p>
                        Organize your work, collaborate, and keep everything
                        moving.
                      </p>
                    </div>

                    <button
                      className="create-button"
                      onClick={() => setShowProjectForm(true)}
                    >
                      <Plus size={16} />
                      New project
                    </button>
                  </div>

                  <div className="projects-overview-grid">
                    <div className="projects-overview-card">
                      <span>Total projects</span>
                      <strong>{projectItems.length}</strong>
                      <small>Across your workspace</small>
                    </div>

                    <div className="projects-overview-card">
                      <span>Active projects</span>
                      <strong>
                        {projectItems.filter((p) => p.status === 'Active').length}
                      </strong>
                      <small>Currently in progress</small>
                    </div>

                    <div className="projects-overview-card">
                      <span>Completed</span>
                      <strong>
                        {projectItems.filter((p) => p.status === 'Completed').length}
                      </strong>
                      <small>Successfully delivered</small>
                    </div>

                    <div className="projects-overview-card">
                      <span>Team members</span>
                      <strong>{workspaceMembers.length}</strong>
                      <small>Real workspace members</small>
                    </div>
                  </div>

                  <div className="projects-toolbar">
                    <div className="projects-search">
                      <Search size={16} />
                      <input
                        placeholder="Search projects..."
                        value={projectSearch}
                        onChange={(event) => setProjectSearch(event.target.value)}
                      />

                      {projectSearch && (
                        <button
                          onClick={() => setProjectSearch('')}
                          aria-label="Clear search"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>

                    <div className="projects-filter">
                      <Filter size={15} />
                      {['All', 'Active', 'Completed'].map((filter) => (
                        <button
                          key={filter}
                          className={projectFilter === filter ? 'selected' : ''}
                          onClick={() => setProjectFilter(filter)}
                        >
                          {filter}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="projects-grid">
                    {filteredProjects.map((project, index) => (
                      <ProjectCard
                        key={project.name}
                        project={project}
                        index={index}
                        onClick={() => openProject(project)}
                      />
                    ))}
                  </div>

                  {filteredProjects.length === 0 && (
                    <div className="projects-empty-state">
                      <FolderKanban size={30} />
                      <h3>No projects found</h3>
                      <p>Try changing your search or create a new project.</p>
                      <button
                        className="create-button"
                        onClick={() => setShowProjectForm(true)}
                      >
                        <Plus size={15} />
                        Create project
                      </button>
                    </div>
                  )}

                  <div className="projects-page-footer">
                    <span>{filteredProjects.length} projects shown</span>
                    <span>Orbit workspace · Demo data</span>
                  </div>
                </div>
              ) : activeNav === 'Dashboard' ? (
                <>
                  <div className="dashboard-welcome">
                    <div>
                      <div className="welcome-eyebrow">
                        <Sparkles size={14} />
                        YOUR WORKSPACE OVERVIEW
                      </div>

                      <h1>
                        Good evening, {currentUserName} <span>✦</span>
                      </h1>

                      <p>
                        Here's what's happening across your workspace today.
                      </p>
                    </div>

                    <button
                      className="create-button"
                      onClick={() => setShowTaskForm(true)}
                    >
                      <Plus size={16} />
                      Create new
                    </button>
                  </div>

                  <div className="stat-grid">
                    {[
                      {
                        label: 'Total projects',
                        value: String(projectItems.length),
                        change: 'In your workspace',
                        icon: FolderKanban,
                        color: 'purple',
                      },
                      {
                        label: 'Tasks completed',
                        value: String(completedCount),
                        change: `Out of ${taskItems.length} tasks`,
                        icon: CheckSquare,
                        color: 'green',
                      },
                      {
                        label: 'In progress',
                        value: String(remainingCount),
                        change: 'Remaining tasks',
                        icon: Clock3,
                        color: 'cyan',
                      },
                      {
                        label: 'Productivity',
                        value:
                          taskItems.length === 0
                            ? '0%'
                            : `${Math.round(
                                (completedCount / taskItems.length) * 100
                              )}%`,
                        change: 'Task completion rate',
                        icon: Zap,
                        color: 'amber',
                      },
                    ].map((stat, index) => {
                      const Icon = stat.icon

                      return (
                        <motion.div
                          className="stat-card"
                          key={stat.label}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.08 }}
                          whileHover={{ y: -4 }}
                        >
                          <div className={`stat-icon ${stat.color}`}>
                            <Icon size={18} />
                          </div>
                          <span className="stat-label">{stat.label}</span>
                          <div className="stat-value">{stat.value}</div>
                          <span className="stat-change">{stat.change}</span>
                        </motion.div>
                      )
                    })}
                  </div>

                  <div className="dashboard-columns">
                    <section className="dashboard-panel projects-panel">
                      <div className="panel-header">
                        <div>
                          <h2>Projects</h2>
                          <p>Your team's active projects</p>
                        </div>
                        <button
                          className="text-button"
                          onClick={() => {
                            setSelectedProject(null)
                            setActiveNav('Projects')
                          }}
                        >
                          View all <ArrowRight size={14} />
                        </button>
                      </div>

                      <div className="project-list">
                        {liveProjectItems.slice(0, 3).map((project, index) => (
                          <ProjectCard
                            key={project.name}
                            project={project}
                            index={index}
                            onClick={() => openProject(project)}
                          />
                        ))}
                      </div>
                    </section>

                    <section className="dashboard-panel tasks-panel">
                      <div className="panel-header">
                        <div>
                          <h2>My tasks</h2>
                          <p>Things that need your attention</p>
                        </div>
                        <button
                          className="text-button"
                          onClick={() => {
                            setSelectedProject(null)
                            setActiveNav('My Tasks')
                          }}
                        >
                          View all <ArrowRight size={14} />
                        </button>
                      </div>

                      <div className="task-list">
                        {taskItems.map((task, index) => {
                          const taskId = getTaskId(task)
                          const completed =
                            (taskStatuses[taskId] ?? 'todo') === 'done'

                          return (
                            <motion.div
                              className={`task-row ${
                                completed ? 'task-completed' : ''
                              }`}
                              key={taskId}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: 0.25 + index * 0.07 }}
                            >
                              <button
                                className={`task-checkbox ${
                                  completed ? 'checked' : ''
                                }`}
                                onClick={() => toggleTask(taskId)}
                                aria-label={`Toggle ${task.title}`}
                              >
                                {completed && <CheckSquare size={13} />}
                              </button>

                              <div className="task-row-info">
                                <strong>{task.title}</strong>
                                <span>{task.project}</span>
                              </div>

                              <span className={`priority-tag ${task.color}`}>
                                {task.priority}
                              </span>
                            </motion.div>
                          )
                        })}
                      </div>

                      <button
                        className="add-task-button"
                        onClick={() => setShowTaskForm(true)}
                      >
                        <Plus size={15} />
                        Add a task
                      </button>
                    </section>
                  </div>

                  <section className="dashboard-panel activity-panel">
                    <div className="panel-header">
                      <div>
                        <h2>Recent activity</h2>
                        <p>Stay in the loop with your team</p>
                      </div>
                      <button className="text-button">
                        Activity feed <ArrowUpRight size={14} />
                      </button>
                    </div>

                    <div className="activity-list">
                      {activity.map((item, index) => (
                        <motion.div
                          className="activity-row"
                          key={item.detail}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.4 + index * 0.1 }}
                        >
                          <Avatar
                            initials={item.initials}
                            color={item.color}
                          />
                          <div className="activity-description">
                            <span>
                              {item.text} <strong>{item.detail}</strong>
                            </span>
                            <small>{item.time}</small>
                          </div>
                          <Circle size={7} className="activity-indicator" />
                        </motion.div>
                      ))}
                    </div>
                  </section>

                  <div className="dashboard-footer">
                    <span>Orbit workspace</span>
                    <span>Everything is moving ✦</span>
                  </div>
                </>
              ) : (
                <div className="orbit-placeholder-page">
                  <div className="placeholder-icon">
                    {activeNav === 'My Tasks' && <CheckSquare size={25} />}
                    {activeNav === 'Documents' && <FileText size={25} />}
                    {activeNav === 'Team' && <Users size={25} />}
                    {activeNav === 'Analytics' && <BarChart3 size={25} />}
                    {activeNav === 'Settings' && <Settings size={25} />}
                  </div>

                  <div className="welcome-eyebrow">
                    <Sparkles size={14} />
                    ORBIT WORKSPACE
                  </div>

                  <h1>{activeNav}</h1>

                  <p>
                    {activeNav === 'Team'
                      ? 'Manage the people collaborating in your workspace.'
                      : 'This module is coming next. Your workspace is ready for it.'}
                  </p>

                  {activeNav === 'Team' && (
                    <div style={{ width: '100%', marginTop: 30 }}>
                      <div className="projects-overview-grid">
                        <div className="projects-overview-card">
                          <span>Total team members</span>
                          <strong>{workspaceMembers.length}</strong>
                          <small>Real workspace members</small>
                        </div>

                        <div className="projects-overview-card">
                          <span>Workspace owners</span>
                          <strong>
                            {
                              workspaceMembers.filter(
                                (member) =>
                                  member.role.toLowerCase() === 'owner'
                              ).length
                            }
                          </strong>
                          <small>Workspace ownership</small>
                        </div>
                      </div>

                      {workspaceMembers.length > 0 ? (
                        <div className="sample-team-grid">
                          {workspaceMembers.map((member) => {
                            const initials = member.name
                              .split(' ')
                              .map((part) => part[0])
                              .join('')
                              .slice(0, 2)
                              .toUpperCase()

                            return (
                              <div
                                className="sample-member-card"
                                key={member.id}
                              >
                                <Avatar
                                  initials={initials}
                                  color={member.color}
                                />

                                <div>
                                  <strong>{member.name}</strong>
                                  <span>{member.role}</span>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      ) : (
                        <div className="projects-empty-state">
                          <Users size={30} />
                          <h3>No team members yet</h3>
                          <p>
                            Your workspace members will appear here when they
                            join.
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {activeNav === 'My Tasks' && (
                    <div className="placeholder-task-list">
                      {taskItems.map((task) => {
                        const taskId = getTaskId(task)
                        const completed =
                          (taskStatuses[taskId] ?? 'todo') === 'done'
                        const member = getMember(task.assignee)

                        return (
                          <div
                            className="placeholder-task-row"
                            key={taskId}
                          >
                            <button
                              className={`task-checkbox ${
                                completed ? 'checked' : ''
                              }`}
                              onClick={() => toggleTask(taskId)}
                            >
                              {completed && <CheckSquare size={13} />}
                            </button>

                            <div className="task-row-info">
                              <strong>{task.title}</strong>
                              <span>
                                {task.project} · Due {task.due}
                              </span>
                            </div>

                            <Avatar
                              initials={member.id}
                              color={member.color}
                            />
                          </div>
                        )
                      })}

                      <button
                        className="add-task-button"
                        onClick={() => setShowTaskForm(true)}
                      >
                        <Plus size={15} />
                        Add a task
                      </button>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* CREATE TASK MODAL */}

      <AnimatePresence>
        {showTaskForm && (
          <motion.div
            className="task-modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowTaskForm(false)}
          >
            <motion.div
              className="task-modal"
              initial={{ opacity: 0, scale: 0.9, y: 25 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 25 }}
              transition={{ duration: 0.25 }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="task-modal-header">
                <div>
                  <span className="task-modal-eyebrow">
                    <Sparkles size={13} />
                    NEW TASK
                  </span>
                  <h2>Create a task</h2>
                  <p>Add something new to your team's workflow.</p>
                </div>

                <button
                  className="task-modal-close"
                  onClick={() => setShowTaskForm(false)}
                >
                  ×
                </button>
              </div>

              <form
                onSubmit={(event) => {
                  event.preventDefault()
                  addTask()
                }}
              >
                <label className="task-form-label">Task name</label>

                <input
                  className="task-form-input"
                  placeholder="What needs to be done?"
                  value={newTaskTitle}
                  onChange={(event) => setNewTaskTitle(event.target.value)}
                  autoFocus
                />

                <label className="task-form-label">Description</label>

                <textarea
                  className="task-form-input project-description-input"
                  placeholder="Describe the task..."
                  value={newTaskDescription}
                  onChange={(event) =>
                    setNewTaskDescription(event.target.value)
                  }
                />

                <label className="task-form-label">Project</label>

                <select
                  className="task-form-input"
                  value={
                    newTaskProject ||
                    selectedProject?.id ||
                    projectItems[0]?.id ||
                    ''
                  }
                  onChange={(event) => setNewTaskProject(event.target.value)}
                >
                  {projectItems.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>

                <label className="task-form-label">Priority</label>

                <select
                  className="task-form-input"
                  value={newTaskPriority}
                  onChange={(event) => setNewTaskPriority(event.target.value)}
                >
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                  <option>Urgent</option>
                </select>

                <label className="task-form-label">Assignee</label>

                <select
                  className="task-form-input"
                  value={newTaskAssignee}
                  onChange={(event) => setNewTaskAssignee(event.target.value)}
                >
                  {teamMembers.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>

                <label className="task-form-label">Due date</label>

                <input
                  className="task-form-input"
                  type="date"
                  value={newTaskDue}
                  onChange={(event) => setNewTaskDue(event.target.value)}
                />

                <div className="task-modal-actions">
                  <button
                    type="button"
                    className="task-cancel-button"
                    onClick={() => setShowTaskForm(false)}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="task-submit-button"
                    disabled={!newTaskTitle.trim()}
                  >
                    <Plus size={15} />
                    Create task
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CREATE PROJECT MODAL */}

      <AnimatePresence>
        {showProjectForm && (
          <motion.div
            className="task-modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowProjectForm(false)}
          >
            <motion.div
              className="task-modal project-modal"
              initial={{ opacity: 0, scale: 0.9, y: 25 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 25 }}
              transition={{ duration: 0.25 }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="task-modal-header">
                <div>
                  <span className="task-modal-eyebrow">
                    <Sparkles size={13} />
                    NEW PROJECT
                  </span>
                  <h2>Create a project</h2>
                  <p>Bring your next big idea into Orbit.</p>
                </div>

                <button
                  className="task-modal-close"
                  onClick={() => setShowProjectForm(false)}
                >
                  ×
                </button>
              </div>

              <form
                onSubmit={(event) => {
                  event.preventDefault()
                  addProject()
                }}
              >
                <label className="task-form-label">Project name</label>

                <input
                  className="task-form-input"
                  placeholder="e.g. Product launch"
                  value={newProjectName}
                  onChange={(event) => setNewProjectName(event.target.value)}
                  autoFocus
                />

                <label className="task-form-label">Description</label>

                <textarea
                  className="task-form-input project-description-input"
                  placeholder="What are you building?"
                  value={newProjectDescription}
                  onChange={(event) =>
                    setNewProjectDescription(event.target.value)
                  }
                />

                <label className="task-form-label">Deadline</label>

                <input
                  className="task-form-input"
                  type="date"
                  value={newProjectDeadline}
                  onChange={(event) =>
                    setNewProjectDeadline(event.target.value)
                  }
                />

                <label className="task-form-label">Project color</label>

                <div className="project-color-options">
                  {[
                    '#8b5cf6',
                    '#06b6d4',
                    '#f59e0b',
                    '#ec4899',
                    '#22c55e',
                    '#3b82f6',
                  ].map((color) => (
                    <button
                      type="button"
                      key={color}
                      className={`project-color-option ${
                        newProjectColor === color ? 'selected' : ''
                      }`}
                      style={{ background: color }}
                      onClick={() => setNewProjectColor(color)}
                      aria-label={`Select ${color}`}
                    />
                  ))}
                </div>

                <div className="project-demo-members">
                  <label className="task-form-label">Team members</label>

                  <div className="project-members">
                    {['AD', 'JD', 'AK'].map((member) => (
                      <Avatar
                        key={member}
                        initials={member}
                        color={getMember(member).color}
                      />
                    ))}
                    <span>Assigned sample team</span>
                  </div>
                </div>

                <div className="task-modal-actions">
                  <button
                    type="button"
                    className="task-cancel-button"
                    onClick={() => setShowProjectForm(false)}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="task-submit-button"
                    disabled={!newProjectName.trim()}
                  >
                    <Plus size={15} />
                    Create project
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
