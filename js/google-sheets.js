// ==================== GOOGLE SHEETS INTEGRATION (FIXED) ====================

// ⚠️ THAY ĐỔI URL NÀY
const GOOGLE_SHEETS_API_URL = 'https://script.google.com/macros/s/AKfycbwW326qlDl8b8AoR5aNwJEWmjVWCHP7_U2C7u-IchlHtbYH3_bWbDBQVMsJthH-7J_abA/exec';

let isOnline = true;
let syncInProgress = false;

// Kiểm tra kết nối
async function checkConnection() {
    try {
        const response = await fetch(GOOGLE_SHEETS_API_URL + '?action=test', {
            method: 'GET',
            redirect: 'follow'
        });
        isOnline = true;
        updateConnectionStatus(true);
        return true;
    } catch (error) {
        console.error('Connection check failed:', error);
        isOnline = false;
        updateConnectionStatus(false);
        return false;
    }
}

// Cập nhật trạng thái kết nối
function updateConnectionStatus(online) {
    const statusEl = document.getElementById('connection-status');
    if (statusEl) {
        if (online) {
            statusEl.innerHTML = '<i class="fas fa-check-circle"></i> Đã kết nối';
        } else {
            statusEl.innerHTML = '<i class="fas fa-times-circle"></i> Mất kết nối';
        }
    }
}

// Lấy dữ liệu từ localStorage
function getLocalData() {
    const savedData = localStorage.getItem('researchData');
    if (savedData) {
        return JSON.parse(savedData);
    }
    return {
        projects: [],
        articles: [],
        books: [],
        conferences: [],
        studentResearch: []
    };
}

// Đồng bộ toàn bộ dữ liệu
async function syncAllToSheets() {
    if (syncInProgress) {
        showNotification('Đang đồng bộ, vui lòng đợi...', 'warning');
        return;
    }
    
    syncInProgress = true;
    showNotification('Đang đồng bộ dữ liệu...', 'info');
    
    try {
        // LẤY DỮ LIỆU TỪ LOCALSTORAGE
        const dataToSync = getLocalData();
        
        console.log('=== SYNC DEBUG ===');
        console.log('Data to sync:', dataToSync);
        console.log('Projects:', dataToSync.projects?.length || 0);
        console.log('Articles:', dataToSync.articles?.length || 0);
        console.log('Books:', dataToSync.books?.length || 0);
        console.log('Conferences:', dataToSync.conferences?.length || 0);
        console.log('Student Research:', dataToSync.studentResearch?.length || 0);
        
        // Đếm tổng số mục
        const totalItems = 
            (dataToSync.projects?.length || 0) +
            (dataToSync.articles?.length || 0) +
            (dataToSync.books?.length || 0) +
            (dataToSync.conferences?.length || 0) +
            (dataToSync.studentResearch?.length || 0);
        
        console.log('Total items:', totalItems);
        
        if (totalItems === 0) {
            showNotification('⚠️ Không có dữ liệu để đồng bộ', 'warning');
            syncInProgress = false;
            return;
        }
        
        // Chuyển dữ liệu thành JSON string
        const dataStr = JSON.stringify(dataToSync);
        console.log('Data string length:', dataStr.length);
        
        // Tạo callback name
        const callbackName = 'syncCallback_' + Date.now();
        
        // Tạo callback function
        window[callbackName] = function(result) {
            console.log('Sync callback result:', result);
            
            if (result && result.success) {
                console.log('✅ Sync successful!');
                showNotification(`✅ Đã đồng bộ ${totalItems} mục lên Google Sheets!`, 'success');
                localStorage.setItem('lastSyncDate', new Date().toISOString());
            } else {
                console.error('Sync failed:', result);
                showNotification('❌ Đồng bộ thất bại: ' + (result?.message || 'Unknown error'), 'error');
            }
            
            // Cleanup
            delete window[callbackName];
            const script = document.getElementById('sync-script-' + callbackName);
            if (script && script.parentNode) {
                script.parentNode.removeChild(script);
            }
            syncInProgress = false;
        };
        
        // Tạo URL
        const params = new URLSearchParams({
            action: 'syncAll',
            callback: callbackName,
            data: dataStr
        });
        
        const url = `${GOOGLE_SHEETS_API_URL}?${params.toString()}`;
        console.log('Sync URL length:', url.length);
        
        // Kiểm tra URL không quá dài (giới hạn 8000 ký tự)
        if (url.length > 8000) {
            showNotification('⚠️ Dữ liệu quá lớn, vui lòng xuất file backup', 'warning');
            syncInProgress = false;
            return;
        }
        
        // Tạo script tag để gửi request (JSONP)
        const script = document.createElement('script');
        script.id = 'sync-script-' + callbackName;
        script.src = url;
        
        script.onerror = function(error) {
            console.error('Script load error:', error);
            showNotification('❌ Không thể kết nối Google Sheets', 'error');
            delete window[callbackName];
            syncInProgress = false;
        };
        
        document.body.appendChild(script);
        
        // Timeout sau 15 giây
        setTimeout(() => {
            if (window[callbackName]) {
                console.warn('Sync timeout');
                showNotification('⏱️ Timeout - Vui lòng thử lại', 'warning');
                delete window[callbackName];
                const script = document.getElementById('sync-script-' + callbackName);
                if (script && script.parentNode) {
                    script.parentNode.removeChild(script);
                }
                syncInProgress = false;
            }
        }, 15000);
        
    } catch (error) {
        console.error('Sync error:', error);
        showNotification('❌ Lỗi: ' + error.message, 'error');
        syncInProgress = false;
    }
}

async function loadFromSheets() {
    showNotification('Đang tải dữ liệu từ Google Sheets...', 'info');
    
    try {
        const sheets = ['projects', 'articles', 'books', 'conferences', 'studentResearch'];
        const loadedData = {};
        let hasData = false;
        
        for (const sheet of sheets) {
            const url = `${GOOGLE_SHEETS_API_URL}?action=getAll&sheet=${sheet}`;
            const response = await fetch(url);
            const text = await response.text();
            const result = JSON.parse(text);
            
            if (result.success && result.data && result.data.length > 0) {
                loadedData[sheet] = result.data;
                hasData = true;
            } else {
                loadedData[sheet] = [];
            }
        }
        
        if (hasData) {
            localStorage.setItem('researchData', JSON.stringify(loadedData));
            
            if (window.data) {
                window.data = loadedData;
            }
            
            showNotification('✅ Tải dữ liệu thành công!', 'success');
            
            // ❌ XÓA DÒNG NÀY:
            // setTimeout(() => location.reload(), 1000);
            
            // ✅ THAY BẰNG: Cập nhật UI không reload
            updateStats();
            renderRecentActivities();
            
            return true;
        } else {
            showNotification('Chưa có dữ liệu trên Google Sheets', 'warning');
            return false;
        }
    } catch (error) {
        console.error('Error loading from Sheets:', error);
        showNotification('Không thể tải dữ liệu từ Google Sheets', 'error');
        return false;
    }
}

// Đồng bộ thủ công
function manualSync() {
    console.log('Manual sync triggered');
    syncAllToSheets();
}

// Test API
async function testAPI() {
    console.log('=== TESTING API ===');
    console.log('URL:', GOOGLE_SHEETS_API_URL);
    
    try {
        showNotification('Đang test API...', 'info');
        
        const testUrl = GOOGLE_SHEETS_API_URL + '?action=test';
        const response = await fetch(testUrl);
        const text = await response.text();
        const result = JSON.parse(text);
        
        console.log('Test result:', result);
        
        if (result.success) {
            showNotification('✅ API hoạt động tốt!', 'success');
            alert('✅ API HOẠT ĐỘNG!\n\n' + JSON.stringify(result, null, 2));
        } else {
            showNotification('⚠️ API trả về lỗi', 'warning');
            alert('⚠️ Lỗi:\n\n' + result.message);
        }
    } catch (error) {
        console.error('Test error:', error);
        showNotification('❌ Lỗi: ' + error.message, 'error');
        alert('❌ LỖI:\n\n' + error.message);
    }
}

// Debug data
function debugData() {
    console.log('=== DEBUG DATA ===');
    
    const savedData = localStorage.getItem('researchData');
    console.log('localStorage raw:', savedData);
    
    if (savedData) {
        const parsed = JSON.parse(savedData);
        console.log('Parsed data:', parsed);
        console.log('Projects:', parsed.projects?.length || 0);
        console.log('Articles:', parsed.articles?.length || 0);
        console.log('Books:', parsed.books?.length || 0);
        console.log('Conferences:', parsed.conferences?.length || 0);
        console.log('Student Research:', parsed.studentResearch?.length || 0);
        
        // Log chi tiết từng mục
        if (parsed.projects?.length > 0) {
            console.log('Project details:', parsed.projects);
        }
    } else {
        console.log('❌ No data in localStorage!');
    }
    
    if (window.data) {
        console.log('window.data:', window.data);
    }
    
    alert('Xem Console (F12) để xem chi tiết');
}

// Hiển thị thông báo
function showNotification(message, type = 'info') {
    const oldNotification = document.querySelector('.notification');
    if (oldNotification) {
        oldNotification.remove();
    }
    
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 80px;
        right: 20px;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        z-index: 9999;
        animation: slideIn 0.3s ease-out;
        max-width: 400px;
        font-weight: 500;
    `;
    
    const colors = {
        'success': 'background: #10b981; color: white;',
        'error': 'background: #ef4444; color: white;',
        'warning': 'background: #f59e0b; color: white;',
        'info': 'background: #3b82f6; color: white;'
    };
    
    notification.style.cssText += colors[type] || colors.info;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(400px); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(400px); opacity: 0; }
    }
`;
document.head.appendChild(style);

// Kiểm tra kết nối khi load trang
checkConnection();
setInterval(checkConnection, 30000);

console.log('✅ Google Sheets module loaded');
// ==================== SMART AUTO-SYNC ====================

let autoSyncTimer = null;
let lastSyncTime = 0;
const SYNC_INTERVAL = 30000; // 30 giây

// Auto-sync thông minh (không làm gián đoạn)
function smartAutoSync() {
    // Hủy timer cũ
    if (autoSyncTimer) {
        clearTimeout(autoSyncTimer);
    }
    
    // Kiểm tra thời gian sync gần nhất
    const now = Date.now();
    const timeSinceLastSync = now - lastSyncTime;
    
    // Nếu vừa sync (< 30 giây), bỏ qua
    if (timeSinceLastSync < SYNC_INTERVAL) {
        console.log('Skipping sync (too soon)');
        return;
    }
    
    // Kiểm tra người dùng có đang nhập liệu không
    const activeElement = document.activeElement;
    const isTyping = activeElement && (
        activeElement.tagName === 'INPUT' ||
        activeElement.tagName === 'TEXTAREA' ||
        activeElement.tagName === 'SELECT' ||
        activeElement.isContentEditable
    );
    
    if (isTyping) {
        console.log('User is typing, delay sync');
        // Đợi 5 giây nữa
        autoSyncTimer = setTimeout(smartAutoSync, 5000);
        return;
    }
    
    // Kiểm tra có modal đang mở không
    const hasOpenModal = document.querySelector('.modal.show') !== null;
    if (hasOpenModal) {
        console.log('Modal is open, delay sync');
        autoSyncTimer = setTimeout(smartAutoSync, 5000);
        return;
    }
    
    // OK, có thể sync
    console.log('Auto-syncing in background...');
    lastSyncTime = now;
    
    if (typeof syncAllToSheets === 'function') {
        syncAllToSheets().catch(err => {
            console.error('Auto-sync error:', err);
        });
    }
}

// Gọi smartAutoSync khi saveData()
window.addEventListener('data-saved', () => {
    smartAutoSync();
});
