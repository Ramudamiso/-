const balance = document.getElementById('balance');
const money_plus = document.getElementById('money-plus');
const money_minus = document.getElementById('money-minus');
const list = document.getElementById('list');
const form = document.getElementById('form');
const text = document.getElementById('text');
const amount = document.getElementById('amount');
const dateInput = document.getElementById('date');
const categoryInput = document.getElementById('category');
const calendarDays = document.getElementById('calendar-days');
const currentMonthEl = document.getElementById('current-month');
const engelValue = document.getElementById('engel-value');
const engelBar = document.getElementById('engel-bar');
const resetBtn = document.getElementById('reset-filter-btn');

// 今日の日付をセット
const today = new Date().toISOString().substring(0, 10);
dateInput.value = today;

// データ取得
const localStorageTransactions = JSON.parse(localStorage.getItem('transactions'));
let transactions = localStorage.getItem('transactions') !== null ? localStorageTransactions : [];

// 1. カレンダー描画
function renderCalendar() {
  const date = new Date();
  const year = date.getFullYear();
  const month = date.getMonth(); 

  currentMonthEl.innerText = `${year}年 ${month + 1}月`;
  calendarDays.innerHTML = '';

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // 空白セル
  for (let i = 0; i < firstDay; i++) {
    const emptyDiv = document.createElement('div');
    calendarDays.appendChild(emptyDiv);
  }

  // 日付セル
  for (let i = 1; i <= daysInMonth; i++) {
    const dayEl = document.createElement('div');
    dayEl.classList.add('day-cell');
    dayEl.innerText = i;
    
    const checkDateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
    
    if (checkDateStr === today) dayEl.classList.add('today');

    // データがあるかチェック
    const dayTransactions = transactions.filter(t => t.date === checkDateStr);
    if (dayTransactions.length > 0) {
        dayEl.classList.add('has-event');
        const dot = document.createElement('div');
        dot.classList.add('dot');
        const dayTotal = dayTransactions.reduce((acc, t) => acc + t.amount, 0);
        dot.classList.add(dayTotal < 0 ? 'exp' : 'inc');
        dayEl.appendChild(dot);
    }

    // クリックイベント：その日のリストを表示
    dayEl.addEventListener('click', () => {
        // 選択スタイルの切り替え
        document.querySelectorAll('.day-cell').forEach(el => el.classList.remove('selected'));
        dayEl.classList.add('selected');
        
        filterListByDate(checkDateStr);
    });

    calendarDays.appendChild(dayEl);
  }
}

// 2. 日付フィルタリング表示
function filterListByDate(dateStr) {
    const filtered = transactions.filter(t => t.date === dateStr);
    renderList(filtered);
    resetBtn.classList.remove('hidden'); // 解除ボタン表示
    // ※ヘッダーの「履歴リスト」テキストを変えても親切です
}

// フィルタリング解除
function resetFilter() {
    renderList(transactions);
    resetBtn.classList.add('hidden');
    document.querySelectorAll('.day-cell').forEach(el => el.classList.remove('selected'));
}
window.resetFilter = resetFilter; // HTMLから呼べるようにする

// 3. データ追加
function addTransaction(e) {
  e.preventDefault();

  if (text.value.trim() === '' || amount.value.trim() === '' || dateInput.value === '') {
    alert('必要な情報をすべて入力してください');
  } else {
    const transaction = {
      id: generateID(),
      text: text.value,
      amount: +amount.value,
      date: dateInput.value,
      category: categoryInput.value // カテゴリー追加
    };

    transactions.push(transaction);
    transactions.sort((a, b) => new Date(b.date) - new Date(a.date));

    updateLocalStorage();
    init(); // 画面全体更新

    text.value = '';
    amount.value = '';
  }
}

function generateID() { return Math.floor(Math.random() * 100000000); }

// 4. リスト描画（共通関数）
function renderList(dataToRender) {
    list.innerHTML = '';
    
    if(dataToRender.length === 0) {
        list.innerHTML = '<li style="box-shadow:none; background:none; text-align:center;">データがありません</li>';
        return;
    }

    dataToRender.forEach(transaction => {
        const sign = transaction.amount < 0 ? '-' : '+';
        const item = document.createElement('li');
        item.classList.add(transaction.amount < 0 ? 'minus' : 'plus');

        // カテゴリー名表示用マップ
        const catMap = {
            'food': '🍽️ 食費', 'daily': '🧻 日用品', 'transport': '🚃 交通費',
            'hobby': '🎨 趣味', 'other': '📦 その他', 'income': '💰 収入'
        };
        // 古いデータにcategoryがない場合の対策
        const catLabel = transaction.category ? catMap[transaction.category] : '📦 その他';

        item.innerHTML = `
            <div>
            <span class="date-label">${transaction.date}</span>
            <span class="category-label">${catLabel}</span>
            <strong>${transaction.text}</strong>
            </div>
            <div>
            <span>${sign}¥${Math.abs(transaction.amount).toLocaleString()}</span>
            <button class="delete-btn" onclick="removeTransaction(${transaction.id})">削除</button>
            </div>
        `;
        list.appendChild(item);
    });
}

// 5. 計算 & エンゲル係数
function updateValues() {
  const amounts = transactions.map(t => t.amount);
  const total = amounts.reduce((acc, item) => (acc += item), 0);
  const income = amounts.filter(item => item > 0).reduce((acc, item) => (acc += item), 0);
  
  // 支出の合計（絶対値）
  const expenseArr = amounts.filter(item => item < 0);
  const expense = (expenseArr.reduce((acc, item) => (acc += item), 0) * -1);

  balance.innerText = `¥${total.toLocaleString()}`;
  money_plus.innerText = `+¥${income.toLocaleString()}`;
  money_minus.innerText = `-¥${expense.toLocaleString()}`;

  // エンゲル係数計算 (食費 / 支出全体 * 100)
  // 食費の合計（絶対値）
  const foodExpenses = transactions
    .filter(t => t.category === 'food' && t.amount < 0)
    .reduce((acc, t) => acc + t.amount, 0) * -1;

  let engel = 0;
  if (expense > 0) {
      engel = (foodExpenses / expense) * 100;
  }
  
  engelValue.innerText = `${engel.toFixed(1)}%`;
  engelBar.style.width = `${Math.min(engel, 100)}%`; // 最大100%まで
}

function removeTransaction(id) {
  transactions = transactions.filter(transaction => transaction.id !== id);
  updateLocalStorage();
  init();
}

function updateLocalStorage() {
  localStorage.setItem('transactions', JSON.stringify(transactions));
}

function init() {
  renderList(transactions);
  updateValues();
  renderCalendar();
  resetBtn.classList.add('hidden'); // リセットボタンは隠す
}

init();

form.addEventListener('submit', addTransaction);
// グローバルスコープに関数を登録（HTMLのonclickから呼ぶため）
window.removeTransaction = removeTransaction;