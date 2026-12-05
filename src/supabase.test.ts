import { beforeEach, describe, expect, it, vi } from 'vitest'

// Replace the real client: every query chain is recorded and resolves to `result`.
const calls: Array<[string, unknown[]]> = []
let result: { data?: unknown; error?: unknown } = { data: [] }

const chain: Record<string, unknown> = new Proxy(
  {},
  {
    get(_t, prop: string) {
      if (prop === 'then') return (res: (v: unknown) => void) => res(result)
      return (...args: unknown[]) => {
        calls.push([prop, args])
        return chain
      }
    },
  },
)

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({ from: (t: string) => { calls.push(['from', [t]]); return chain } }),
}))

import { createBoard, deleteCard, fetchBoard, fetchBoards, fetchCards, insertCard, updateCard } from './supabase'
import { makeCard } from './test/factories'

beforeEach(() => {
  calls.length = 0
  result = { data: [] }
})

describe('supabase data helpers', () => {
  it('fetchBoards maps rows to boards', async () => {
    result = { data: [{ id: 'b', name: 'N', created_at: 'T' }] }
    expect(await fetchBoards()).toEqual([{ id: 'b', name: 'N', createdAt: 'T' }])
    expect(calls[0]).toEqual(['from', ['boards']])
  })

  it('fetchBoard returns null when missing', async () => {
    result = { data: null }
    expect(await fetchBoard('x')).toBeNull()
    expect(calls).toContainEqual(['eq', ['id', 'x']])
  })

  it('createBoard inserts only the name', async () => {
    result = { data: { id: 'b', name: 'N', created_at: 'T' } }
    expect((await createBoard('N')).name).toBe('N')
    expect(calls).toContainEqual(['insert', [{ name: 'N' }]])
  })

  it('fetchCards maps snake_case rows and null due dates', async () => {
    result = { data: [{ id: 'c', board_id: 'b', title: 't', description: 'd', priority: 'High', due_date: null, column_id: 'done' }] }
    expect(await fetchCards('b')).toEqual([
      { id: 'c', boardId: 'b', title: 't', description: 'd', priority: 'High', dueDate: '', column: 'done' },
    ])
    expect(calls).toContainEqual(['eq', ['board_id', 'b']])
  })

  it('insertCard sends the db column names and null for an empty due date', async () => {
    await insertCard(makeCard({ id: 'c1', boardId: 'b1', column: 'backlog', dueDate: '' }))
    expect(calls).toContainEqual([
      'insert',
      [{ id: 'c1', board_id: 'b1', title: 'Write tests', description: '', priority: 'Medium', due_date: null, column_id: 'backlog' }],
    ])
  })

  it('updateCard for a move sends only column_id', async () => {
    await updateCard('c1', { column: 'done' })
    expect(calls).toContainEqual(['update', [{ column_id: 'done' }]])
    expect(calls).toContainEqual(['eq', ['id', 'c1']])
  })

  it('deleteCard deletes by id', async () => {
    await deleteCard('c1')
    expect(calls).toContainEqual(['delete', []])
    expect(calls).toContainEqual(['eq', ['id', 'c1']])
  })

  it('every helper throws the supabase error', async () => {
    const err = new Error('boom')
    result = { error: err }
    await expect(fetchBoards()).rejects.toBe(err)
    await expect(fetchBoard('x')).rejects.toBe(err)
    await expect(createBoard('n')).rejects.toBe(err)
    await expect(fetchCards('b')).rejects.toBe(err)
    await expect(insertCard(makeCard())).rejects.toBe(err)
    await expect(updateCard('c', {})).rejects.toBe(err)
    await expect(deleteCard('c')).rejects.toBe(err)
  })
})
