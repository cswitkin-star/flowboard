export type ColumnId = 'backlog' | 'todo' | 'in-progress' | 'done'
export type Priority = 'High' | 'Medium' | 'Low'

export interface Board {
  id: string
  name: string
  createdAt: string
}

export interface CardData {
  id: string
  boardId: string
  title: string
  description: string
  priority: Priority
  dueDate: string
  column: ColumnId
}

export const COLUMNS: { id: ColumnId; label: string }[] = [
  { id: 'backlog', label: 'Backlog' },
  { id: 'todo', label: 'To Do' },
  { id: 'in-progress', label: 'In Progress' },
  { id: 'done', label: 'Done' },
]

export const PRIORITIES: Priority[] = ['High', 'Medium', 'Low']
