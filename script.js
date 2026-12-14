
const $ = id => document.getElementById(id);

const STORAGE_KEY = "edutrack_students_v2";

const sampleStudents = [
    { id: 1001, name: "Rahul Sharma", email: "rahul@example.com", department: "Computer Science" },
    { id: 1002, name: "Priya Verma", email: "priya@example.com", department: "Information Technology" },
    { id: 1003, name: "Aman Gupta", email: "aman@example.com", department: "Electronics" },
    { id: 1004, name: "Sneha Patel", email: "sneha@example.com", department: "Computer Science" },
    { id: 1005, name: "Rohan Singh", email: "rohan@example.com", department: "Mechanical Engineering" },
    { id: 1006, name: "Anjali Mehta", email: "anjali@example.com", department: "Civil Engineering" },
    { id: 1007, name: "Karan Malhotra", email: "karan@example.com", department: "Information Technology" },
    { id: 1008, name: "Neha Kapoor", email: "neha@example.com", department: "Business Administration" }
].map(student => ({
    ...student,
    createdAt: new Date(Date.now() - 86400000).toISOString()
}));

let students;

try {
    const saved = localStorage.getItem(STORAGE_KEY);
    students = saved ? JSON.parse(saved) : sampleStudents;
    if (!Array.isArray(students)) students = sampleStudents;
} catch {
    students = sampleStudents;
}

let editingId = null;
let toastTimer;

const avatarColors = [
    ["#eee8ff", "#7956e9"],
    ["#dbeafe", "#2563eb"],
    ["#dcfce7", "#15803d"],
    ["#fce7f3", "#db2777"],
    ["#ffedd5", "#ea580c"],
    ["#cffafe", "#0891b2"]
];

// Save records

function saveStudents() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
}

// Prevent HTML injection

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));
}

// Notifications

function showToast(message) {
    const toast = $("toast");

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}

// Update dashboard statistics

function updateStats() {
    $("count").textContent = students.length;

    const departments = new Set(
        students.map(student => student.department)
    );

    $("departmentCount").textContent = departments.size;

    const today = new Date().toDateString();

    $("recentCount").textContent = students.filter(student =>
        new Date(student.createdAt).toDateString() === today
    ).length;
}

// Department chart

function renderChart() {
    const departmentData = {};

    students.forEach(student => {
        departmentData[student.department] =
            (departmentData[student.department] || 0) + 1;
    });

    const chart = $("departmentChart");

    if (students.length === 0) {
        chart.textContent = "No department data available.";
        return;
    }

    chart.innerHTML = Object.entries(departmentData)
        .sort((a, b) => b[1] - a[1])
        .map(([department, count]) => {
            const percentage = (count / students.length) * 100;

            return `
                <div class="chart-row">
                    <div class="chart-label">
                        <span>${escapeHTML(department)}</span>
                        <span>${count} students · ${percentage.toFixed(0)}%</span>
                    </div>
                    <div class="chart-track">
                        <div class="chart-fill"
                             style="width:${percentage}%">
                        </div>
                    </div>
                </div>
            `;
        }).join("");
}

// Display student records

function renderStudents() {
    const search = $("search").value.toLowerCase().trim();
    const department = $("filter").value;

    const filtered = students.filter(student => {
        const matchesSearch =
            student.name.toLowerCase().includes(search) ||
            student.email.toLowerCase().includes(search);

        const matchesDepartment =
            !department || student.department === department;

        return matchesSearch && matchesDepartment;
    });

    $("records").innerHTML = filtered.map(student => {
        const initials = student.name
            .split(/\s+/)
            .slice(0, 2)
            .map(word => word.charAt(0))
            .join("")
            .toUpperCase();

        const color = avatarColors[
            Number(student.id) % avatarColors.length
        ];

        return `
            <tr>
                <td>
                    <div class="student-cell">
                        <div class="student-avatar"
                             style="background:${color[0]};color:${color[1]}">
                            ${escapeHTML(initials)}
                        </div>
                        <div>
                            <div class="student-name">
                                ${escapeHTML(student.name)}
                            </div>
                            <div class="student-id">
                                STU-${escapeHTML(student.id)}
                            </div>
                        </div>
                    </div>
                </td>

                <td>${escapeHTML(student.email)}</td>

                <td>
                    <span class="department-badge">
                        ${escapeHTML(student.department)}
                    </span>
                </td>

                <td>
                    <span class="status-badge">● Active</span>
                </td>

                <td>
                    <button class="action-btn edit-btn"
                            data-edit="${Number(student.id)}"
                            title="Edit student"
                            aria-label="Edit student">
                        <i class="fa-solid fa-pen"></i>
                    </button>

                    <button class="action-btn delete-btn"
                            data-delete="${Number(student.id)}"
                            title="Delete student"
                            aria-label="Delete student">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join("");

    $("empty").hidden = filtered.length !== 0;

    $("tableInfo").textContent =
        `Showing ${filtered.length} of ${students.length} students`;

    updateStats();
    renderChart();
}

// Add or update a student

$("studentForm").addEventListener("submit", event => {
    event.preventDefault();

    const name = $("name").value.trim();
    const email = $("email").value.trim();
    const department = $("department").value;

    if (!name || !email || !department) {
        showToast("Please complete all fields.");
        return;
    }

    const duplicate = students.some(student =>
        student.email.toLowerCase() === email.toLowerCase() &&
        student.id !== editingId
    );

    if (duplicate) {
        showToast("This email is already registered.");
        return;
    }

    if (editingId !== null) {
        const student = students.find(s => s.id === editingId);

        if (student) {
            student.name = name;
            student.email = email;
            student.department = department;
        }

        showToast("Student updated successfully!");

    } else {
        const newId = Math.max(
            1000,
            ...students.map(student => Number(student.id))
        ) + 1;

        students.push({
            id: newId,
            name,
            email,
            department,
            createdAt: new Date().toISOString()
        });

        showToast("Student registered successfully!");
    }

    saveStudents();
    resetForm();
    renderStudents();
});

// Edit student

function editStudent(id) {
    const student = students.find(s => s.id === id);

    if (!student) return;

    editingId = id;

    $("name").value = student.name;
    $("email").value = student.email;
    $("department").value = student.department;

    $("formTitle").textContent = "Edit Student Details";

    $("save").innerHTML =
        '<i class="fa-solid fa-check"></i> Save Changes';

    $("cancel").hidden = false;

    $("studentForm").scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

    $("name").focus();
}

// Delete student

function deleteStudent(id) {
    const student = students.find(s => s.id === id);

    if (!student) return;

    const confirmed = confirm(
        `Are you sure you want to delete ${student.name}?`
    );

    if (!confirmed) return;

    students = students.filter(student => student.id !== id);

    if (editingId === id) resetForm();

    saveStudents();
    renderStudents();

    showToast("Student deleted successfully.");
}

// Table button events

$("records").addEventListener("click", event => {
    const editButton = event.target.closest("[data-edit]");
    const deleteButton = event.target.closest("[data-delete]");

    if (editButton) {
        editStudent(Number(editButton.dataset.edit));
    }

    if (deleteButton) {
        deleteStudent(Number(deleteButton.dataset.delete));
    }
});

// Reset form

function resetForm() {
    editingId = null;

    $("studentForm").reset();

    $("formTitle").textContent = "Register New Student";

    $("save").innerHTML =
        '<i class="fa-solid fa-plus"></i> Add Student';

    $("cancel").hidden = true;
}

$("cancel").addEventListener("click", resetForm);

// Search and filter

$("search").addEventListener("input", renderStudents);

$("filter").addEventListener("change", renderStudents);

// Export CSV

function csvCell(value) {
    let text = String(value);

    if (/^\s*[=+\-@\t\r]/.test(text)) {
        text = "'" + text;
    }

    return '"' + text.replace(/"/g, '""') + '"';
}

$("exportBtn").addEventListener("click", () => {
    if (students.length === 0) {
        showToast("No student records to export.");
        return;
    }

    const rows = [
        ["Student ID", "Name", "Email", "Department"],
        ...students.map(student => [
            student.id,
            student.name,
            student.email,
            student.department
        ])
    ];

    const csv = rows.map(row =>
        row.map(csvCell).join(",")
    ).join("\n");

    const blob = new Blob([csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "student_records.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    showToast("Student records exported successfully!");
});

// Dark mode

function updateThemeButton() {
    const dark = document.body.classList.contains("dark");

    $("themeToggle").innerHTML = dark
        ? '<i class="fa-solid fa-sun"></i> Light mode'
        : '<i class="fa-solid fa-moon"></i> Dark mode';
}

if (localStorage.getItem("edutrack_theme") === "dark") {
    document.body.classList.add("dark");
}

$("themeToggle").addEventListener("click", () => {
    document.body.classList.toggle("dark");

    localStorage.setItem(
        "edutrack_theme",
        document.body.classList.contains("dark") ? "dark" : "light"
    );

    updateThemeButton();
});

// Sidebar navigation

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", () => {
        document.querySelectorAll(".nav-link").forEach(item => {
            item.classList.remove("active");
        });

        link.classList.add("active");
    });
});

// Current date

$("today").textContent = new Date().toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric"
});

// Initialize dashboard

saveStudents();
updateThemeButton();
renderStudents();
