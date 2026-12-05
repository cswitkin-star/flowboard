import type { Board, CardData } from '../types'

export const makeCard = (over: Partial<CardData> = {}): CardData => ({
  id: 'card-1',
  boardId: 'board-1',
  title: 'Write tests',
  description: '',
  priority: 'Medium',
  dueDate: '',
  column: 'todo',
  ...over,
})

export const makeBoard = (over: Partial<Board> = {}): Board => ({
  id: 'board-1',
  name: 'Roadmap',
  createdAt: '2026-01-02T00:00:00Z',
  ...over,
})
