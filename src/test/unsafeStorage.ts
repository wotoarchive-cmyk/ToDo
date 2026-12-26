/** Contenuti di "todo:v3" (tutti sintetici) che non si possono riscrivere senza perdere qualcosa */
const task = { id: 'a', title: 'Synthetic A', date: '2026-11-18', completed: false, createdAt: 1, categoryId: 'c1', habit: null }
const category = { id: 'c1', name: 'Synthetic category', collapsed: false }
const doc = (over: object = {}) => JSON.stringify({ v: 3, tasks: [task], categories: [category], ...over })
const withTask = (over: object) => doc({ tasks: [task, { ...task, id: 'b', title: 'Synthetic B', ...over }] })
const withCategory = (over: object) => doc({ categories: [category, { ...category, id: 'c2', ...over }] })

export const VALID_RAW = doc()

export const UNSAFE: ReadonlyArray<readonly [name: string, raw: string, problem: 'corrupt' | 'unsupported' | 'partial']> = [
  ['truncated JSON', doc().slice(0, -10), 'corrupt'],
  ['empty string', '', 'corrupt'],
  ['future schema version', doc({ v: 4 }), 'unsupported'],
  ['older version number under the v3 key', doc({ v: 2 }), 'unsupported'],
  ['not an object', '[]', 'unsupported'],
  ['unknown top-level field', doc({ projects: [1] }), 'unsupported'],
  ['unknown category field', withCategory({ color: 'red' }), 'unsupported'],
  ['unknown category key', withCategory({ key: 'health' }), 'unsupported'],
  ['unknown habit', withTask({ habit: 'music' }), 'unsupported'],
  ['tasks is not a list', doc({ tasks: { a: task } }), 'partial'],
  ['categories is not a list', doc({ categories: null }), 'partial'],
  ['task with a wrong type', withTask({ completed: 'false' }), 'partial'],
  ['task without createdAt', withTask({ createdAt: undefined }), 'partial'],
  ['null task', doc({ tasks: [task, null] }), 'partial'],
  ['category without a name', withCategory({ name: undefined }), 'partial'],
  ['category with a wrong collapsed flag', withCategory({ collapsed: 'yes' }), 'partial'],
  ['task pointing to a missing category', withTask({ categoryId: 'gone' }), 'partial'],
  ['task with a non-text categoryId', withTask({ categoryId: 7 }), 'partial'],
]
