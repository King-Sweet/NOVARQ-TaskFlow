import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from './lib/supabase'

type TaskList = { id: string; name: string; created_at: string }
type Task = { id: string; list_id: string; title: string; description: string | null; is_completed: boolean; due_date: string | null; created_at: string }

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [lists, setLists] = useState<TaskList[]>([])
  const [activeList, setActiveList] = useState('')
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(false)
  const [newList, setNewList] = useState('')
  const [editingListId, setEditingListId] = useState('')
  const [editingListName, setEditingListName] = useState('')
  const [listBusy, setListBusy] = useState(false)
  const [newTask, setNewTask] = useState('')
  const [editingTaskId, setEditingTaskId] = useState('')
  const [editingTaskTitle, setEditingTaskTitle] = useState('')
  const [taskBusy, setTaskBusy] = useState(false)
  const [filter, setFilter] = useState<'all' | 'open' | 'done'>('all')

  useEffect(() => {
    if (!supabase) { setAuthReady(true); return }
    let mounted = true
    const timeout = window.setTimeout(() => {
      if (mounted) {
        setNotice('Session check is taking too long. Please sign in again.')
        setAuthReady(true)
      }
    }, 10000)
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      if (mounted) setSession(next)
    })
    supabase.auth.getSession()
      .then(({ data: sessionData, error }) => {
        if (!mounted) return
        if (error) setNotice(error.message)
        setSession(sessionData.session)
      })
      .catch((error: unknown) => {
        if (mounted) setNotice(error instanceof Error ? error.message : 'Could not restore your session. Please sign in again.')
      })
      .finally(() => {
        window.clearTimeout(timeout)
        if (mounted) setAuthReady(true)
      })
    return () => {
      mounted = false
      window.clearTimeout(timeout)
      data.subscription.unsubscribe()
    }
  }, [])

  const loadLists = useCallback(async () => {
    if (!supabase || !session?.user) return
    const { data, error } = await supabase.from('task_lists').select('id,name,created_at').order('created_at')
    if (error) { setNotice(error.message); return }
    const rows = (data || []) as TaskList[]
    setLists(rows)
    setActiveList(current => rows.some(row => row.id === current) ? current : rows[0]?.id || '')
  }, [session])

  const loadTasks = useCallback(async () => {
    if (!supabase || !activeList) { setTasks([]); return }
    setLoading(true)
    const { data, error } = await supabase.from('tasks').select('id,list_id,title,description,is_completed,due_date,created_at').eq('list_id', activeList).order('created_at', { ascending: false })
    if (error) setNotice(error.message)
    else setTasks((data || []) as Task[])
    setLoading(false)
  }, [activeList])

  useEffect(() => { if (session) void loadLists() }, [session, loadLists])
  useEffect(() => { void loadTasks() }, [loadTasks])

  async function handleAuth(event: FormEvent) {
    event.preventDefault()
    if (!supabase) return
    setAuthBusy(true); setNotice('')
    const result = authMode === 'signup'
      ? await supabase.auth.signUp({ email: email.trim(), password })
      : await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (result.error) setNotice(result.error.message)
    else if (authMode === 'signup' && !result.data.session) setNotice('Account created. Check your email to confirm your address, then sign in.')
    setAuthBusy(false)
  }

  async function addList(event: FormEvent) {
    event.preventDefault()
    if (!supabase || !newList.trim()) return
    const { data, error } = await supabase.from('task_lists').insert({ name: newList.trim() }).select('id,name,created_at').single()
    if (error) setNotice(error.message)
    else { setLists(current => [...current, data as TaskList]); setActiveList(data.id); setNewList('') }
  }

  async function addTask(event: FormEvent) {
    event.preventDefault()
    if (!supabase || !activeList || !newTask.trim()) return
    const { error } = await supabase.from('tasks').insert({ list_id: activeList, title: newTask.trim() })
    if (error) setNotice(error.message)
    else { setNewTask(''); await loadTasks() }
  }

  async function toggleTask(task: Task) {
    if (!supabase) return
    const { error } = await supabase.from('tasks').update({ is_completed: !task.is_completed }).eq('id', task.id)
    if (error) setNotice(error.message); else await loadTasks()
  }

  async function deleteTask(id: string) {
    if (!supabase) return
    const { error } = await supabase.from('tasks').delete().eq('id', id)
    if (error) setNotice(error.message); else await loadTasks()
  }

  function beginEditTask(task: Task) {
    setEditingTaskId(task.id)
    setEditingTaskTitle(task.title)
    setNotice('')
  }

  async function saveTaskEdit(event: FormEvent) {
    event.preventDefault()
    const title = editingTaskTitle.trim()
    if (!supabase || !editingTaskId || !title) return
    setTaskBusy(true)
    const { error } = await supabase.from('tasks').update({ title }).eq('id', editingTaskId)
    if (error) setNotice(error.message)
    else {
      setTasks(current => current.map(task => task.id === editingTaskId ? { ...task, title } : task))
      setEditingTaskId('')
      setEditingTaskTitle('')
      setNotice('Task updated successfully.')
    }
    setTaskBusy(false)
  }

  function beginRenameList(list: TaskList) {
    setEditingListId(list.id)
    setEditingListName(list.name)
    setNotice('')
  }

  async function renameList(event: FormEvent) {
    event.preventDefault()
    const name = editingListName.trim()
    if (!supabase || !editingListId || !name) return
    setListBusy(true)
    const { error } = await supabase.from('task_lists').update({ name }).eq('id', editingListId)
    if (error) setNotice(error.message)
    else {
      setLists(current => current.map(list => list.id === editingListId ? { ...list, name } : list))
      setEditingListId('')
      setEditingListName('')
      setNotice('List renamed successfully.')
    }
    setListBusy(false)
  }

  async function deleteList(id: string) {
    const target = lists.find(list => list.id === id)
    if (!supabase || !target) return
    if (!window.confirm(`Delete the list "${target.name}"? Its tasks will also be deleted. This action cannot be undone.`)) return
    const { error } = await supabase.from('task_lists').delete().eq('id', id)
    if (error) setNotice(error.message)
    else {
      setLists(current => current.filter(list => list.id !== id))
      if (activeList === id) { setActiveList(''); setTasks([]) }
      setNotice('List deleted.')
      await loadLists()
    }
  }

  async function signOut() {
    if (supabase) { const { error } = await supabase.auth.signOut(); if (error) setNotice(error.message) }
  }

  const visibleTasks = useMemo(() => tasks.filter(task => filter === 'all' || (filter === 'open' ? !task.is_completed : task.is_completed)), [tasks, filter])
  const completed = tasks.filter(task => task.is_completed).length
  const open = tasks.length - completed

  if (!isSupabaseConfigured) return <main className="setup-screen"><div className="setup-card"><div className="brand-mark">N</div><p className="eyebrow">NOVARQ / TASKFLOW</p><h1>One workspace.<br/><span>Clear progress.</span></h1><p>Connect the Supabase project by adding the two Vercel environment variables to activate sign-in and task storage.</p><code>VITE_SUPABASE_URL</code><code>VITE_SUPABASE_PUBLISHABLE_KEY</code></div></main>
  if (!authReady) return <div className="center-state">Preparing your workspace…</div>
  if (!session) return <main className="auth-screen"><section className="auth-aside"><div className="brand"><div className="brand-mark">N</div><span>NOVARQ <b>TASKFLOW</b></span></div><div className="hero-copy"><p className="eyebrow">MAKE EVERY MOVE COUNT</p><h1>Turn your<br/><span>plans into</span><br/>progress.</h1><p>A calm, secure space to organize your work, focus on what matters, and move forward with confidence.</p></div><div className="aside-foot">LEARN. INNOVATE. ENGINEER. LEAD.</div></section><section className="auth-panel"><form className="auth-card" onSubmit={handleAuth}><p className="eyebrow">{authMode === 'signin' ? 'WELCOME BACK' : 'GET STARTED'}</p><h2>{authMode === 'signin' ? 'Sign in to TaskFlow' : 'Create your account'}</h2><p className="muted">Your workspace is private to your account.</p><label>Email address<input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required autoComplete="email"/></label><label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 6 characters" minLength={6} required autoComplete={authMode === 'signin' ? 'current-password' : 'new-password'}/></label><button className="primary-btn" disabled={authBusy}>{authBusy ? 'Please wait…' : authMode === 'signin' ? 'Sign in' : 'Create account'} <span>→</span></button>{notice && <p className="notice">{notice}</p>}<p className="switch-auth">{authMode === 'signin' ? "New to NOVARQ?" : 'Already have an account?'} <button type="button" className="text-btn" onClick={() => { setAuthMode(authMode === 'signin' ? 'signup' : 'signin'); setNotice('') }}>{authMode === 'signin' ? 'Create account' : 'Sign in'}</button></p></form></section></main>

  return <main className="app-shell"><aside className="sidebar"><div className="brand"><div className="brand-mark">N</div><span>NOVARQ <b>TASKFLOW</b></span></div><div className="workspace-label">WORKSPACE</div><div className="list-heading"><span>YOUR LISTS</span><span>{lists.length}</span></div><nav className="list-nav">{lists.map(list => <div className={'list-row ' + (activeList === list.id ? 'selected' : '')} key={list.id}>{editingListId === list.id ? <form onSubmit={renameList} style={{display:'flex',flex:1,gap:4,padding:'5px'}}><input autoFocus value={editingListName} onChange={e => setEditingListName(e.target.value)} aria-label="New list name" maxLength={60} style={{minWidth:0,width:'100%',background:'#111f32',border:'1px solid #3b617b',borderRadius:5,color:'#fff',padding:'7px',fontSize:11}}/><button type="submit" disabled={listBusy || !editingListName.trim()} title="Save list name" style={{background:'none',border:0,color:'#6bd6cf',padding:'4px'}}>✓</button><button type="button" onClick={() => setEditingListId('')} title="Cancel rename" style={{background:'none',border:0,color:'#9aabc0',padding:'4px'}}>×</button></form> : <><button onClick={() => setActiveList(list.id)}><span className="list-dot"/>{list.name}</button><button className="delete-list" title="Rename list" aria-label={`Rename ${list.name}`} onClick={() => beginRenameList(list)}>✎</button><button className="delete-list" title="Delete list" aria-label={`Delete ${list.name}`} onClick={() => void deleteList(list.id)}>×</button></>}</div>)}</nav><form className="add-list" onSubmit={addList}><input value={newList} onChange={e => setNewList(e.target.value)} placeholder="+ New list" aria-label="New list name"/><button aria-label="Add list">+</button></form><div className="sidebar-bottom"><div className="avatar">{session.user.email?.[0]?.toUpperCase() || 'U'}</div><div className="user-meta"><strong>{session.user.email}</strong><span>Personal workspace</span></div><button className="signout" onClick={() => void signOut()} title="Sign out">↗</button></div></aside><section className="main-panel"><header className="topbar"><div><p className="eyebrow">YOUR PERSONAL COMMAND CENTRE</p><h1>Good work starts with <span>clarity.</span></h1></div><div className="date-chip">{new Date().toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})}</div></header>{notice && <div className="notice-banner">{notice}<button onClick={() => setNotice('')}>×</button></div>}<section className="stats-grid"><div className="stat-card"><span className="stat-label">TOTAL TASKS</span><strong>{tasks.length.toString().padStart(2,'0')}</strong><span className="stat-note">In this list</span></div><div className="stat-card"><span className="stat-label">IN PROGRESS</span><strong>{open.toString().padStart(2,'0')}</strong><span className="stat-note">Still to complete</span></div><div className="stat-card"><span className="stat-label">COMPLETED</span><strong>{completed.toString().padStart(2,'0')}</strong><span className="stat-note">Good progress</span></div><div className="stat-card progress-card"><span className="stat-label">COMPLETION RATE</span><strong>{tasks.length ? Math.round(completed/tasks.length*100) : 0}%</strong><div className="progress-track"><div style={{width: (tasks.length ? completed/tasks.length*100 : 0)+'%'}}/></div></div></section><section className="tasks-section"><div className="section-head"><div><p className="eyebrow">STAY ON TRACK</p><h2>{lists.find(list => list.id === activeList)?.name || 'Your tasks'}</h2></div><div className="filters">{(['all','open','done'] as const).map(value => <button key={value} className={filter === value ? 'active' : ''} onClick={() => setFilter(value)}>{value === 'all' ? 'All' : value === 'open' ? 'Open' : 'Completed'}</button>)}</div></div>{activeList && <form className="task-composer" onSubmit={addTask}><span>＋</span><input value={newTask} onChange={e => setNewTask(e.target.value)} placeholder="Add a task and keep momentum…" aria-label="New task"/><button className="primary-btn" disabled={!newTask.trim()}>Add task <span>→</span></button></form>}{!activeList ? <div className="empty-state"><div className="empty-icon">✳</div><h3>Create your first list</h3><p>Start with a project, a goal, or anything you want to move forward.</p></div> : loading ? <div className="empty-state">Loading tasks…</div> : visibleTasks.length === 0 ? <div className="empty-state"><div className="empty-icon">✳</div><h3>{filter === 'done' ? 'Nothing completed yet' : filter === 'open' ? 'All caught up' : 'A clear page'}</h3><p>{filter === 'all' ? 'Add your first task above. Small steps create big progress.' : 'Tasks in this view will appear here.'}</p></div> : <div className="task-list">{visibleTasks.map(task => <article className={'task-item '+(task.is_completed?'is-done':'')} key={task.id}><button className="check-button" onClick={() => void toggleTask(task)} aria-label={task.is_completed?'Mark as open':'Mark as completed'}>{task.is_completed?'✓':''}</button>{editingTaskId === task.id ? <form onSubmit={saveTaskEdit} className="task-edit-form"><input autoFocus value={editingTaskTitle} onChange={e => setEditingTaskTitle(e.target.value)} aria-label="Edit task title" maxLength={200}/><button type="submit" disabled={taskBusy || !editingTaskTitle.trim()} aria-label="Save task">Save</button><button type="button" onClick={() => { setEditingTaskId(''); setEditingTaskTitle('') }} aria-label="Cancel editing">Cancel</button></form> : <><div className="task-copy"><strong>{task.title}</strong>{task.description && <p>{task.description}</p>}</div><span className="task-status">{task.is_completed?'DONE':'OPEN'}</span><button className="delete-task" onClick={() => beginEditTask(task)} aria-label={`Edit task: ${task.title}`} title="Edit task">✎</button><button className="delete-task" onClick={() => void deleteTask(task.id)} aria-label="Delete task">×</button></>}</article>)}</div>}</section><footer className="app-footer"><span>NOVARQ TASKFLOW</span><span>FOCUS ON WHAT MOVES YOU FORWARD.</span></footer></section></main>
}

export default App