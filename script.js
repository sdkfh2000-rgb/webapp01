
// ==================================
// 1. Supabase 연결 설정
// ==================================

const SUPABASE_URL = "https://flqjclvhnchfanyfwanm.supabase.co";
const SUPABASE_KEY = "sb_publishable_qzrzKxjL3e5XLWeysIu5Nw_-5rFoh4F";

const { createClient } = window.supabase;
const db = createClient(SUPABASE_URL, SUPABASE_KEY);


// ==================================
// 2. HTML 요소 가져오기
// ==================================

const authSection = document.getElementById("authSection");
const appSection = document.getElementById("appSection");
const authEmailInput = document.getElementById("authEmail");
const authPasswordInput = document.getElementById("authPassword");
const authMessage = document.getElementById("authMessage");
const loginButton = document.getElementById("loginButton");
const signupButton = document.getElementById("signupButton");
const logoutButton = document.getElementById("logoutButton");
const userEmailElement = document.getElementById("userEmail");

const transactionForm = document.getElementById("transactionForm");
const dateInput = document.getElementById("date");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const amountInput = document.getElementById("amount");
const transactionList = document.getElementById("transactionList");


// 내용 입력칸 생성
const contentGroup = document.createElement("div");
contentGroup.className = "form-group";

const contentLabel = document.createElement("label");
contentLabel.textContent = "내용";
contentLabel.htmlFor = "content";

const contentInput = document.createElement("input");
contentInput.type = "text";
contentInput.id = "content";
contentInput.placeholder = "내용을 입력하세요";

contentGroup.appendChild(contentLabel);
contentGroup.appendChild(contentInput);
categoryInput.parentElement.after(contentGroup);

let currentUser = null;
let transactions = [];

// 거래 내역을 불러오는 중인지 확인하는 변수
let isLoadingTransactions = false;


// ==================================
// 3. 로그인 / 회원가입
// ==================================

function showAuthMessage(message, isError = false) {
    authMessage.textContent = message;
    authMessage.classList.toggle("error", isError);
}

function getAuthInput() {
    const email = authEmailInput.value.trim();
    const password = authPasswordInput.value;

    if (!email || !password) {
        showAuthMessage("이메일과 비밀번호를 모두 입력해주세요", true);
        return null;
    }

    if (password.length < 6) {
        showAuthMessage("비밀번호는 6자 이상 입력해주세요.", true);
        return null;
    }

    return { email, password };
}

function getAuthErrorMessage(error) {
    const originalMessage = error?.message || String(error);
    const normalizedMessage = originalMessage.toLowerCase();

    if (
        normalizedMessage.includes("invalid login credentials") ||
        normalizedMessage.includes("invalid_credentials")
    ) {
        return "이메일 또는 비밀번호가 올바르지 않습니다.";
    }

    if (
        normalizedMessage.includes("user already registered") ||
        normalizedMessage.includes("already registered") ||
        normalizedMessage.includes("user_already_exists") ||
        normalizedMessage.includes("email address is already registered")
    ) {
        return "이미 가입한 이메일입니다.";
    }

    if (
        normalizedMessage.includes("password should be at least 6 characters") ||
        normalizedMessage.includes("password must be at least 6 characters") ||
        normalizedMessage.includes("password is too short")
    ) {
        return "비밀번호는 6자 이상 입력해주세요.";
    }

    return originalMessage;
}


// 로그인
loginButton.addEventListener("click", async function () {
    const credentials = getAuthInput();

    if (!credentials) return;

    loginButton.disabled = true;
    signupButton.disabled = true;
    showAuthMessage("로그인 중입니다...");

    const { error } = await db.auth.signInWithPassword(credentials);

    loginButton.disabled = false;
    signupButton.disabled = false;

    if (error) {
        showAuthMessage(getAuthErrorMessage(error), true);
        return;
    }

    showAuthMessage("로그인되었습니다.");
});


// 회원가입
signupButton.addEventListener("click", async function () {
    const credentials = getAuthInput();

    if (!credentials) return;

    loginButton.disabled = true;
    signupButton.disabled = true;
    showAuthMessage("회원가입 중입니다...");

    const { data, error } = await db.auth.signUp(credentials);

    loginButton.disabled = false;
    signupButton.disabled = false;

    if (error) {
        showAuthMessage(getAuthErrorMessage(error), true);
        return;
    }

    if (data.session) {
        showAuthMessage("회원가입 및 로그인이 완료되었습니다.");
    } else {
        showAuthMessage("회원가입이 완료되었습니다. 이메일 인증 링크를 확인한 뒤 로그인해주세요.");
    }
});


// 로그아웃
logoutButton.addEventListener("click", async function () {
    logoutButton.disabled = true;

    const { error } = await db.auth.signOut();

    logoutButton.disabled = false;

    if (error) {
        alert(`로그아웃에 실패했습니다: ${error.message}`);
    }
});


// ==================================
// 4. 로그인 상태에 따라 화면 전환
// ==================================

function setLoginState(session) {
    currentUser = session ? session.user : null;

    if (currentUser) {
        authSection.hidden = true;
        appSection.hidden = false;

        userEmailElement.textContent = currentUser.email
            ? `👤 ${currentUser.email}`
            : "";

        loadTransactions();
    } else {
        authSection.hidden = false;
        appSection.hidden = true;
        userEmailElement.textContent = "";

        transactions = [];
        isLoadingTransactions = false;

        renderTransactions();
        updateSummary();
        showAuthMessage("");
    }
}


// ==================================
// 5. Supabase transactions 테이블 조회
// ==================================

async function loadTransactions() {
    if (!currentUser) return;

    // 조회를 시작하면 로딩 상태로 변경
    isLoadingTransactions = true;
    renderTransactions();

    // 조회 시작 시점의 사용자 ID 저장
    const loadingUserId = currentUser.id;

    const { data, error } = await db
        .from("transactions")
        .select("id, user_id, date, type, category, description, amount")
        .eq("user_id", loadingUserId)
        .order("date", { ascending: false });

    // 조회 도중 로그아웃하거나 다른 계정으로 바뀐 경우 결과를 반영하지 않음
    if (!currentUser || currentUser.id !== loadingUserId) {
        return;
    }

    // 조회 완료
    isLoadingTransactions = false;

    if (error) {
        renderTransactions();
        alert(`거래 내역을 불러오지 못했습니다.\n${error.message}`);
        return;
    }

    transactions = (data || []).map(row => {
        const categories = row.type === "수입"
            ? incomeCategories
            : expenseCategories;

        const selectedCategory = categories.find(
            item => item.name === row.category
        );

        const categoryText = selectedCategory
            ? `${row.category} ${selectedCategory.emoji}`
            : row.category;

        return {
            id: row.id,
            date: row.date,
            type: row.type,
            category: row.category,
            categoryText,
            content: row.description,
            amount: Number(row.amount)
        };
    });

    renderTransactions();
    updateSummary();
}


// ==================================
// 6. 오늘 날짜 설정
// ==================================

function setTodayDate() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    dateInput.value = `${year}-${month}-${day}`;
}


// ==================================
// 7. 카테고리 목록
// ==================================

const incomeCategories = [
    { name: "월급", emoji: "💼" },
    { name: "용돈", emoji: "💰" },
    { name: "기타", emoji: "🎁" }
];

const expenseCategories = [
    { name: "식비", emoji: "🍚" },
    { name: "교통", emoji: "🚌" },
    { name: "쇼핑", emoji: "🛍️" },
    { name: "생활", emoji: "🏠" },
    { name: "기타", emoji: "📦" }
];

function updateCategories() {
    const selectedType = typeInput.value;
    categoryInput.innerHTML = "";

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "카테고리를 선택하세요";
    categoryInput.appendChild(placeholder);

    const categories = selectedType === "수입"
        ? incomeCategories
        : expenseCategories;

    categories.forEach(category => {
        const option = document.createElement("option");
        option.value = category.name;
        option.textContent = `${category.name} ${category.emoji}`;
        categoryInput.appendChild(option);
    });
}

typeInput.addEventListener("change", updateCategories);

setTodayDate();
updateCategories();


// ==================================
// 8. 금액 요약 영역 만들기
// ==================================

const summarySection = document.createElement("section");
summarySection.className = "summary-section";
summarySection.innerHTML = `
    <div class="summary-card income-card">
        <span>총수입</span>
        <strong id="totalIncome">0원</strong>
    </div>
    <div class="summary-card expense-card">
        <span>총지출</span>
        <strong id="totalExpense">0원</strong>
    </div>
    <div class="summary-card balance-card">
        <span>잔액</span>
        <strong id="totalBalance">0원</strong>
    </div>
`;

const warningMessage = document.createElement("div");
warningMessage.className = "warning-message";
warningMessage.textContent = "⚠️ 지출이 수입보다 많아요";
warningMessage.style.display = "none";

const listSection = transactionList.closest(".list-section");

if (listSection) {
    listSection.before(summarySection);
    summarySection.after(warningMessage);
}

const totalIncomeElement = document.getElementById("totalIncome");
const totalExpenseElement = document.getElementById("totalExpense");
const totalBalanceElement = document.getElementById("totalBalance");


// ==================================
// 9. 내역 건수와 전체 삭제 버튼
// ==================================

const transactionCount = document.createElement("div");
transactionCount.className = "transaction-count";
transactionCount.textContent = "내역 총 0건 - 수입 0건 - 지출 0건";
transactionList.after(transactionCount);

const deleteAllButton = document.createElement("button");
deleteAllButton.type = "button";
deleteAllButton.className = "delete-all-button";
deleteAllButton.textContent = "전체 삭제";
transactionCount.after(deleteAllButton);


// ==================================
// 10. 거래 내역 표시
// ==================================

function renderTransactions() {
    transactionList.innerHTML = "";

    // 1) 불러오는 중이면 로딩 문구만 표시
    if (isLoadingTransactions) {
        const loadingMessage = document.createElement("p");
        loadingMessage.className = "loading-message";
        loadingMessage.textContent = "⏳ 불러오는 중...";
        transactionList.appendChild(loadingMessage);
        return;
    }

    // 2) 조회가 끝났고 내역이 없을 때만 빈 목록 문구 표시
    if (transactions.length === 0) {
        showEmptyMessage();
        return;
    }

    // 3) 조회된 내역 표시
    transactions.forEach(transaction => {
        const item = document.createElement("div");
        item.className = "transaction-item";

        const info = document.createElement("div");
        info.className = "transaction-info";

        const title = document.createElement("strong");
        title.textContent = transaction.content;

        const detail = document.createElement("span");
        detail.textContent =
            `${transaction.date} · ${transaction.type} · ${transaction.categoryText}`;

        info.appendChild(title);
        info.appendChild(detail);

        const rightArea = document.createElement("div");
        rightArea.className = "transaction-right";

        const amountText = document.createElement("div");
        amountText.className = "transaction-amount";

        if (transaction.type === "수입") {
            amountText.classList.add("income");
            amountText.textContent =
                `+${transaction.amount.toLocaleString("ko-KR")}원`;
        } else {
            amountText.classList.add("expense");
            amountText.textContent =
                `-${transaction.amount.toLocaleString("ko-KR")}원`;
        }

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "delete-button";
        deleteButton.textContent = "삭제";

        // 개별 내역 삭제
        deleteButton.addEventListener("click", async function () {
            if (!confirm("이 내역을 삭제할까요?")) return;

            if (!currentUser) {
                alert("로그인 후 이용해주세요.");
                return;
            }

            deleteButton.disabled = true;

            const { error } = await db
                .from("transactions")
                .delete()
                .eq("id", transaction.id)
                .eq("user_id", currentUser.id);

            deleteButton.disabled = false;

            if (error) {
                alert(`내역을 삭제하지 못했습니다.\n${error.message}`);
                return;
            }

            await loadTransactions();
        });

        rightArea.appendChild(amountText);
        rightArea.appendChild(deleteButton);

        item.appendChild(info);
        item.appendChild(rightArea);
        transactionList.appendChild(item);
    });
}


// 내역이 없을 때 표시
function showEmptyMessage() {
    transactionList.innerHTML = "";

    const message = document.createElement("p");
    message.className = "empty-message";
    message.textContent = "아직 등록된 내역이 없습니다.";

    transactionList.appendChild(message);
}


// ==================================
// 11. 총수입, 총지출, 잔액 및 건수 계산
// ==================================

function updateSummary() {
    let totalIncome = 0;
    let totalExpense = 0;
    let incomeCount = 0;
    let expenseCount = 0;

    transactions.forEach(transaction => {
        if (transaction.type === "수입") {
            totalIncome += transaction.amount;
            incomeCount++;
        } else if (transaction.type === "지출") {
            totalExpense += transaction.amount;
            expenseCount++;
        }
    });

    const balance = totalIncome - totalExpense;

    totalIncomeElement.textContent =
        `${totalIncome.toLocaleString("ko-KR")}원`;

    totalExpenseElement.textContent =
        `${totalExpense.toLocaleString("ko-KR")}원`;

    totalBalanceElement.textContent =
        `${balance.toLocaleString("ko-KR")}원`;

    const isNegative = balance < 0;
    totalBalanceElement.classList.toggle("negative", isNegative);
    warningMessage.style.display = isNegative ? "block" : "none";

    const totalCount = incomeCount + expenseCount;
    transactionCount.textContent =
        `내역 총 ${totalCount}건 - 수입 ${incomeCount}건 - 지출 ${expenseCount}건`;
}


// ==================================
// 12. 내역 추가 버튼 이벤트
// ==================================

transactionForm.querySelectorAll("[required]").forEach(input => {
    input.removeAttribute("required");
});

transactionForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    if (!currentUser) {
        alert("로그인 후 이용해주세요.");
        return;
    }

    const date = dateInput.value;
    const type = typeInput.value;
    const category = categoryInput.value;
    const content = contentInput.value.trim();
    const amount = Number(amountInput.value);

    if (
        !date ||
        !type ||
        !category ||
        !content ||
        !amountInput.value.trim() ||
        !Number.isSafeInteger(amount) ||
        amount <= 0
    ) {
        alert("모든 항목 입력해주세요");
        return;
    }

    const newTransaction = {
        user_id: currentUser.id,
        date: date,
        type: type,
        category: category,
        description: content,
        amount: amount
    };

    const { error } = await db
        .from("transactions")
        .insert([newTransaction]);

    if (error) {
        alert(`내역을 추가하지 못했습니다.\n${error.message}`);
        return;
    }

    contentInput.value = "";
    amountInput.value = "";
    setTodayDate();
    contentInput.focus();

    // 추가 후 최신 목록 다시 불러오기
    await loadTransactions();
});


// ==================================
// 13. 전체 삭제 버튼 이벤트
// ==================================

deleteAllButton.addEventListener("click", async function () {
    if (!currentUser) {
        alert("로그인 후 이용해주세요.");
        return;
    }

    if (transactions.length === 0) {
        alert("삭제할 내역이 없습니다.");
        return;
    }

    const confirmDelete = confirm(
        "모든 거래 내역을 삭제할까요?\n삭제한 내역은 복구할 수 없습니다."
    );

    if (!confirmDelete) return;

    deleteAllButton.disabled = true;

    const { error } = await db
        .from("transactions")
        .delete()
        .eq("user_id", currentUser.id);

    deleteAllButton.disabled = false;

    if (error) {
        alert(`전체 내역을 삭제하지 못했습니다.\n${error.message}`);
        return;
    }

    await loadTransactions();

    alert("모든 내역이 삭제되었습니다.");
});


// ==================================
// 14. Supabase 로그인 세션 초기화 및 감시
// ==================================

db.auth.onAuthStateChange(function (event, session) {
    Promise.resolve().then(function () {
        setLoginState(session);
    });
});

async function checkLoginSession() {
    const { data, error } = await db.auth.getSession();

    if (error) {
        showAuthMessage(
            `로그인 상태를 확인하지 못했습니다: ${error.message}`,
            true
        );
        return;
    }

    setLoginState(data.session);
}

checkLoginSession();
