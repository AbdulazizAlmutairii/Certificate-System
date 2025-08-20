// Page Navigation
document.addEventListener('DOMContentLoaded', function() {
    const navBtns = document.querySelectorAll('.nav-btn');
    const pages = document.querySelectorAll('.page');
    
    navBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const targetPage = this.dataset.page;
            
            // Remove active class from all buttons and pages
            navBtns.forEach(b => b.classList.remove('active'));
            pages.forEach(p => p.classList.remove('active'));
            
            // Add active class to clicked button and target page
            this.classList.add('active');
            document.getElementById(targetPage).classList.add('active');
            
            // Add fade-in animation
            document.getElementById(targetPage).classList.add('fade-in');
            setTimeout(() => {
                document.getElementById(targetPage).classList.remove('fade-in');
            }, 600);
        });
    });
});

// Certificate Form Handler
document.getElementById('certificateForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const formData = new FormData(this);
    const employeeName = formData.get('employee_name');
    const courseTitle = formData.get('course_title');
    const issueDate = formData.get('issue_date');
    
    // Simulate form submission
    showNotification('تم إنشاء الشهادة بنجاح!', 'success');
    
    // Add to table
    addCertificateToTable(employeeName, courseTitle, issueDate);
    
    // Reset form
    this.reset();
});

// CSV Upload Handler
const uploadArea = document.getElementById('uploadArea');
const csvFileInput = document.getElementById('csvFile');
const uploadBtn = document.getElementById('uploadBtn');

uploadArea.addEventListener('click', () => csvFileInput.click());

uploadArea.addEventListener('dragover', function(e) {
    e.preventDefault();
    this.classList.add('dragover');
});

uploadArea.addEventListener('dragleave', function(e) {
    e.preventDefault();
    this.classList.remove('dragover');
});

uploadArea.addEventListener('drop', function(e) {
    e.preventDefault();
    this.classList.remove('dragover');
    
    const files = e.dataTransfer.files;
    if (files.length > 0 && files[0].name.endsWith('.csv')) {
        handleFileUpload(files[0]);
    } else {
        showNotification('يرجى اختيار ملف CSV صحيح', 'error');
    }
});

csvFileInput.addEventListener('change', function() {
    if (this.files.length > 0) {
        handleFileUpload(this.files[0]);
    }
});

function handleFileUpload(file) {
    uploadArea.innerHTML = `
        <i class="fas fa-file-csv" style="color: #4caf50;"></i>
        <p style="color: #4caf50;">${file.name}</p>
        <small>جاهز للرفع</small>
    `;
    uploadBtn.style.display = 'block';
    uploadBtn.onclick = () => uploadFile(file);
}

function uploadFile(file) {
    // Simulate file upload
    uploadBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الرفع...';
    uploadBtn.disabled = true;
    
    setTimeout(() => {
        showNotification('تم رفع الملف بنجاح!', 'success');
        uploadBtn.innerHTML = '<i class="fas fa-check"></i> تم الرفع';
        
        setTimeout(() => {
            resetUploadArea();
        }, 2000);
    }, 2000);
}

function resetUploadArea() {
    uploadArea.innerHTML = `
        <i class="fas fa-cloud-upload-alt"></i>
        <p>اسحب الملف هنا أو اضغط للاختيار</p>
    `;
    uploadBtn.style.display = 'none';
    uploadBtn.disabled = false;
    uploadBtn.innerHTML = '<i class="fas fa-upload"></i> رفع الملف';
    csvFileInput.value = '';
}

// Search Functionality
const searchInput = document.getElementById('searchInput');
searchInput.addEventListener('input', function() {
    const searchTerm = this.value.toLowerCase();
    const tableRows = document.querySelectorAll('#certificatesTable tbody tr');
    
    tableRows.forEach(row => {
        const employeeName = row.cells[0].textContent.toLowerCase();
        const courseTitle = row.cells[1].textContent.toLowerCase();
        
        if (employeeName.includes(searchTerm) || courseTitle.includes(searchTerm)) {
            row.style.display = '';
            row.style.animation = 'fadeInUp 0.3s ease';
        } else {
            row.style.display = 'none';
        }
    });
});

// Add Certificate to Table
function addCertificateToTable(employeeName, courseTitle, issueDate) {
    const tableBody = document.querySelector('#certificatesTable tbody');
    const row = document.createElement('tr');
    
    row.innerHTML = `
        <td>${employeeName}</td>
        <td>${courseTitle}</td>
        <td>${issueDate}</td>
        <td>
            <button class="btn btn-sm btn-download" onclick="downloadCertificate('${employeeName}')">
                <i class="fas fa-download"></i>
                تحميل
            </button>
        </td>
    `;
    
    row.style.animation = 'fadeInUp 0.6s ease';
    tableBody.appendChild(row);
}

// Download Certificate
function downloadCertificate(employeeName) {
    showNotification(`جاري تحميل شهادة ${employeeName}...`, 'info');
    
    // Simulate download
    setTimeout(() => {
        showNotification('تم تحميل الشهادة بنجاح!', 'success');
    }, 1500);
}

// Download button event listeners
document.addEventListener('click', function(e) {
    if (e.target.classList.contains('btn-download') || e.target.closest('.btn-download')) {
        const btn = e.target.classList.contains('btn-download') ? e.target : e.target.closest('.btn-download');
        const row = btn.closest('tr');
        const employeeName = row.cells[0].textContent;
        
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> تحميل...';
        btn.disabled = true;
        
        setTimeout(() => {
            showNotification(`تم تحميل شهادة ${employeeName} بنجاح!`, 'success');
            btn.innerHTML = '<i class="fas fa-download"></i> تحميل';
            btn.disabled = false;
        }, 1500);
    }
});

// Notification System
function showNotification(message, type = 'info') {
    // Remove existing notifications
    const existingNotifications = document.querySelectorAll('.notification');
    existingNotifications.forEach(notification => notification.remove());
    
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    
    const icon = type === 'success' ? 'check-circle' : 
                 type === 'error' ? 'exclamation-circle' : 
                 'info-circle';
    
    notification.innerHTML = `
        <i class="fas fa-${icon}"></i>
        <span>${message}</span>
        <button onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    document.body.appendChild(notification);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 5000);
}

// Add notification styles
const notificationStyles = `
    .notification {
        position: fixed;
        top: 20px;
        right: 20px;
        background: white;
        border-radius: 12px;
        padding: 15px 20px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
        display: flex;
        align-items: center;
        gap: 12px;
        z-index: 1000;
        animation: slideInRight 0.3s ease;
        max-width: 400px;
        border-right: 4px solid;
    }
    
    .notification-success {
        border-right-color: #4caf50;
        color: #2e7d32;
    }
    
    .notification-error {
        border-right-color: #f44336;
        color: #c62828;
    }
    
    .notification-info {
        border-right-color: #2196f3;
        color: #1565c0;
    }
    
    .notification button {
        background: none;
        border: none;
        cursor: pointer;
        opacity: 0.5;
        padding: 5px;
        margin-right: auto;
    }
    
    .notification button:hover {
        opacity: 1;
    }
    
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @media (max-width: 768px) {
        .notification {
            right: 10px;
            left: 10px;
            max-width: none;
        }
    }
`;

// Inject notification styles
const styleSheet = document.createElement('style');
styleSheet.textContent = notificationStyles;
document.head.appendChild(styleSheet);

// Form validation and enhancement
document.querySelectorAll('input[required]').forEach(input => {
    input.addEventListener('blur', function() {
        if (!this.value.trim()) {
            this.style.borderColor = '#f44336';
            this.style.boxShadow = '0 0 0 3px rgba(244, 67, 54, 0.1)';
        } else {
            this.style.borderColor = '#4caf50';
            this.style.boxShadow = '0 0 0 3px rgba(76, 175, 80, 0.1)';
        }
    });
    
    input.addEventListener('input', function() {
        if (this.value.trim()) {
            this.style.borderColor = '#e1e5e9';
            this.style.boxShadow = 'none';
        }
    });
});

// Smooth scrolling and animations
function addScrollAnimations() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.animation = 'fadeInUp 0.6s ease forwards';
            }
        });
    }, observerOptions);

    document.querySelectorAll('.card').forEach(card => {
        observer.observe(card);
    });
}

// Initialize animations
addScrollAnimations();

// Auto-save form data to prevent data loss
const formInputs = document.querySelectorAll('#certificateForm input');
formInputs.forEach(input => {
    // Load saved data
    const savedValue = localStorage.getItem(`form_${input.name}`);
    if (savedValue && input.type !== 'file') {
        input.value = savedValue;
    }
    
    // Save data on change
    input.addEventListener('input', function() {
        if (this.type !== 'file') {
            localStorage.setItem(`form_${this.name}`, this.value);
        }
    });
});

// Clear saved form data on successful submission
document.getElementById('certificateForm').addEventListener('submit', function() {
    formInputs.forEach(input => {
        localStorage.removeItem(`form_${input.name}`);
    });
});

// Table sorting functionality
function sortTable(columnIndex) {
    const table = document.getElementById('certificatesTable');
    const tbody = table.querySelector('tbody');
    const rows = Array.from(tbody.querySelectorAll('tr'));
    
    rows.sort((a, b) => {
        const aText = a.cells[columnIndex].textContent.trim();
        const bText = b.cells[columnIndex].textContent.trim();
        
        // For date column
        if (columnIndex === 2) {
            return new Date(aText) - new Date(bText);
        }
        
        return aText.localeCompare(bText, 'ar');
    });
    
    // Re-append sorted rows
    rows.forEach(row => tbody.appendChild(row));
}

// Add click handlers to table headers
document.querySelectorAll('#certificatesTable th').forEach((th, index) => {
    if (index < 3) { // Only for first 3 columns
        th.style.cursor = 'pointer';
        th.style.userSelect = 'none';
        th.addEventListener('click', () => sortTable(index));
        
        // Add sort indicator
        th.innerHTML += ' <i class="fas fa-sort" style="opacity: 0.5; font-size: 0.8em;"></i>';
    }
});

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
    // Ctrl/Cmd + 1,2,3 for page navigation
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey) {
        const pages = ['home', 'upload', 'list'];
        const keyNum = parseInt(e.key);
        
        if (keyNum >= 1 && keyNum <= 3) {
            e.preventDefault();
            const targetBtn = document.querySelector(`[data-page="${pages[keyNum - 1]}"]`);
            if (targetBtn) targetBtn.click();
        }
    }
    
    // Escape to close notifications
    if (e.key === 'Escape') {
        document.querySelectorAll('.notification').forEach(n => n.remove());
    }
});

// Print functionality
function printCertificates() {
    const printWindow = window.open('', '_blank');
    const tableHTML = document.getElementById('certificatesTable').outerHTML;
    
    printWindow.document.write(`
        <!DOCTYPE html>
        <html dir="rtl">
        <head>
            <meta charset="UTF-8">
            <title>قائمة الشهادات</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 20px; }
                table { width: 100%; border-collapse: collapse; }
                th, td { border: 1px solid #ddd; padding: 12px; text-align: right; }
                th { background-color: #f5f5f5; font-weight: bold; }
                .btn { display: none; }
                @media print {
                    body { margin: 0; }
                }
            </style>
        </head>
        <body>
            <h2>قائمة الشهادات</h2>
            ${tableHTML}
        </body>
        </html>
    `);
    
    printWindow.document.close();
    printWindow.print();
}

// Export to CSV functionality
function exportToCSV() {
    const table = document.getElementById('certificatesTable');
    const rows = table.querySelectorAll('tr');
    let csvContent = '';
    
    rows.forEach((row, index) => {
        const cells = row.querySelectorAll(index === 0 ? 'th' : 'td');
        const rowData = [];
        
        cells.forEach((cell, cellIndex) => {
            if (cellIndex < 3) { // Skip actions column
                rowData.push(`"${cell.textContent.trim()}"`);
            }
        });
        
        csvContent += rowData.join(',') + '\n';
    });
    
    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'certificates.csv';
    link.click();
    
    showNotification('تم تصدير البيانات بنجاح!', 'success');
}

// Add export buttons to list page
function addExportButtons() {
    const cardHeader = document.querySelector('#list .card-header');
    const exportContainer = document.createElement('div');
    exportContainer.style.display = 'flex';
    exportContainer.style.gap = '10px';
    exportContainer.innerHTML = `
        <button class="btn btn-sm" onclick="printCertificates()" style="background: #607d8b; color: white;">
            <i class="fas fa-print"></i> طباعة
        </button>
        <button class="btn btn-sm" onclick="exportToCSV()" style="background: #795548; color: white;">
            <i class="fas fa-file-export"></i> تصدير CSV
        </button>
    `;
    cardHeader.appendChild(exportContainer);
}

// Initialize export buttons
addExportButtons();

// Enhanced file type validation
function validateFile(file) {
    const allowedTypes = ['text/csv', 'application/vnd.ms-excel'];
    const maxSize = 10 * 1024 * 1024; // 10MB
    
    if (!allowedTypes.includes(file.type) && !file.name.endsWith('.csv')) {
        showNotification('نوع الملف غير مدعوم. يرجى اختيار ملف CSV', 'error');
        return false;
    }
    
    if (file.size > maxSize) {
        showNotification('حجم الملف كبير جداً. الحد الأقصى 10 ميجابايت', 'error');
        return false;
    }
    
    return true;
}

// Update file upload handler to include validation
const originalHandleFileUpload = handleFileUpload;
handleFileUpload = function(file) {
    if (validateFile(file)) {
        originalHandleFileUpload(file);
    } else {
        resetUploadArea();
    }
};

// Loading states for better UX
function showLoading(element, text = 'جاري التحميل...') {
    const originalContent = element.innerHTML;
    element.dataset.originalContent = originalContent;
    element.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${text}`;
    element.disabled = true;
}

function hideLoading(element) {
    element.innerHTML = element.dataset.originalContent || element.innerHTML;
    element.disabled = false;
}

// Initialize tooltips (simple implementation)
function initTooltips() {
    const tooltipElements = document.querySelectorAll('[data-tooltip]');
    
    tooltipElements.forEach(element => {
        element.addEventListener('mouseenter', function() {
            const tooltip = document.createElement('div');
            tooltip.className = 'tooltip';
            tooltip.textContent = this.dataset.tooltip;
            document.body.appendChild(tooltip);
            
            const rect = this.getBoundingClientRect();
            tooltip.style.cssText = `
                position: absolute;
                top: ${rect.top - tooltip.offsetHeight - 5}px;
                left: ${rect.left + rect.width / 2 - tooltip.offsetWidth / 2}px;
                background: rgba(0, 0, 0, 0.8);
                color: white;
                padding: 5px 10px;
                border-radius: 4px;
                font-size: 12px;
                z-index: 1000;
                pointer-events: none;
            `;
        });
        
        element.addEventListener('mouseleave', function() {
            document.querySelectorAll('.tooltip').forEach(t => t.remove());
        });
    });
}

// Initialize tooltips
initTooltips();

console.log('نظام الشهادات تم تحميله بنجاح! 🎓');