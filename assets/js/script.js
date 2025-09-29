const API_BASE_URL = "https://tony-auth-express-vdee.vercel.app";

class HttpRequest {
  constructor() {
    this.api = API_BASE_URL
  }

  async get({ url, bodyData, ...options }) {
    const data = await fetch(this.api + url, {
      method: 'GET',
      headers: {
        "Content-Type": "application/json",
      },
      body: bodyData,
      ...options
    });
    const result = await data.json();
    return result;
  }

  async post({ url, bodyData, ...options }) {
    const data = await fetch(this.api + url, {
      method: 'POST',
      headers: {
        "Content-Type": "application/json",
      },
      body: bodyData,
      ...options
    });
    const result = await data.json();
    return result;
  }

  async update({ url, bodyData, ...options }) {
    const data = await fetch(this.api + url, {
      method: 'PUT',
      headers: {
        "Content-Type": "application/json",
      },
      body: bodyData,
      ...options
    });
    const result = await data.json();
    return result;
  }

  async delete({ url, bodyData, ...options }) {
    const data = await fetch(this.api + url, {
      method: 'DELETE',
      headers: {
        "Content-Type": "application/json",
      },
      ...options
    });
    const result = await data.json();
    return result;
  }
}

const httpRequest = new HttpRequest();

async function handleAddIssue({ title, description, author, severity }) {
  const result = await httpRequest.post({
    url: '/api/todo',
    bodyData: JSON.stringify({
      data: {
        title,
        description,
        author,
        severity,
        status: 'new'
      }
    })
  });
  if (result && result.isSucess) {
    alert("Add issue successfully!");
    document.getElementById("issue-form").reset();

    const data = await fetchIssues();
    setCurrentPage(1);
    setIssues(data.data)
    setTotalPages(Math.ceil(data.total / itemsPerPage));
    setTotalItems(data.total);

    renderIssues(issues)
  } else {
    alert("Failed to add issue. Try again later.");
  }
}

async function deleteIssue(id) {
  try {
    const response = await httpRequest.delete({
      url: `/api/todo/${id}`
    });

    if (response && !response.isSucess) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    alert("Delete issue successfully!");

    const data = await fetchIssues();
    setCurrentPage(1);
    setIssues(data.data)
    setTotalPages(Math.ceil(data.total / itemsPerPage));
    setTotalItems(data.total);
    renderIssues(issues)
  } catch (error) {
    console.error("Failed to delete todo:", error);
    return null;
  }
}

async function handleUpdate(id, updatedData) {
  const result = await httpRequest.update({
    url: `/api/todo/${id}`,
    bodyData: JSON.stringify({
      data: { ...updatedData }
    })
  })

  if (result && result.isSucess === true) {
    alert("Todo updated successfully!");

    // Refresh the todo list after update
    const data = await fetchIssues();
    setCurrentPage(1);
    setIssues(data.data)
    setTotalPages(Math.ceil(data.total / itemsPerPage));
    setTotalItems(data.total);
    renderIssues(issues)
  } else {
    alert("Failed to update todo. Please try again later.");
  }
}

// ---------------- UI helpers ----------------
async function loadHTML(id, file) {
  await fetch(file)
    .then((res) => res.text())
    .then((html) => {
      document.getElementById(id).innerHTML = html;
    });
}

async function initForm() {
  await loadHTML("form-container", "pages/add-new-issues.html");
  const form = document.getElementById("issue-form");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = document.getElementById("issue-title").value.trim();
    const description = document.getElementById("issue-description").value.trim();
    const author = document.getElementById("issue-author").value;
    const severity = document.getElementById("issue-severity").value;

    if (title) {
      handleAddIssue({
        title,
        description,
        author,
        severity,
        status: "new",
      });
    }
  });
}

async function renderIssues(issues) {
  if (totalPages === 0) {
    document.getElementById("pagination").style.display = "none";
    return;
  }

  await loadHTML("issues-container", "pages/issue-list.html");
  const container = document.getElementById("issue-list");
  const template = document.getElementById("issue-template");

  if (!container || !template) return;

  container.innerHTML = "";

  issues.forEach((issue) => {
    const node = template.content.cloneNode(true);

    node.querySelector(".issue-title").textContent = issue.title;
    node.querySelector(".issue-author").textContent = issue.author;
    node.querySelector(".issue-severity").textContent = issue.severity;

    const statusEl = node.querySelector(".issue-status");
    const toggleBtn = node.querySelector(".btn-close");
    const deleteBtn = node.querySelector(".btn-delete");

    if (issue.status === "closed") {
      statusEl.textContent = "CLOSED";
      statusEl.classList.remove("bg-green-100", "text-green-700");
      statusEl.classList.add("bg-gray-300", "text-gray-600");

      toggleBtn.textContent = "Open";
      toggleBtn.classList.remove("bg-yellow-500", "hover:bg-yellow-600");
      toggleBtn.classList.add("bg-green-500", "hover:bg-green-600");
    } else {
      statusEl.textContent = "OPEN";
      statusEl.classList.remove("bg-gray-300", "text-gray-600");
      statusEl.classList.add("bg-green-100", "text-green-700");

      toggleBtn.textContent = "Close";
      toggleBtn.classList.remove("bg-green-500", "hover:bg-green-600");
      toggleBtn.classList.add("bg-yellow-500", "hover:bg-yellow-600");
    }

    toggleBtn.onclick = () => {
      handleUpdate(issue._id, {
        ...issue,
        status: issue.status === "new" ? "closed" : "new",
      });
    };

    deleteBtn.onclick = () => {
      deleteIssue(issue._id);
    };

    container.appendChild(node);
    renderPagination(
      currentPage,
      totalPages,
      currentPage,
      setCurrentPage,
      itemsPerPage,
      totalItems
    );
  });
}

function sortIssuesByTitle(issues, order) {
  const sorted = [...issues];
  sorted.sort((a, b) => {
    const titleA = a.title.toLowerCase();
    const titleB = b.title.toLowerCase();

    if (order === "asc") {
      return titleA.localeCompare(titleB);
    } else {
      return titleB.localeCompare(titleA);
    }
    // if (order === "asc") {
    //   return titleA < titleB ? -1 : titleA > titleB ? 1 : 0;
    // } else {
    //   return titleA > titleB ? -1 : titleA < titleB ? 1 : 0;
    // }
  });

  return sorted;
}

function filterSearchAndSortIssues(issues, keyword, status, order) {
  const lowerKeyword = keyword.trim().toLowerCase();

  const filtered = issues.filter((issue) => {
    const matchTitle = issue.title.toLowerCase().includes(lowerKeyword);
    const matchStatus = status === "all" || issue.status === status;
    return matchTitle && matchStatus;
  });

  return sortIssuesByTitle(filtered, order);
}

function setupFilters(issues) {
  const searchInput = document.getElementById("search-input");
  const statusSelect = document.getElementById("status-filter");
  const sortSelect = document.getElementById("sort-order");

  if (!searchInput || !statusSelect || !sortSelect) return;

  const applyFilters = () => {
    const keyword = searchInput.value;
    const status = statusSelect.value;
    const order = sortSelect.value;

    const issueFiltered = filterSearchAndSortIssues(issues, keyword, status, order);
    console.log("issues: ", issueFiltered)
    renderIssues(issueFiltered);
  };

  searchInput.addEventListener("input", applyFilters);
  statusSelect.addEventListener("change", applyFilters);
  sortSelect.addEventListener("change", applyFilters);
}

function clearFiltersUI() {
  // reset input controls
  const searchInput = document.getElementById("search-input");
  const statusSelect = document.getElementById("status-filter");
  const sortSelect = document.getElementById("sort-order");

  if (searchInput) searchInput.value = "";
  if (statusSelect) statusSelect.value = "all";
  if (sortSelect) sortSelect.value = "asc";

  filterActive = false;
}

function clearFilters() {
  clearFiltersUI();
  renderIssues(
    issues,
    setIssues,
    totalPages,
    currentPage,
    setCurrentPage,
    itemsPerPage,
    totalItems
  );
}

// ---------------- Pagination ----------------
function renderPagination(
  currentPage,
  totalPages,
  currentPage,
  setCurrentPage,
  itemsPerPage,
  totalItems
) {
  const container = document.getElementById("pagination-content");
  if (!container) return;
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endItem =
    totalItems === 0 ? 0 : Math.min(currentPage * itemsPerPage, totalItems);

  document.getElementById("pagination-start-item").textContent = startItem;
  document.getElementById("pagination-end-item").textContent = endItem;
  document.getElementById("pagination-total-item").textContent = totalItems;

  let html = "";
  for (let i = 1; i <= totalPages; i++) {
    html += `
      <a onclick="goToPage(${i}, ${totalPages}, ${setCurrentPage}, ${itemsPerPage})"
        class="cursor-pointer relative inline-flex items-center px-4 py-2 text-sm font-semibold ${
          i === currentPage
            ? "text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:bg-blue-500 bg-blue-500 z-10"
            : "text-gray-900 ring-1 ring-gray-300 ring-inset hover:bg-gray-50 focus:outline-offset-0"
        }">
        ${i}
      </a>`;
  }

  container.innerHTML = html;
}

function changePage(offset) {
  let newPage = Math.min(Math.max(1, currentPage + offset), totalPages);
  goToPage(newPage, totalPages, setCurrentPage, itemsPerPage);
}

function goToPage(page, totalPages, setCurrentPage, itemsPerPage) {
  if (page < 1 || page > totalPages) return;
  // reset filters when change page
  clearFilters();

  if (page >= 1 && page <= totalPages) {
    fetchIssues(page, itemsPerPage).then((result) => {
      setIssues(result.data);
      setCurrentPage(page);
      let newtotalPages = Math.ceil(result.total / itemsPerPage);
      setTotalPages(newtotalPages);
      initForm(issues, setIssues);
      renderIssues(
        result.data,
        setIssues,
        newtotalPages,
        page,
        setCurrentPage,
        itemsPerPage,
        totalItems
      );
    });
  }
}

// ---------------- API ----------------
async function fetchIssues(page = 1, limit = 3) {
  try {
    const response = await httpRequest.get({
      url: `/api/todo?page=${page}&limit=${limit}`
    })
    if (!response.isSucess) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }
    return response;
  } catch (error) {
    console.error("Failed to fetch todos:", error);
    return null;
  }
}

// ---------------- State ----------------
// State management
// let issues = initialIssues;
let issues = [];
const setIssues = (newIssues) => {
  issues = newIssues;
};

const itemsPerPage = 3;
let currentPage = 1;
const setCurrentPage = (newpage) => {
  currentPage = newpage;
};

let totalItems = 0;
const setTotalItems = (total) => {
  totalItems = total;
};

let totalPages = 0;
const setTotalPages = (total) => {
  totalPages = total;
};

// ---------------- Init ----------------
async function initializeApp() {
  const data = await fetchIssues();
  setIssues(data.data)
  setTotalPages(Math.ceil(data.total / itemsPerPage));
  setTotalItems(data.total);

  renderIssues(issues)
  setupFilters(issues)
}

initForm();
initializeApp();
