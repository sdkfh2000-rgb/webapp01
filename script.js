
// ==================================
// HTML 요소 가져오기
// ==================================

const transactionForm = document.getElementById("transactionForm");
const dateInput = document.getElementById("date");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const amountInput = document.getElementById("amount");
const transactionList = document.getElementById("transactionList");


// ==================================
// 내용 입력칸 생성
// ==================================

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

// 브라우저 기본 필수 입력 검사 끄기
transactionForm.querySelectorAll("[required]").forEach(input => {
    input.removeAttribute("required");
});


// ==================================
// 오늘 날짜 설정
// ==================================

function setTodayDate() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    dateInput.value = `${year}-${month}-${day}`;
}


// ==================================
// 카테고리 목록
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


// ==================================
// 구분에 따라 카테고리 변경
// ==================================

function updateCategories() {
    const selectedType = typeInput.value;

    categoryInput.innerHTML = "";

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "카테고리를 선택하세요";

    categoryInput.appendChild(placeholder);

    let categories = [];

    if (selectedType === "수입") {
        categories = incomeCategories;
    } else if (selectedType === "지출") {
        categories = expenseCategories;
    }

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
// 금액 요약 영역 만들기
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

// 경고 메시지
const warningMessage = document.createElement("div");
warningMessage.className = "warning-message";
warningMessage.textContent = "⚠️ 지출이 수입보다 많아요";
warningMessage.style.display = "none";

// 목록 영역 찾기
const listSection = transactionList.closest(".list-section");

if (listSection) {
    listSection.before(summarySection);
    summarySection.after(warningMessage);
}

// 요약 금액 요소
const totalIncomeElement = document.getElementById("totalIncome");
const totalExpenseElement = document.getElementById("totalExpense");
const totalBalanceElement = document.getElementById("totalBalance");


// ==================================
// 내역 건수 표시 영역
// ==================================

const transactionCount = document.createElement("div");
transactionCount.className = "transaction-count";
transactionCount.textContent = "내역 총 0건 - 수입 0건 - 지출 0건";

transactionList.after(transactionCount);


// ==================================
// 전체 삭제 버튼 만들기
// ==================================

const deleteAllButton = document.createElement("button");

deleteAllButton.type = "button";
deleteAllButton.className = "delete-all-button";
deleteAllButton.textContent = "전체 삭제";

// 내역 건수 아래에 버튼 배치
transactionCount.after(deleteAllButton);


// ==================================
// 총수입, 총지출, 잔액 및 건수 계산
// ==================================

function updateSummary() {
    let totalIncome = 0;
    let totalExpense = 0;

    let incomeCount = 0;
    let expenseCount = 0;

    const items = transactionList.querySelectorAll(".transaction-item");

    items.forEach(item => {
        const amount = Number(item.dataset.amount);
        const type = item.dataset.type;

        if (type === "수입") {
            totalIncome += amount;
            incomeCount++;
        } else if (type === "지출") {
            totalExpense += amount;
            expenseCount++;
        }
    });

    const balance = totalIncome - totalExpense;

    // 금액 표시
    totalIncomeElement.textContent =
        `${totalIncome.toLocaleString("ko-KR")}원`;

    totalExpenseElement.textContent =
        `${totalExpense.toLocaleString("ko-KR")}원`;

    totalBalanceElement.textContent =
        `${balance.toLocaleString("ko-KR")}원`;

    // 잔액 색상 변경
    const isNegative = balance < 0;

    totalBalanceElement.classList.toggle("negative", isNegative);

    // 마이너스 경고 메시지
    warningMessage.style.display =
        isNegative ? "block" : "none";

    // 내역 건수 표시
    const totalCount = incomeCount + expenseCount;

    transactionCount.textContent =
        `내역 총 ${totalCount}건 - 수입 ${incomeCount}건 - 지출 ${expenseCount}건`;
}


// ==================================
// 내역 추가 버튼 이벤트
// ==================================

transactionForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const date = dateInput.value;
    const type = typeInput.value;
    const category = categoryInput.value;
    const content = contentInput.value.trim();
    const amount = Number(amountInput.value);

    // 입력 여부 확인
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

    // 빈 안내 메시지 제거
    const emptyMessage =
        transactionList.querySelector(".empty-message");

    if (emptyMessage) {
        emptyMessage.remove();
    }

    // 카테고리 이모지 가져오기
    const categories = type === "수입"
        ? incomeCategories
        : expenseCategories;

    const selectedCategory = categories.find(
        item => item.name === category
    );

    const categoryText = selectedCategory
        ? `${category} ${selectedCategory.emoji}`
        : category;

    // 거래 내역 생성
    const item = document.createElement("div");
    item.className = "transaction-item";

    item.dataset.type = type;
    item.dataset.amount = amount;

    // 거래 정보
    const info = document.createElement("div");
    info.className = "transaction-info";

    const title = document.createElement("strong");
    title.textContent = content;

    const detail = document.createElement("span");
    detail.textContent =
        `${date} · ${type} · ${categoryText}`;

    info.appendChild(title);
    info.appendChild(detail);

    // 오른쪽 영역
    const rightArea = document.createElement("div");
    rightArea.className = "transaction-right";

    // 금액
    const amountText = document.createElement("div");
    amountText.className = "transaction-amount";

    if (type === "수입") {
        amountText.classList.add("income");
        amountText.textContent =
            `+${amount.toLocaleString("ko-KR")}원`;
    } else {
        amountText.classList.add("expense");
        amountText.textContent =
            `-${amount.toLocaleString("ko-KR")}원`;
    }

    // 개별 삭제 버튼
    const deleteButton = document.createElement("button");

    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.textContent = "삭제";

    deleteButton.addEventListener("click", function() {

        const confirmDelete = confirm("이 내역을 삭제할까요?");

        if (!confirmDelete) {
            return;
        }

        item.remove();

        // 목록이 비어 있으면 안내 메시지 표시
        if (transactionList.querySelectorAll(".transaction-item").length === 0) {
            showEmptyMessage();
        }

        updateSummary();
    });

    rightArea.appendChild(amountText);
    rightArea.appendChild(deleteButton);

    item.appendChild(info);
    item.appendChild(rightArea);

    // 최신 내역을 위쪽에 추가
    transactionList.prepend(item);

    updateSummary();

    // 입력칸 초기화
    contentInput.value = "";
    amountInput.value = "";

    setTodayDate();

    contentInput.focus();
});


// ==================================
// 내역이 없을 때 안내 메시지
// ==================================

function showEmptyMessage() {
    transactionList.innerHTML = "";

    const message = document.createElement("p");

    message.className = "empty-message";
    message.textContent = "아직 등록된 내역이 없습니다.";

    transactionList.appendChild(message);
}


// ==================================
// 전체 삭제 버튼 이벤트
// ==================================

deleteAllButton.addEventListener("click", function() {

    const items = transactionList.querySelectorAll(".transaction-item");

    // 삭제할 내역이 없는 경우
    if (items.length === 0) {
        alert("삭제할 내역이 없습니다.");
        return;
    }

    // 전체 삭제 확인
    const confirmDelete = confirm(
        "모든 거래 내역을 삭제할까요?\n삭제한 내역은 복구할 수 없습니다."
    );

    if (!confirmDelete) {
        return;
    }

    // 모든 내역 삭제
    showEmptyMessage();

    // 금액과 건수 초기화
    updateSummary();

    alert("모든 내역이 삭제되었습니다.");
});
