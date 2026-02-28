// 笔记本应用
class NotebookApp {
    constructor() {
        this.notes = this.loadNotes();
        this.currentNoteId = null;
        this.initializeElements();
        this.bindEvents();
        this.renderNotesList();
    }

    // 初始化DOM元素引用
    initializeElements() {
        this.newNoteBtn = document.getElementById('newNoteBtn');
        this.searchInput = document.getElementById('searchInput');
        this.notesList = document.getElementById('notesList');
        this.noteEditor = document.getElementById('noteEditor');
        this.noteId = document.getElementById('noteId');
        this.noteTitle = document.getElementById('noteTitle');
        this.noteContent = document.getElementById('noteContent');
        this.saveNoteBtn = document.getElementById('saveNoteBtn');
        this.cancelNoteBtn = document.getElementById('cancelNoteBtn');
        this.deleteNoteBtn = document.getElementById('deleteNoteBtn');
    }

    // 绑定事件
    bindEvents() {
        this.newNoteBtn.addEventListener('click', () => this.createNewNote());
        this.searchInput.addEventListener('input', (e) => this.searchNotes(e.target.value));
        this.saveNoteBtn.addEventListener('click', () => this.saveNote());
        this.cancelNoteBtn.addEventListener('click', () => this.cancelEdit());
        this.deleteNoteBtn.addEventListener('click', () => this.deleteNote());
        
        // 自动保存（每5秒）
        setInterval(() => this.autoSave(), 5000);
    }

    // 从localStorage加载笔记
    loadNotes() {
        const saved = localStorage.getItem('notebook_notes');
        return saved ? JSON.parse(saved) : [];
    }

    // 保存笔记到localStorage
    saveNotes() {
        localStorage.setItem('notebook_notes', JSON.stringify(this.notes));
    }

    // 渲染笔记列表
    renderNotesList(notesToRender = null) {
        const notes = notesToRender || this.notes;
        
        if (notes.length === 0) {
            this.notesList.innerHTML = `
                <div class="empty-state">
                    <h3>还没有笔记</h3>
                    <p>点击"新建笔记"开始记录</p>
                </div>
            `;
            return;
        }

        // 按更新时间降序排序
        const sortedNotes = [...notes].sort((a, b) => 
            new Date(b.updatedAt) - new Date(a.updatedAt)
        );

        this.notesList.innerHTML = sortedNotes.map(note => `
            <div class="note-card ${this.currentNoteId === note.id ? 'active' : ''}" 
                 data-id="${note.id}">
                <div class="note-card-title">${this.escapeHtml(note.title || '无标题')}</div>
                <div class="note-card-preview">${this.escapeHtml(note.content || '无内容')}</div>
                <div class="note-card-date">${this.formatDate(note.updatedAt)}</div>
            </div>
        `).join('');

        // 绑定笔记卡片点击事件
        document.querySelectorAll('.note-card').forEach(card => {
            card.addEventListener('click', () => {
                const noteId = card.dataset.id;
                this.editNote(noteId);
            });
        });
    }

    // 创建新笔记
    createNewNote() {
        this.currentNoteId = null;
        this.noteId.value = '';
        this.noteTitle.value = '';
        this.noteContent.value = '';
        
        this.showEditor();
        this.noteTitle.focus();
        
        // 更新列表选中状态
        this.renderNotesList();
    }

    // 编辑笔记
    editNote(noteId) {
        const note = this.notes.find(n => n.id === noteId);
        if (!note) return;

        this.currentNoteId = noteId;
        this.noteId.value = note.id;
        this.noteTitle.value = note.title;
        this.noteContent.value = note.content;

        this.showEditor();
        this.renderNotesList();
    }

    // 保存笔记
    saveNote() {
        const title = this.noteTitle.value.trim();
        const content = this.noteContent.value.trim();

        if (!title && !content) {
            alert('请至少输入标题或内容');
            return;
        }

        const now = new Date().toISOString();

        if (this.currentNoteId) {
            // 更新现有笔记
            const noteIndex = this.notes.findIndex(n => n.id === this.currentNoteId);
            if (noteIndex !== -1) {
                this.notes[noteIndex] = {
                    ...this.notes[noteIndex],
                    title,
                    content,
                    updatedAt: now
                };
            }
        } else {
            // 创建新笔记
            const newNote = {
                id: this.generateId(),
                title,
                content,
                createdAt: now,
                updatedAt: now
            };
            this.notes.push(newNote);
            this.currentNoteId = newNote.id;
            this.noteId.value = newNote.id;
        }

        this.saveNotes();
        this.renderNotesList();
        this.showSaveSuccess();
    }

    // 自动保存
    autoSave() {
        if (this.currentNoteId && (this.noteTitle.value.trim() || this.noteContent.value.trim())) {
            this.saveNote();
        }
    }

    // 取消编辑
    cancelEdit() {
        this.currentNoteId = null;
        this.noteId.value = '';
        this.noteTitle.value = '';
        this.noteContent.value = '';
        
        this.hideEditor();
        this.renderNotesList();
    }

    // 删除笔记
    deleteNote() {
        if (!this.currentNoteId) {
            alert('请先选择要删除的笔记');
            return;
        }

        if (confirm('确定要删除这条笔记吗？')) {
            this.notes = this.notes.filter(n => n.id !== this.currentNoteId);
            this.saveNotes();
            this.cancelEdit();
        }
    }

    // 搜索笔记
    searchNotes(query) {
        if (!query.trim()) {
            this.renderNotesList();
            return;
        }

        const filtered = this.notes.filter(note => 
            note.title.toLowerCase().includes(query.toLowerCase()) ||
            note.content.toLowerCase().includes(query.toLowerCase())
        );

        this.renderNotesList(filtered);
    }

    // 显示编辑器
    showEditor() {
        this.noteEditor.classList.add('active');
        this.deleteNoteBtn.style.display = this.currentNoteId ? 'block' : 'none';
    }

    // 隐藏编辑器
    hideEditor() {
        this.noteEditor.classList.remove('active');
    }

    // 显示保存成功提示
    showSaveSuccess() {
        const originalText = this.saveNoteBtn.textContent;
        this.saveNoteBtn.textContent = '✓ 已保存';
        this.saveNoteBtn.disabled = true;
        
        setTimeout(() => {
            this.saveNoteBtn.textContent = originalText;
            this.saveNoteBtn.disabled = false;
        }, 1500);
    }

    // 生成唯一ID
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    // 格式化日期
    formatDate(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diff = now - date;
        
        // 小于1分钟
        if (diff < 60000) {
            return '刚刚';
        }
        
        // 小于1小时
        if (diff < 3600000) {
            return Math.floor(diff / 60000) + '分钟前';
        }
        
        // 小于24小时
        if (diff < 86400000) {
            return Math.floor(diff / 3600000) + '小时前';
        }
        
        // 小于7天
        if (diff < 604800000) {
            return Math.floor(diff / 86400000) + '天前';
        }
        
        // 其他情况显示完整日期
        return date.toLocaleDateString('zh-CN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    // HTML转义
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    new NotebookApp();
});
