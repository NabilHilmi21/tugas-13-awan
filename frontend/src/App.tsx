import { useCallback, useEffect, useRef } from 'react'
import { create } from 'zustand'
import { api } from '@/lib/api'
import { env } from '@/config/env'
import { Plus, Trash2, Edit2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardAction } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DndContext, useDraggable, useDroppable, DragOverlay, DragStartEvent, DragEndEvent, pointerWithin } from '@dnd-kit/core'

type Task = {
  id: string
  title: string
  description: string
  assignee: string
  status: 'TODO' | 'IN_PROGRESS' | 'DONE'
  created_at: string
  updated_at: string
}

type NewTaskForm = {
  title: string
  description: string
  assignee: string
  status: 'TODO' | 'IN_PROGRESS' | 'DONE'
}

type TaskStore = {
  tasks: Task[]
  isAddOpen: boolean
  newTask: NewTaskForm
  isEditOpen: boolean
  editTask: Task | null
  draggingId: string | null
  
  setTasks: (tasks: Task[]) => void
  setIsAddOpen: (isOpen: boolean) => void
  setNewTask: (task: NewTaskForm) => void
  setIsEditOpen: (isOpen: boolean) => void
  setEditTask: (task: Task | null) => void
  setDraggingId: (id: string | null) => void
}

const useStore = create<TaskStore>((set) => ({
  tasks: [],
  isAddOpen: false,
  newTask: { title: '', description: '', assignee: '', status: 'TODO' },
  isEditOpen: false,
  editTask: null,
  draggingId: null,

  setTasks: (tasks) => set({ tasks }),
  setIsAddOpen: (isOpen) => set({ isAddOpen: isOpen }),
  setNewTask: (newTask) => set({ newTask }),
  setIsEditOpen: (isOpen) => set({ isEditOpen: isOpen }),
  setEditTask: (editTask) => set({ editTask }),
  setDraggingId: (draggingId) => set({ draggingId })
}))

type TaskCardProps = {
  task: Task
  isOverlay?: boolean
  onEdit: (task: Task) => void
  onDelete: (id: string) => void
  onStatusChange: (id: string, status: string) => void
}

function TaskCard({ task, isOverlay = false, onEdit, onDelete, onStatusChange }: TaskCardProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: task.id,
    data: { task }
  })

  const borderStyle = 
    task.status === 'TODO' ? 'border-l-2 border-l-slate-500/40' :
    task.status === 'IN_PROGRESS' ? 'border-l-2 border-l-orange-500/40' :
    'border-l-2 border-l-emerald-500/40'

  const draggingClass = isDragging && !isOverlay ? 'opacity-30 border-dashed scale-95' : ''
  const overlayClass = isOverlay ? 'shadow-2xl scale-105 rotate-2 cursor-grabbing bg-background z-50' : 'cursor-grab hover:shadow-md'

  return (
    <Card 
      ref={!isOverlay ? setNodeRef : undefined}
      {...(!isOverlay ? listeners : {})}
      {...(!isOverlay ? attributes : {})}
      size="sm" 
      className={`transition-all select-none ${draggingClass} ${overlayClass} ${borderStyle}`}
    >
      <CardHeader>
        <CardTitle>{task.title}</CardTitle>
        <CardAction>
          <div className="flex gap-0.5 shrink-0" onPointerDown={e => e.stopPropagation()}>
            <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-foreground" onClick={() => onEdit(task)}>
              <Edit2 className="size-3.5" />
            </Button>
            <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-destructive" onClick={() => onDelete(task.id)}>
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </CardAction>
        {task.description && (
          <CardDescription className="line-clamp-2">{task.description}</CardDescription>
        )}
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between gap-2" onPointerDown={e => e.stopPropagation()}>
          <Badge variant="secondary" className="font-medium text-[10px] truncate max-w-[120px]" title={task.assignee || 'Unassigned'}>
            {task.assignee || 'Unassigned'}
          </Badge>
          <Select 
            value={task.status} 
            onValueChange={(val) => { if (val) onStatusChange(task.id, val) }}
          >
            <SelectTrigger className="w-[125px] h-6 text-[11px] font-medium">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TODO">To Do</SelectItem>
              <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
              <SelectItem value="DONE">Done</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  )
}

function Column({ status, title, tasks, onEdit, onDelete, onStatusChange }: { status: string, title: string, tasks: Task[], onEdit: any, onDelete: any, onStatusChange: any }) {
  const { setNodeRef, isOver } = useDroppable({ id: status })

  const borderTop = 
    status === 'TODO' ? 'border-t-slate-500/30' :
    status === 'IN_PROGRESS' ? 'border-t-orange-500/30' :
    'border-t-emerald-500/30'

  return (
    <div 
      ref={setNodeRef}
      className={`bg-muted/30 border-t-2 ${borderTop} border-x border-b rounded-b-xl rounded-t-sm p-3 min-h-[400px] flex flex-col gap-3 transition-colors ${isOver ? 'bg-muted/50 ring-2 ring-primary/20' : 'hover:bg-muted/40'}`}
    >
      <div className="flex items-center justify-between pb-1">
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
        <Badge variant="secondary" className="px-2 py-0 text-xs font-semibold">{tasks.length}</Badge>
      </div>
      <div className="flex flex-col gap-2.5">
        {tasks.map(t => (
          <TaskCard 
            key={t.id} 
            task={t} 
            onEdit={onEdit} 
            onDelete={onDelete} 
            onStatusChange={onStatusChange} 
          />
        ))}
      </div>
    </div>
  )
}

export default function App() {
  const { 
    tasks, setTasks, 
    isAddOpen, setIsAddOpen, 
    newTask, setNewTask, 
    isEditOpen, setIsEditOpen, 
    editTask, setEditTask,
    draggingId, setDraggingId
  } = useStore()

  const requestSeqRef = useRef(0)

  const fetchTasks = useCallback(async () => {
    const seq = ++requestSeqRef.current
    try {
      const res = await api.get('/tasks')
      if (seq === requestSeqRef.current && Array.isArray(res.data)) {
        setTasks(res.data)
      }
    } catch (error) {
      console.error('Failed to fetch tasks', error)
    }
  }, [setTasks])

  useEffect(() => {
    document.title = env.appTitle
  }, [])

  useEffect(() => {
    fetchTasks()
    const interval = setInterval(fetchTasks, env.pollIntervalMs)
    return () => clearInterval(interval)
  }, [fetchTasks])

  const handleAddTask = async () => {
    if (!newTask.title.trim()) return
    try {
      await api.post('/tasks', { ...newTask, title: newTask.title.trim() })
      setIsAddOpen(false)
      setNewTask({ title: '', description: '', assignee: '', status: 'TODO' })
      fetchTasks()
    } catch (error) {
      console.error('Failed to add task', error)
    }
  }

  const handleUpdateTask = async () => {
    if (!editTask || !editTask.title.trim()) return
    try {
      await api.put(`/tasks/${editTask.id}`, {
        ...editTask,
        title: editTask.title.trim(),
      })
      setIsEditOpen(false)
      setEditTask(null)
      fetchTasks()
    } catch (error) {
      console.error('Failed to update task', error)
    }
  }

  const handleDeleteTask = async (id: string) => {
    try {
      await api.delete(`/tasks/${id}`)
      fetchTasks()
    } catch (error) {
      console.error('Failed to delete task', error)
    }
  }

  const handleStatusChange = async (id: string, newStatus: string) => {
    requestSeqRef.current += 1
    try {
      const currentTasks = useStore.getState().tasks
      setTasks(currentTasks.map(t => t.id === id ? { ...t, status: newStatus as Task['status'] } : t))
      await api.patch(`/tasks/${id}/status`, { status: newStatus })
      fetchTasks()
    } catch (error) {
      console.error('Failed to change status', error)
      fetchTasks() // Revert on failure
    }
  }

  const handleDragStart = (event: DragStartEvent) => {
    setDraggingId(event.active.id as string)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    setDraggingId(null)
    const { active, over } = event
    
    if (over && active.id) {
      const taskId = active.id as string
      const newStatus = over.id as string
      const task = tasks.find(t => t.id === taskId)
      
      if (task && task.status !== newStatus) {
        handleStatusChange(taskId, newStatus)
      }
    }
  }

  const onEdit = (task: Task) => {
    setEditTask(task)
    setIsEditOpen(true)
  }

  const todos = tasks.filter(t => t.status === 'TODO')
  const inProgress = tasks.filter(t => t.status === 'IN_PROGRESS')
  const done = tasks.filter(t => t.status === 'DONE')
  const activeTask = draggingId ? tasks.find(t => t.id === draggingId) : null

  return (
    <div className="min-h-screen bg-background p-4 md:py-8 md:px-6 font-sans text-foreground">
      <header className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">{env.appTitle}</h1>
          <p className="text-md text-muted-foreground mt-0.5">{env.appSubtitle}</p>
        </div>
        
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger render={<Button className="gap-2 font-medium" />}>
            <Plus className="h-4 w-4" /> Add Task
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle className="text-lg">Add New Task</DialogTitle>
              <DialogDescription>Create a new task for your team.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-3">
              <div className="grid gap-1.5">
                <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">Title</label>
                <Input value={newTask.title} onChange={e => setNewTask({...newTask, title: e.target.value})} placeholder="e.g. Design Banner" />
              </div>
              <div className="grid gap-1.5">
                <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">Description</label>
                <Input value={newTask.description} onChange={e => setNewTask({...newTask, description: e.target.value})} placeholder="e.g. 3x4 format for IG" />
              </div>
              <div className="grid gap-1.5">
                <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">Assignee</label>
                <Input value={newTask.assignee} onChange={e => setNewTask({...newTask, assignee: e.target.value})} placeholder="e.g. Alice" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
              <Button onClick={handleAddTask}>Save Task</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </header>

      <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd} collisionDetection={pointerWithin}>
        <main className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5">
          <Column status="TODO" title="To Do" tasks={todos} onEdit={onEdit} onDelete={handleDeleteTask} onStatusChange={handleStatusChange} />
          <Column status="IN_PROGRESS" title="In Progress" tasks={inProgress} onEdit={onEdit} onDelete={handleDeleteTask} onStatusChange={handleStatusChange} />
          <Column status="DONE" title="Done" tasks={done} onEdit={onEdit} onDelete={handleDeleteTask} onStatusChange={handleStatusChange} />
        </main>
        
        <DragOverlay dropAnimation={null}>
          {activeTask ? <TaskCard task={activeTask} isOverlay onEdit={onEdit} onDelete={handleDeleteTask} onStatusChange={handleStatusChange} /> : null}
        </DragOverlay>
      </DndContext>

      {/* Edit Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="text-lg">Edit Task</DialogTitle>
            <DialogDescription>Modify your task details here.</DialogDescription>
          </DialogHeader>
          {editTask && (
            <div className="grid gap-4 py-3">
              <div className="grid gap-1.5">
                <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">Title</label>
                <Input value={editTask.title} onChange={e => setEditTask({...editTask, title: e.target.value})} />
              </div>
              <div className="grid gap-1.5">
                <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">Description</label>
                <Input value={editTask.description || ''} onChange={e => setEditTask({...editTask, description: e.target.value})} />
              </div>
              <div className="grid gap-1.5">
                <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">Assignee</label>
                <Input value={editTask.assignee || ''} onChange={e => setEditTask({...editTask, assignee: e.target.value})} />
              </div>
              <div className="grid gap-1.5">
                <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">Status</label>
                <Select value={editTask.status} onValueChange={(val) => { if (val) setEditTask({ ...editTask, status: val as Task['status'] }) }}>
                  <SelectTrigger>
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TODO">To Do</SelectItem>
                    <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                    <SelectItem value="DONE">Done</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
            <Button onClick={handleUpdateTask}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
