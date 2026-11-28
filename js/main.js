// اتباع إعداد الوضع (فاتح / داكن) الخاص بالجهاز
document.documentElement.dataset.bsTheme =
  window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";

// ===== الخطوة 2: كلاس الطالب مع الحقول الخاصة (Private Fields) =====
class Student {
  #name;
  #math;
  #science;
  #arabic;
  #attendance;

  constructor(name, math, science, arabic, attendance) {
    // الـ setters تتحقق من كل قيمة أثناء إنشاء الكائن
    this.name = name;
    this.math = math;
    this.science = science;
    this.arabic = arabic;
    this.attendance = attendance;
  }

  // حارس الأمان: يتأكد أن القيمة رقم بين 0 و 100
  static #validatePercent(value, label) {
    if (value === null || value === undefined || String(value).trim() === "") {
      throw new Error(`حقل "${label}" فارغ، يرجى إدخال قيمة.`);
    }
    const number = Number(value);
    if (Number.isNaN(number)) {
      throw new Error(`حقل "${label}" يجب أن يحتوي على رقم صحيح.`);
    }
    if (number < 0 || number > 100) {
      throw new Error(`قيمة "${label}" يجب أن تكون بين 0 و 100.`);
    }
    return number;
  }

  get name() { return this.#name; }
  set name(value) {
    if (typeof value !== "string" || value.trim() === "") {
      throw new Error('حقل "اسم الطالب" فارغ، يرجى إدخال الاسم.');
    }
    this.#name = value.trim();
  }

  get math() { return this.#math; }
  set math(value) { this.#math = Student.#validatePercent(value, "درجة الرياضيات"); }

  get science() { return this.#science; }
  set science(value) { this.#science = Student.#validatePercent(value, "درجة العلوم"); }

  get arabic() { return this.#arabic; }
  set arabic(value) { this.#arabic = Student.#validatePercent(value, "درجة اللغة العربية"); }

  get attendance() { return this.#attendance; }
  set attendance(value) { this.#attendance = Student.#validatePercent(value, "نسبة الحضور"); }

  // متوسط درجات المواد الثلاث
  get average() {
    return (this.#math + this.#science + this.#arabic) / 3;
  }
}

// ===== الخطوة 3: سلة الطلاب والإمساك بعناصر الشاشة =====
const studentsList = [];

const nameInput = document.getElementById("studentName");
const mathInput = document.getElementById("mathGrade");
const scienceInput = document.getElementById("scienceGrade");
const arabicInput = document.getElementById("arabicGrade");
const attendanceInput = document.getElementById("attendance");
const inputs = [nameInput, mathInput, scienceInput, arabicInput, attendanceInput];

const addBtn = document.getElementById("addBtn");
const mercyBtn = document.getElementById("mercyBtn");

const errorBox = document.getElementById("errorBox");
const studentsBox = document.getElementById("studentsBox");
const reportBox = document.getElementById("reportBox");

const statTotal = document.getElementById("statTotal");
const statAvg = document.getElementById("statAvg");
const statRisk = document.getElementById("statRisk");
const statAttendance = document.getElementById("statAttendance");

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// تحويل النص لصيغة آمنة قبل وضعه داخل HTML
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// عدّاد متحرك للأرقام في لوحة المؤشرات
function countUp(el, to, decimals = 0, suffix = "") {
  const from = Number(el.dataset.value || 0);
  el.dataset.value = to;
  if (reduceMotion || from === to) {
    el.textContent = to.toFixed(decimals) + suffix;
    return;
  }
  const duration = 650;
  const start = performance.now();
  function frame(now) {
    const t = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = (from + (to - from) * eased).toFixed(decimals) + suffix;
    if (t < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function isStruggling(student) {
  return student.average >= 40 && student.average <= 49;
}

function getStatus(average) {
  if (average >= 50) return { text: "ناجح", cls: "ok" };
  if (average >= 40) return { text: "متعثر", cls: "warn" };
  return { text: "راسب", cls: "bad" };
}

function updateStats() {
  const total = studentsList.length;
  const avgSum = studentsList.reduce((sum, s) => sum + s.average, 0);
  const attSum = studentsList.reduce((sum, s) => sum + s.attendance, 0);

  countUp(statTotal, total);
  countUp(statAvg, total ? avgSum / total : 0, 1);
  countUp(statRisk, studentsList.filter(isStruggling).length);
  countUp(statAttendance, total ? attSum / total : 0, 0, "%");
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("d-none", "shake");
  void errorBox.offsetWidth; // إعادة تشغيل حركة الاهتزاز
  errorBox.classList.add("shake");
}

function clearError() {
  errorBox.textContent = "";
  errorBox.classList.add("d-none");
}

function clearInputs() {
  inputs.forEach((input) => (input.value = ""));
  nameInput.focus();
}

function renderStudents() {
  const lastIndex = studentsList.length - 1;
  studentsBox.innerHTML = studentsList
    .map((student, index) => {
      const status = getStatus(student.average);
      return `
        <div class="student-item ${index === lastIndex ? "enter" : ""}">
          <div class="avatar">${escapeHtml(student.name.charAt(0))}</div>
          <div>
            <div class="student-name">${escapeHtml(student.name)}</div>
            <div class="student-meta">
              <span>الحضور ${student.attendance}%</span>
              <div class="bar"><span style="width:${student.attendance}%"></span></div>
            </div>
          </div>
          <div class="score">
            <span class="score-num">${student.average.toFixed(1)}</span>
            <span class="chip ${status.cls}">${status.text}</span>
          </div>
        </div>`;
    })
    .join("");
}

// ===== زر إضافة طالب: try / catch =====
addBtn.onclick = function () {
  try {
    const student = new Student(
      nameInput.value,
      mathInput.value,
      scienceInput.value,
      arabicInput.value,
      attendanceInput.value
    );

    studentsList.push(student);
    renderStudents();
    updateStats();
    clearInputs();
    clearError();
  } catch (error) {
    showError(error.message);
  }
};

// الضغط على Enter داخل أي حقل يضيف الطالب
inputs.forEach((input) => {
  input.onkeydown = (event) => {
    if (event.key === "Enter") addBtn.click();
  };
});

// ===== الخطوة 4: لجنة الرأفة =====
mercyBtn.onclick = function () {
  clearError();

  if (studentsList.length === 0) {
    reportBox.innerHTML = `<div class="alert alert-secondary mb-0">لا يوجد طلاب مسجّلون بعد، أضف طلاباً أولاً.</div>`;
    return;
  }

  // Filter: الطلاب الذين متوسطهم بين 40 و 49
  const struggling = studentsList.filter(isStruggling);

  // Map: إضافة 5 درجات رأفة لمتوسط كل طالب
  const adjusted = struggling.map((s) => ({
    name: s.name,
    oldAverage: s.average,
    newAverage: s.average + 5,
  }));

  // Reduce: مجموع المتوسطات الجديدة
  const total = adjusted.reduce((sum, s) => sum + s.newAverage, 0);

  // منع القسمة على صفر
  const overallAverage = adjusted.length > 0 ? total / adjusted.length : 0;

  if (adjusted.length === 0) {
    reportBox.innerHTML = `
      <div class="alert alert-success mb-0">
        لا يوجد طلاب متعثرون (متوسطهم بين 40 و 49)، فلا حاجة لتطبيق الرأفة.
      </div>`;
    return;
  }

  const rows = adjusted
    .map(
      (s) => `
        <tr>
          <td>${escapeHtml(s.name)}</td>
          <td>${s.oldAverage.toFixed(2)}</td>
          <td class="fw-bold">${s.newAverage.toFixed(2)} <span class="gain">+5</span></td>
        </tr>`
    )
    .join("");

  const names = adjusted.map((s) => escapeHtml(s.name)).join("، ");

  reportBox.innerHTML = `
    <div class="reveal">
      <div class="row g-3 mb-3">
        <div class="col-6">
          <div class="stat-box">
            <div class="stat-label">عدد الطلاب المتعثرين</div>
            <div class="stat-value">${adjusted.length}</div>
          </div>
        </div>
        <div class="col-6">
          <div class="stat-box">
            <div class="stat-label">المتوسط العام بعد الرأفة</div>
            <div class="stat-value">${overallAverage.toFixed(2)}</div>
          </div>
        </div>
      </div>
      <p class="mb-3"><strong>الأسماء:</strong> ${names}</p>
      <div class="table-responsive">
        <table class="table table-sm align-middle report-table mb-0">
          <thead>
            <tr><th>الطالب</th><th>قبل الرأفة</th><th>بعد الرأفة</th></tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </div>`;
};
