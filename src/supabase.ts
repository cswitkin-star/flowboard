import { createClient } from '@supabase/supabase-js'
import type { Board, CardData, ColumnId, Priority } from './types'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL as string,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string,
)

interface BoardRow { id: string; name: string; created_at: string }
interface CardRow {
  id: string
  board_id: string
  title: string
  description: string
  priority: Priority
  due_date: string | null
  column_id: ColumnId
}

const toBoard = (r: BoardRow): Board => ({ id: r.id, name: r.name, createdAt: r.created_at })

const toCard = (r: CardRow): CardData => ({
  id: r.id,
  boardId: r.board_id,
  title: r.title,
  description: r.description,
  priority: r.priority,
  dueDate: r.due_date ?? '',
  column: r.column_id,
})

const toRow = (c: Partial<CardData>) => ({
  ...(c.title !== undefined && { title: c.title }),
  ...(c.description !== undefined && { description: c.description }),
  ...(c.priority !== undefined && { priority: c.priority }),
  ...(c.dueDate !== undefined && { due_date: c.dueDate || null }),
  ...(c.column !== undefined && { column_id: c.column }),
})

export async function fetchBoards(): Promise<Board[]> {
  const { data, error } = await supabase.from('boards').select('id,name,created_at').order('created_at')
  if (error) throw error
  return (data as BoardRow[]).map(toBoard)
}

export async function fetchBoard(id: string): Promise<Board | null> {
  const { data, error } = await supabase.from('boards').select('id,name,created_at').eq('id', id).maybeSingle()
  if (error) throw error
  return data ? toBoard(data as BoardRow) : null
}

export async function createBoard(name: string): Promise<Board> {
  const { data, error } = await supabase.from('boards').insert({ name }).select('id,name,created_at').single()
  if (error) throw error
  return toBoard(data as BoardRow)
}

export async function fetchCards(boardId: string): Promise<CardData[]> {
  const { data, error } = await supabase.from('cards').select('*').eq('board_id', boardId).order('created_at')
  if (error) throw error
  return (data as CardRow[]).map(toCard)
}

export async function insertCard(card: CardData): Promise<void> {
  const { error } = await supabase.from('cards').insert({ id: card.id, board_id: card.boardId, ...toRow(card) })
  if (error) throw error
}

export async function updateCard(id: string, changes: Partial<CardData>): Promise<void> {
  const { error } = await supabase.from('cards').update(toRow(changes)).eq('id', id)
  if (error) throw error
}

export async function deleteCard(id: string): Promise<void> {
  const { error } = await supabase.from('cards').delete().eq('id', id)
  if (error) throw error
}
