// pages/calendar/calendar.js
const api = require('../../utils/api');
const app = getApp();

Page({
  data: {
    currentDate: Date.now(), // 当前浏览的月份（时间戳）
    year: null,
    month: null,
    days: [], // 日历网格数据
    postsByDate: {}, // 按日期分组的动态 { '2025-03-11': [posts...] }
    selectedDate: null, // 当前选中的日期
    selectedPosts: [], // 选中日期的动态列表
    loading: false,
    stats: {
      total_days: 0,
      total_posts: 0
    }
  },

  onLoad() {
    this.goToToday();
    this.loadPosts();
  },

  onShow() {
    // 每次进入页面回到今天
    this.goToToday();
    this.loadPosts();
  },

  // 初始化日历网格
  initCalendar() {
    const base = this.data.currentDate || Date.now();
    const now = new Date(base);
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    
    this.setData({ 
      year, 
      month,
      selectedDate: null,
      selectedPosts: [] 
    });
    this.generateCalendarDays(year, month);
  },

  // 生成日历天数网格
  generateCalendarDays(year, month) {
    // month 是 1-12，需要转换为 0-11
    const firstDay = new Date(year, month - 1, 1);
    // 获取当月天数：下个月的第0天 = 当月最后一天
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startWeekday = firstDay.getDay(); // 0=周日
    
    console.log(`Generating calendar: ${year}-${month}, days: ${daysInMonth}, startWeekday: ${startWeekday}`);
    
    const days = [];
    
    // 上个月的空白
    for (let i = 0; i < startWeekday; i++) {
      days.push({ day: null, date: null });
    }
    
    // 当月天数
    const today = this.formatDate(new Date());
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month - 1, day);
      const dateStr = this.formatDate(date);
      const hasPosts = this.data.postsByDate[dateStr] && this.data.postsByDate[dateStr].length > 0;
      const isToday = dateStr === today;
      
      days.push({
        day,
        date: dateStr,
        hasPosts,
        isSelected: this.data.selectedDate === dateStr,
        isToday
      });
    }
    
    this.setData({ days });
  },

  // 加载用户动态（按日期分组）
  async loadPosts() {
    this.setData({ loading: true });
    
    try {
      const token = app.globalData.token;
      if (!token) {
        this.setData({ loading: false });
        return;
      }
      
      // 获取所有动态（不分页，假设数量不多）
      const posts = await api.getPosts({ limit: 100 });
      
      // 按日期分组
      const postsByDate = {};
      posts.forEach(post => {
        const dateStr = post.created_at.split('T')[0]; // ISO 格式转 YYYY-MM-DD
        if (!postsByDate[dateStr]) {
          postsByDate[dateStr] = [];
        }
        postsByDate[dateStr].push(post);
      });
      
      // 统计当月
      const { year, month } = this.data;
      const monthKey = `${year}-${String(month).padStart(2, '0')}`;
      const monthPosts = Object.keys(postsByDate)
        .filter(date => date.startsWith(monthKey))
        .reduce((acc, date) => acc + postsByDate[date].length, 0);
      
      this.setData({
        postsByDate,
        loading: false,
        stats: {
          total_days: Object.keys(postsByDate).length,
          total_posts: posts.length,
          month_posts: monthPosts
        }
      });
      
      // 重新生成日历（更新 hasPosts 标记）
      this.generateCalendarDays(year, month);
      
      // 如果已有选中日期，刷新该日动态
      if (this.data.selectedDate) {
        this.showDatePosts(this.data.selectedDate);
      }
    } catch (err) {
      console.error('Load posts failed:', err);
      this.setData({ loading: false });
    }
  },

  // 点击日期
  onDayClick(e) {
    const { date } = e.currentTarget.dataset;
    if (!date) return; // 空白区域不处理
    
    // 更新选中状态
    const days = this.data.days.map(d => ({
      ...d,
      isSelected: d.date === date
    }));
    
    this.setData({
      selectedDate: date,
      days
    });
    
    this.showDatePosts(date);
  },

  // 显示选中日期的动态
  showDatePosts(date) {
    const posts = this.data.postsByDate[date] || [];
    this.setData({
      selectedPosts: posts,
      selectedDate: date
    });
  },

  // 切换到上个月
  prevMonth() {
    const base = this.data.currentDate || Date.now();
    const newDate = new Date(base);
    newDate.setMonth(newDate.getMonth() - 1);
    this.setData({ currentDate: newDate.getTime() });
    this.initCalendar();
  },

  // 切换到下个月
  nextMonth() {
    const base = this.data.currentDate || Date.now();
    const newDate = new Date(base);
    newDate.setMonth(newDate.getMonth() + 1);
    this.setData({ currentDate: newDate.getTime() });
    this.initCalendar();
  },

  // 返回今天
  goToToday() {
    this.setData({ currentDate: Date.now() });
    this.initCalendar();
    this.setData({ selectedDate: null, selectedPosts: [] });
  },

  // 格式化日期 YYYY-MM-DD
  formatDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadPosts().then(() => {
      wx.stopPullDownRefresh();
    });
  }
});
