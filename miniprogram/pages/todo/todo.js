// pages/todo/todo.js
const STORAGE_KEY = 'todo.list.v1';

const pad2 = (n) => (n < 10 ? `0${n}` : `${n}`);

const formatTime = (timestamp) => {
  if (!timestamp) return '';
  const d = new Date(timestamp);
  const m = pad2(d.getMonth() + 1);
  const day = pad2(d.getDate());
  const hh = pad2(d.getHours());
  const mm = pad2(d.getMinutes());
  return `${m}/${day} ${hh}:${mm}`;
};

const newId = () => `${Date.now()}_${Math.random().toString(16).slice(2)}`;

const normalizeTodos = (todos) => {
  if (!Array.isArray(todos)) return [];
  return todos
    .filter(t => t && typeof t === 'object' && typeof t.id === 'string')
    .map(t => ({
      id: t.id,
      title: typeof t.title === 'string' ? t.title : '',
      done: !!t.done,
      createdAt: typeof t.createdAt === 'number' ? t.createdAt : Date.now(),
      updatedAt: typeof t.updatedAt === 'number' ? t.updatedAt : Date.now(),
    }))
    .filter(t => t.title.trim().length > 0);
};

const sortTodos = (todos) => {
  // 未完成在前，其次按更新时间倒序
  return [...todos].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return (b.updatedAt || 0) - (a.updatedAt || 0);
  });
};

const filterTodos = (todos, filter) => {
  if (filter === 'active') return todos.filter(t => !t.done);
  if (filter === 'done') return todos.filter(t => t.done);
  return todos;
};

Page({
  data: {
    inputValue: '',
    filter: 'all', // all | active | done
    todos: [],
    visibleTodos: [],
    remaining: 0,
    total: 0,
    doneCount: 0,
    emptyText: '还没有待办，先加一个吧',
    editingId: null,
    editingText: ''
  },

  onLoad() {
    this.loadTodos();
  },

  onShow() {
    // 其他页面可能修改了缓存（比如未来接入云同步），这里保持一致
    this.loadTodos();
  },

  loadTodos() {
    const cached = wx.getStorageSync(STORAGE_KEY);
    const todos = sortTodos(normalizeTodos(cached));
    this.setTodos(todos, false);
  },

  persistTodos(todos) {
    wx.setStorageSync(STORAGE_KEY, todos);
  },

  setTodos(todos, persist = true) {
    const total = todos.length;
    const doneCount = todos.filter(t => t.done).length;
    const remaining = total - doneCount;
    const visible = filterTodos(todos, this.data.filter).map(t => ({
      ...t,
      displayTime: formatTime(t.updatedAt || t.createdAt),
    }));

    let emptyText = '还没有待办，先加一个吧';
    if (total > 0 && this.data.filter === 'active') emptyText = '没有未完成的待办';
    if (total > 0 && this.data.filter === 'done') emptyText = '没有已完成的待办';

    this.setData({
      todos,
      visibleTodos: visible,
      remaining,
      total,
      doneCount,
      emptyText
    });

    if (persist) this.persistTodos(todos);
  },

  onInput(e) {
    this.setData({ inputValue: e.detail.value });
  },

  addTodo() {
    const title = (this.data.inputValue || '').trim();
    if (!title) {
      wx.showToast({ title: '请输入待办内容', icon: 'none' });
      return;
    }

    const now = Date.now();
    const todo = {
      id: newId(),
      title,
      done: false,
      createdAt: now,
      updatedAt: now
    };

    const todos = sortTodos([todo, ...this.data.todos]);
    this.setTodos(todos, true);
    this.setData({ inputValue: '' });
  },

  toggleDone(e) {
    const { id } = e.currentTarget.dataset;
    const now = Date.now();
    const todos = this.data.todos.map(t => {
      if (t.id !== id) return t;
      return { ...t, done: !t.done, updatedAt: now };
    });
    this.setTodos(sortTodos(todos), true);
  },

  startEdit(e) {
    const { id } = e.currentTarget.dataset;
    const todo = this.data.todos.find(t => t.id === id);
    if (!todo) return;
    this.setData({
      editingId: id,
      editingText: todo.title
    });
  },

  onEditInput(e) {
    this.setData({ editingText: e.detail.value });
  },

  cancelEdit() {
    this.setData({ editingId: null, editingText: '' });
  },

  saveEdit() {
    const { editingId, editingText } = this.data;
    if (!editingId) return;

    const title = (editingText || '').trim();
    if (!title) {
      wx.showToast({ title: '内容不能为空', icon: 'none' });
      return;
    }

    const now = Date.now();
    const todos = this.data.todos.map(t => {
      if (t.id !== editingId) return t;
      return { ...t, title, updatedAt: now };
    });

    this.setTodos(sortTodos(todos), true);
    this.setData({ editingId: null, editingText: '' });
  },

  deleteTodo(e) {
    const { id } = e.currentTarget.dataset;
    const todo = this.data.todos.find(t => t.id === id);
    if (!todo) return;

    wx.showModal({
      title: '删除待办',
      content: `确定删除「${todo.title}」吗？`,
      confirmColor: '#ef4444',
      success: (res) => {
        if (!res.confirm) return;
        const todos = this.data.todos.filter(t => t.id !== id);
        this.setTodos(sortTodos(todos), true);
        if (this.data.editingId === id) this.cancelEdit();
      }
    });
  },

  changeFilter(e) {
    const { filter } = e.currentTarget.dataset;
    if (!filter || filter === this.data.filter) return;
    this.setData({ filter });
    // filter 变更后仅刷新可见列表和空态文案
    this.setTodos(this.data.todos, false);
  },

  clearDone() {
    if (this.data.doneCount <= 0) return;
    wx.showModal({
      title: '清除已完成',
      content: '确定清除所有已完成的待办吗？',
      confirmColor: '#ef4444',
      success: (res) => {
        if (!res.confirm) return;
        const todos = this.data.todos.filter(t => !t.done);
        this.setTodos(sortTodos(todos), true);
      }
    });
  },

  clearAll() {
    if (this.data.total <= 0) return;
    wx.showModal({
      title: '清空待办',
      content: '确定清空所有待办吗？',
      confirmColor: '#ef4444',
      success: (res) => {
        if (!res.confirm) return;
        this.setTodos([], true);
        this.cancelEdit();
      }
    });
  }
});
