let currentMode = 'issue';
let pendingReader = null;

function getCurrentMode() { return currentMode; }
function setCurrentMode(mode) { currentMode = mode; }
function getPendingReader() { return pendingReader; }
function setPendingReader(reader) { pendingReader = reader; }
function clearPending() { pendingReader = null; }

function processBarcode(code) {
  if (!code.trim()) {
    alert("Введите штрих-код!");
    return false;
  }
  const trimmed = code.trim();

  if (currentMode === 'return') {
    const book = LibraryData.findBookById(trimmed) || LibraryData.findBookByInvNumber(trimmed);
    if (!book) {
      alert(`Книга с кодом ${trimmed} не найдена`);
      return false;
    }
    if (book.issued <= 0) {
      alert(`Книга "${book.title}" не числится на руках!`);
      return false;
    }
    const success = LibraryData.returnBook(book);
    if (success) alert(`📚 Возврат: "${book.title}"`);
    clearPending();
    refreshUI();
    return success;
  }

  if (currentMode === 'issue') {
    const reader = LibraryData.findReaderById(trimmed) || LibraryData.findReaderByCardNumber(trimmed);
    if (reader) {
      pendingReader = reader;
      const booksOnHand = LibraryData.getReaderBooks(reader.id);
      alert(`🔖 Читатель "${reader.name}" выбран.\n📚 Книг на руках: ${booksOnHand.length}\n${booksOnHand.map(b => `  - ${b.title}`).join('\n') || '  - нет книг'}`);
      return true;
    }

    const book = LibraryData.findBookById(trimmed) || LibraryData.findBookByInvNumber(trimmed);
    if (book) {
      if (!pendingReader) {
        alert("Сначала отсканируйте читательский билет!");
        return false;
      }
      const available = book.total - book.issued;
      if (available <= 0) {
        alert(`Книга "${book.title}" отсутствует в наличии!`);
        return false;
      }
      const success = LibraryData.issueBook(pendingReader, book);
      if (success) alert(`✅ Выдана книга "${book.title}" читателю ${pendingReader.name}`);
      clearPending();
      refreshUI();
      return success;
    }

    alert(`Не найден ни читатель, ни книга с кодом "${trimmed}"`);
    return false;
  }
  return false;
}

function addNewReader(name, id) {
  if (!name || !id) {
    alert("Заполните все поля");
    return false;
  }
  const success = LibraryData.addReader(name, id);
  if (success) {
    alert(`Читатель "${name}" добавлен!`);
    refreshUI();
  } else {
    alert("Читатель с таким кодом уже существует!");
  }
  return success;
}

function globalSearch(query) {
  if (!query.trim()) {
    alert("Введите поисковый запрос");
    return null;
  }
  const lowerQuery = query.toLowerCase();
  const foundBooks = LibraryData.books.filter(b => 
    b.title.toLowerCase().includes(lowerQuery) || 
    b.author.toLowerCase().includes(lowerQuery) ||
    b.invNumber.toLowerCase().includes(lowerQuery)
  );
  const foundReaders = LibraryData.readers.filter(r => 
    r.name.toLowerCase().includes(lowerQuery) ||
    r.cardNumber.toLowerCase().includes(lowerQuery)
  );
  return { books: foundBooks, readers: foundReaders };
}

function getAllOperations() {
  return [...LibraryData.operations];
}

function getLastOperations(limit = 5) {
  return [...LibraryData.operations].slice(0, limit);
}

function updateStats() {
  return {
    booksOnHands: LibraryData.getIssuedBooksCount(),
    visitorsToday: LibraryData.getTodayVisitorsCount(),
    overdue: LibraryData.getOverdueCount()
  };
}

function refreshUI() {
  if (typeof renderOperationsTable === 'function') renderOperationsTable();
  if (typeof updateStatsUI === 'function') updateStatsUI();
  if (typeof renderCatalog === 'function') renderCatalog();
  if (typeof renderReadersTable === 'function') renderReadersTable();
  if (typeof renderDebtorsTable === 'function') renderDebtorsTable();
}