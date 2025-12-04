// Data Storage
let data = {
    projects: [],
    articles: [],
    books: [],
    conferences: [],
    studentResearch: []
};
// Load data from localStorage or Google Sheets
async function loadData() {
    // Load từ localStorage trước (nhanh)
    const savedData = localStorage.getItem('researchData');
    if (savedData) {
        data = JSON.parse(savedData);
        updateStats();
        renderRecentActivities();
    }
    
    // Sau đó thử load từ Google Sheets (chậm hơn)
    if (typeof loadFromSheets === 'function') {
        try {
            await loadFromSheets();
        } catch (error) {
            console.error('Error loading from Sheets:', error);
        }
    }
}

// Save data to localStorage
function saveData() {
    localStorage.setItem('researchData', JSON.stringify(data));
    updateStats();
    renderRecentActivities();
    
    // Dispatch event để trigger smart auto-sync
    window.dispatchEvent(new Event('data-saved'));
}

// Navigation
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const section = e.currentTarget.dataset.section;
        
        // Update active nav link
        document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
        e.currentTarget.classList.add('active');
        
        // Show section
        document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
        document.getElementById(section).classList.add('active');
        
        // Render data for the section
        if (section !== 'dashboard') {
            renderData(section);
        }
    });
});

// Update Statistics
function updateStats() {
    document.getElementById('total-projects').textContent = data.projects.length;
    document.getElementById('total-articles').textContent = data.articles.length;
    document.getElementById('total-books').textContent = data.books.length;
    document.getElementById('total-conferences').textContent = data.conferences.length;
    document.getElementById('total-student-research').textContent = data.studentResearch.length;
}

// Render Recent Activities
function renderRecentActivities() {
    const recentList = document.getElementById('recent-list');
    const allActivities = [
        ...data.projects.map(p => ({ ...p, type: 'Đề tài', icon: 'fa-project-diagram' })),
        ...data.articles.map(a => ({ ...a, type: 'Bài báo', icon: 'fa-newspaper' })),
        ...data.books.map(b => ({ ...b, type: 'Sách', icon: 'fa-book' })),
        ...data.conferences.map(c => ({ ...c, type: 'Hội nghị', icon: 'fa-users' })),
        ...data.studentResearch.map(s => ({ ...s, type: 'NCKH SV', icon: 'fa-user-graduate' }))
    ].sort((a, b) => new Date(b.date || b.publishDate || b.conferenceDate) - new Date(a.date || a.publishDate || a.conferenceDate))
    .slice(0, 5);

    if (allActivities.length === 0) {
        recentList.innerHTML = '<p class="no-data">Chưa có hoạt động nào</p>';
        return;
    }

    recentList.innerHTML = allActivities.map(activity => `
        <div class="activity-item">
            <div class="activity-type">
                <i class="fas ${activity.icon}"></i> ${activity.type}
            </div>
            <div class="activity-title">${activity.title || activity.name}</div>
            <div class="activity-date">
                ${formatDate(activity.date || activity.publishDate || activity.conferenceDate)}
            </div>
        </div>
    `).join('');
}

// Format Date
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN');
}

// Modal Functions
let currentType = '';
let editingId = null;

function openModal(type, id = null) {
    currentType = type;
    editingId = id;
    const modal = document.getElementById('modal');
    const modalTitle = document.getElementById('modal-title');
    const formFields = document.getElementById('form-fields');
    
    modal.classList.add('active');
    
    if (id) {
        modalTitle.textContent = `Chỉnh sửa ${getTypeName(type)}`;
        populateForm(type, id);
    } else {
        modalTitle.textContent = `Thêm ${getTypeName(type)}`;
        formFields.innerHTML = getFormFields(type);
    }
}

function closeModal() {
    document.getElementById('modal').classList.remove('active');
    document.getElementById('data-form').reset();
    editingId = null;
}

function getTypeName(type) {
    const names = {
        'project': 'Đề tài',
        'article': 'Bài báo',
        'book': 'Sách',
        'conference': 'Hội nghị/Hội thảo',
        'student-research': 'NCKH Sinh viên'
    };
    return names[type] || '';
}

// Form Fields
function getFormFields(type) {
    const fields = {
        'project': `
            <div class="form-group">
                <label>Tên đề tài *</label>
                <input type="text" name="title" required>
            </div>
            <div class="form-group">
                <label>Chủ nhiệm đề tài *</label>
                <input type="text" name="leader" required>
            </div>
            <div class="form-group">
                <label>Cấp đề tài *</label>
                <select name="level" required>
                    <option value="">-- Chọn cấp --</option>
                    <option value="Nhà nước">Nhà nước</option>
                    <option value="Bộ">Bộ</option>
                    <option value="Trường">Trường</option>
                </select>
            </div>
            <div class="form-group">
                <label>Ngày bắt đầu *</label>
                <input type="date" name="startDate" required>
            </div>
            <div class="form-group">
                <label>Ngày kết thúc</label>
                <input type="date" name="endDate">
            </div>
            <div class="form-group">
                <label>Trạng thái *</label>
                <select name="status" required>
                    <option value="Đang thực hiện">Đang thực hiện</option>
                    <option value="Hoàn thành">Hoàn thành</option>
                    <option value="Tạm dừng">Tạm dừng</option>
                </select>
            </div>
            <div class="form-group">
                <label>Mô tả</label>
                <textarea name="description"></textarea>
            </div>
        `,
        'article': `
            <div class="form-group">
                <label>Tiêu đề bài báo *</label>
                <input type="text" name="title" required>
            </div>
            <div class="form-group">
                <label>Tác giả *</label>
                <input type="text" name="authors" required>
            </div>
            <div class="form-group">
                <label>Tạp chí *</label>
                <input type="text" name="journal" required>
            </div>
            <div class="form-group">
                <label>ISSN/ISBN</label>
                <input type="text" name="issn">
            </div>
            <div class="form-group">
                <label>Năm xuất bản *</label>
                <input type="number" name="year" required min="1900" max="2100">
            </div>
            <div class="form-group">
                <label>Số/Tập</label>
                <input type="text" name="volume">
            </div>
            <div class="form-group">
                <label>Trang</label>
                <input type="text" name="pages">
            </div>
            <div class="form-group">
                <label>DOI</label>
                <input type="text" name="doi">
            </div>
            <div class="form-group">
                <label>Loại tạp chí *</label>
                <select name="type" required>
                    <option value="">-- Chọn loại --</option>
                    <option value="ISI/Scopus">ISI/Scopus</option>
                    <option value="Quốc tế">Quốc tế</option>
                    <option value="Trong nước">Trong nước</option>
                </select>
            </div>
        `,
        'book': `
            <div class="form-group">
                <label>Tên sách *</label>
                <input type="text" name="title" required>
            </div>
            <div class="form-group">
                <label>Tác giả *</label>
                <input type="text" name="authors" required>
            </div>
            <div class="form-group">
                <label>Nhà xuất bản *</label>
                <input type="text" name="publisher" required>
            </div>
            <div class="form-group">
                <label>ISBN</label>
                <input type="text" name="isbn">
            </div>
            <div class="form-group">
                <label>Năm xuất bản *</label>
                <input type="number" name="year" required min="1900" max="2100">
            </div>
            <div class="form-group">
                <label>Số trang</label>
                <input type="number" name="pages">
            </div>
            <div class="form-group">
                <label>Loại sách *</label>
                <select name="type" required>
                    <option value="">-- Chọn loại --</option>
                    <option value="Chuyên khảo">Chuyên khảo</option>
                    <option value="Giáo trình">Giáo trình</option>
                    <option value="Tham khảo">Tham khảo</option>
                </select>
            </div>
        `,
        'conference': `
            <div class="form-group">
                <label>Tên hội nghị/hội thảo *</label>
                <input type="text" name="name" required>
            </div>
            <div class="form-group">
                <label>Tiêu đề báo cáo *</label>
                <input type="text" name="title" required>
            </div>
            <div class="form-group">
                <label>Tác giả *</label>
                <input type="text" name="authors" required>
            </div>
            <div class="form-group">
                <label>Địa điểm *</label>
                <input type="text" name="location" required>
            </div>
            <div class="form-group">
                <label>Ngày tổ chức *</label>
                <input type="date" name="conferenceDate" required>
            </div>
            <div class="form-group">
                <label>Cấp độ *</label>
                <select name="level" required>
                    <option value="">-- Chọn cấp --</option>
                    <option value="Quốc tế">Quốc tế</option>
                    <option value="Quốc gia">Quốc gia</option>
                    <option value="Trong trường">Trong trường</option>
                </select>
            </div>
            <div class="form-group">
                <label>Loại báo cáo *</label>
                <select name="type" required>
                    <option value="">-- Chọn loại --</option>
                    <option value="Keynote">Keynote</option>
                    <option value="Oral">Oral</option>
                    <option value="Poster">Poster</option>
                </select>
            </div>
        `,
        'student-research': `
            <div class="form-group">
                <label>Tên đề tài *</label>
                <input type="text" name="title" required>
            </div>
            <div class="form-group">
                <label>Sinh viên thực hiện *</label>
                <input type="text" name="students" required>
            </div>
            <div class="form-group">
                <label>Giảng viên hướng dẫn *</label>
                <input type="text" name="supervisor" required>
            </div>
            <div class="form-group">
                <label>Khoa/Bộ môn *</label>
                <input type="text" name="department" required>
            </div>
            <div class="form-group">
                <label>Năm học *</label>
                <input type="text" name="academicYear" required placeholder="VD: 2023-2024">
            </div>
            <div class="form-group">
                <label>Trạng thái *</label>
                <select name="status" required>
                    <option value="">-- Chọn trạng thái --</option>
                    <option value="Đang thực hiện">Đang thực hiện</option>
                    <option value="Hoàn thành">Hoàn thành</option>
                    <option value="Đạt giải">Đạt giải</option>
                </select>
            </div>
            <div class="form-group">
                <label>Giải thưởng (nếu có)</label>
                <input type="text" name="award">
            </div>
            <div class="form-group">
                <label>Mô tả</label>
                <textarea name="description"></textarea>
            </div>
        `
    };
    return fields[type] || '';
}

// Populate Form for Editing
function populateForm(type, id) {
    const formFields = document.getElementById('form-fields');
    formFields.innerHTML = getFormFields(type);
    
    const dataArray = getDataArray(type);
    const item = dataArray.find(i => i.id === id);
    
    if (item) {
        Object.keys(item).forEach(key => {
            const input = document.querySelector(`[name="${key}"]`);
            if (input) {
                input.value = item[key] || '';
            }
        });
    }
}

// Form Submit
document.getElementById('data-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const item = {};
    
    formData.forEach((value, key) => {
        item[key] = value;
    });
    
    const dataArray = getDataArray(currentType);
    
    if (editingId) {
        const index = dataArray.findIndex(i => i.id === editingId);
        if (index !== -1) {
            dataArray[index] = { ...dataArray[index], ...item };
        }
    } else {
        item.id = Date.now().toString();
        item.date = new Date().toISOString();
        dataArray.push(item);
    }
    
    saveData();
    renderData(currentType === 'student-research' ? 'student-research' : currentType.replace('-', ''));
    closeModal();
    
    // Show success message
    alert(editingId ? 'Cập nhật thành công!' : 'Thêm mới thành công!');
});

// Get Data Array
function getDataArray(type) {
    const mapping = {
        'project': 'projects',
        'projects': 'projects',
        'article': 'articles',
        'articles': 'articles',
        'book': 'books',
        'books': 'books',
        'conference': 'conferences',
        'conferences': 'conferences',
        'student-research': 'studentResearch',
        'studentResearch': 'studentResearch'
    };
    return data[mapping[type]] || [];
}

// Render Data
function renderData(section) {
    const listElement = document.getElementById(`${section}-list`);
    const dataArray = getDataArray(section);
    
    if (dataArray.length === 0) {
        listElement.innerHTML = '<p class="no-data">Chưa có dữ liệu</p>';
        return;
    }
    
    listElement.innerHTML = dataArray.map(item => {
        switch(section) {
            case 'projects':
                return renderProjectItem(item);
            case 'articles':
                return renderArticleItem(item);
            case 'books':
                return renderBookItem(item);
            case 'conferences':
                return renderConferenceItem(item);
            case 'student-research':
                return renderStudentResearchItem(item);
            default:
                return '';
        }
    }).join('');
}

// Render Individual Items
function renderProjectItem(item) {
    const statusClass = item.status === 'Hoàn thành' ? 'success' : 
                       item.status === 'Đang thực hiện' ? 'warning' : 'danger';
    return `
        <div class="data-item">
            <div class="data-item-header">
                <div>
                    <h3 class="data-item-title">${item.title}</h3>
                    <span class="badge ${statusClass}">${item.status}</span>
                </div>
                <div class="data-item-actions">
                    <button class="btn btn-sm btn-success" onclick="openModal('project', '${item.id}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteItem('projects', '${item.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
            <div class="data-item-info">
                <p><strong>Chủ nhiệm:</strong> ${item.leader}</p>
                <p><strong>Cấp:</strong> ${item.level}</p>
                <p><strong>Thời gian:</strong> ${formatDate(item.startDate)} - ${formatDate(item.endDate)}</p>
                ${item.description ? `<p><strong>Mô tả:</strong> ${item.description}</p>` : ''}
            </div>
        </div>
    `;
}

function renderArticleItem(item) {
    return `
        <div class="data-item">
            <div class="data-item-header">
                <div>
                    <h3 class="data-item-title">${item.title}</h3>
                    <span class="badge success">${item.type}</span>
                </div>
                <div class="data-item-actions">
                    <button class="btn btn-sm btn-success" onclick="openModal('article', '${item.id}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteItem('articles', '${item.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
            <div class="data-item-info">
                <p><strong>Tác giả:</strong> ${item.authors}</p>
                <p><strong>Tạp chí:</strong> ${item.journal}</p>
                <p><strong>Năm:</strong> ${item.year}</p>
                ${item.doi ? `<p><strong>DOI:</strong> ${item.doi}</p>` : ''}
                ${item.volume ? `<p><strong>Số/Tập:</strong> ${item.volume}</p>` : ''}
                ${item.pages ? `<p><strong>Trang:</strong> ${item.pages}</p>` : ''}
            </div>
        </div>
    `;
}

function renderBookItem(item) {
    return `
        <div class="data-item">
            <div class="data-item-header">
                <div>
                    <h3 class="data-item-title">${item.title}</h3>
                    <span class="badge warning">${item.type}</span>
                </div>
                <div class="data-item-actions">
                    <button class="btn btn-sm btn-success" onclick="openModal('book', '${item.id}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteItem('books', '${item.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
            <div class="data-item-info">
                <p><strong>Tác giả:</strong> ${item.authors}</p>
                <p><strong>Nhà xuất bản:</strong> ${item.publisher}</p>
                <p><strong>Năm:</strong> ${item.year}</p>
                ${item.isbn ? `<p><strong>ISBN:</strong> ${item.isbn}</p>` : ''}
                ${item.pages ? `<p><strong>Số trang:</strong> ${item.pages}</p>` : ''}
            </div>
        </div>
    `;
}

function renderConferenceItem(item) {
    return `
        <div class="data-item">
            <div class="data-item-header">
                <div>
                    <h3 class="data-item-title">${item.title}</h3>
                    <span class="badge success">${item.level}</span>
                    <span class="badge warning">${item.type}</span>
                </div>
                <div class="data-item-actions">
                    <button class="btn btn-sm btn-success" onclick="openModal('conference', '${item.id}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteItem('conferences', '${item.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
            <div class="data-item-info">
                <p><strong>Hội nghị:</strong> ${item.name}</p>
                <p><strong>Tác giả:</strong> ${item.authors}</p>
                <p><strong>Địa điểm:</strong> ${item.location}</p>
                <p><strong>Ngày:</strong> ${formatDate(item.conferenceDate)}</p>
            </div>
        </div>
    `;
}

function renderStudentResearchItem(item) {
    const statusClass = item.status === 'Đạt giải' ? 'success' : 
                       item.status === 'Hoàn thành' ? 'success' : 'warning';
    return `
        <div class="data-item">
            <div class="data-item-header">
                <div>
                    <h3 class="data-item-title">${item.title}</h3>
                    <span class="badge ${statusClass}">${item.status}</span>
                </div>
                <div class="data-item-actions">
                    <button class="btn btn-sm btn-success" onclick="openModal('student-research', '${item.id}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteItem('studentResearch', '${item.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
            <div class="data-item-info">
                <p><strong>Sinh viên:</strong> ${item.students}</p>
                <p><strong>GVHD:</strong> ${item.supervisor}</p>
                <p><strong>Khoa/Bộ môn:</strong> ${item.department}</p>
                <p><strong>Năm học:</strong> ${item.academicYear}</p>
                ${item.award ? `<p><strong>Giải thưởng:</strong> ${item.award}</p>` : ''}
                ${item.description ? `<p><strong>Mô tả:</strong> ${item.description}</p>` : ''}
            </div>
        </div>
    `;
}

// Delete Item
function deleteItem(type, id) {
    if (confirm('Bạn có chắc chắn muốn xóa?')) {
        const dataArray = data[type];
        const index = dataArray.findIndex(i => i.id === id);
        if (index !== -1) {
            dataArray.splice(index, 1);
            saveData();
            
            // Determine current section
            const sectionMap = {
                'projects': 'projects',
                'articles': 'articles',
                'books': 'books',
                'conferences': 'conferences',
                'studentResearch': 'student-research'
            };
            
            renderData(sectionMap[type]);
            alert('Xóa thành công!');
        }
    }
}

// Search Functionality
['projects', 'articles', 'books', 'conferences', 'student-research'].forEach(section => {
    const searchInput = document.getElementById(`search-${section}`);
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase();
            const dataArray = getDataArray(section);
            const filtered = dataArray.filter(item => {
                const searchableText = JSON.stringify(item).toLowerCase();
                return searchableText.includes(searchTerm);
            });
            
            const listElement = document.getElementById(`${section}-list`);
            if (filtered.length === 0) {
                listElement.innerHTML = '<p class="no-data">Không tìm thấy kết quả</p>';
            } else {
                listElement.innerHTML = filtered.map(item => {
                    switch(section) {
                        case 'projects':
                            return renderProjectItem(item);
                        case 'articles':
                            return renderArticleItem(item);
                        case 'books':
                            return renderBookItem(item);
                        case 'conferences':
                            return renderConferenceItem(item);
                        case 'student-research':
                            return renderStudentResearchItem(item);
                        default:
                            return '';
                    }
                }).join('');
            }
        });
    }
});

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadData();
});

// Close modal when clicking outside
window.onclick = function(event) {
    const modal = document.getElementById('modal');
    if (event.target === modal) {
        closeModal();
    }
}
// ==================== GOOGLE SHEETS SYNC CONTROLS ====================

// Nút đồng bộ thủ công
function manualSync() {
    syncAllToSheets();
}

// Hiển thị trạng thái kết nối
function updateConnectionStatus() {
    const statusElement = document.getElementById('connection-status');
    if (statusElement) {
        if (isOnline) {
            statusElement.innerHTML = '<i class="fas fa-check-circle"></i> Đã kết nối Google Sheets';
            statusElement.style.color = '#10b981';
        } else {
            statusElement.innerHTML = '<i class="fas fa-exclamation-circle"></i> Offline - Dùng dữ liệu local';
            statusElement.style.color = '#f59e0b';
        }
    }
}

// Cập nhật trạng thái mỗi 5 giây
setInterval(updateConnectionStatus, 5000);
// ==================== BACKUP & RESTORE FUNCTIONS ====================

// Export dữ liệu ra file JSON
function exportData() {
    const exportObj = {
        version: '1.0',
        exportDate: new Date().toISOString(),
        data: data
    };
    
    const dataStr = JSON.stringify(exportObj, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    
    const fileName = `backup-qlkhcn-${new Date().toISOString().slice(0,10)}.json`;
    link.download = fileName;
    
    link.click();
    URL.revokeObjectURL(url);
    
    localStorage.setItem('lastBackupDate', new Date().toISOString());
    alert('✅ Xuất file backup thành công!\n\nFile: ' + fileName);
}

// Import dữ liệu từ file JSON
function importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    
    input.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const importObj = JSON.parse(event.target.result);
                
                if (!importObj.data) {
                    throw new Error('File không đúng định dạng');
                }
                
                const confirmImport = confirm(
                    '⚠️ CẢNH BÁO!\n\n' +
                    'Thao tác này sẽ GHI ĐÈ toàn bộ dữ liệu hiện tại.\n\n' +
                    'Bạn có chắc chắn muốn tiếp tục?'
                );
                
                if (!confirmImport) return;
                
                data = importObj.data;
                saveData();
                
                alert('✅ Nhập dữ liệu thành công!\n\nTrang sẽ tự động tải lại.');
                location.reload();
                
            } catch (error) {
                alert('❌ LỖI: File không hợp lệ!\n\n' + error.message);
            }
        };
        reader.readAsText(file);
    };
    
    input.click();
}
// ==================== AUTO SYNC TO GOOGLE SHEETS ====================

// Đồng bộ tự động khi thêm/sửa/xóa
function autoSyncToSheets() {
    if (typeof syncAllToSheets === 'function' && isOnline) {
        // Debounce: chỉ sync sau 2 giây không có thay đổi
        clearTimeout(window.autoSyncTimer);
        window.autoSyncTimer = setTimeout(() => {
            console.log('Auto syncing to Google Sheets...');
            syncAllToSheets().catch(err => {
                console.error('Auto sync error:', err);
            });
        }, 2000);
    }
}

// Override hàm saveData để tự động sync
const originalSaveData = saveData;
saveData = function() {
    originalSaveData();
    autoSyncToSheets();
};
