const API_BASE = "";
const TOKEN_KEY = "incidencias-centro-token";
const STATES = {
  ABIERTA: "Abierta",
  EN_PROCESO: "En proceso",
  RESUELTA: "Resuelta"
};

const state = {
  token: localStorage.getItem(TOKEN_KEY),
  user: null,
  incidents: [],
  users: []
};

const byId = (id) => document.getElementById(id);
const authView = byId("auth-view");
const appView = byId("app-view");

function isAdmin() {
  return (state.user?.roles || "").split(",").map((role) => role.trim()).includes("ROLE_ADMIN");
}

function canManageIncidents() {
  const roles = (state.user?.roles || "").split(",").map((role) => role.trim());
  return roles.includes("ROLE_ADMIN") || roles.includes("ROLE_TECNICO");
}

function normalizeRoles(roles) {
  return String(roles || "ROLE_USER")
    .replace(/^["']|["']$/g, "")
    .split(",")
    .map((role) => role.trim().replace(/^["']|["']$/g, ""))
    .filter(Boolean);
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

async function request(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (state.token) headers.set("Authorization", `Bearer ${state.token}`);
  if (options.body !== undefined) headers.set("Content-Type", "application/json");

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (response.status === 204) return null;
  const text = await response.text();
  let payload = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }
  if (!response.ok) {
    const message = payload?.error || payload?.message || payload?.detail || (typeof payload === "string" ? payload : "");
    throw new Error(message || `La petición ha fallado (${response.status}).`);
  }
  return payload;
}

function showMessage(elementId, text, success = false) {
  const element = byId(elementId);
  element.textContent = text;
  element.classList.toggle("success", success);
}

function showAuth() {
  authView.classList.remove("hidden");
  appView.classList.add("hidden");
}

function showApp() {
  authView.classList.add("hidden");
  appView.classList.remove("hidden");
  byId("profile-email").textContent = state.user.email;
  byId("topbar-email").textContent = state.user.email;
  byId("profile-avatar").textContent = state.user.email.slice(0, 1).toUpperCase();
  byId("profile-role").textContent = (state.user.roles || "ROLE_USER").replaceAll("ROLE_", "").replaceAll(",", " · ");
  byId("users-nav").classList.toggle("hidden", !isAdmin());
  showPage("incidents");
}

function showPage(name) {
  const isUsers = name === "users";
  byId("incidents-view").classList.toggle("hidden", isUsers);
  byId("users-view").classList.toggle("hidden", !isUsers);
  document.querySelectorAll(".nav-link").forEach((link) => {
    link.classList.toggle("active", link.dataset.view === name);
  });
  byId("breadcrumb-current").textContent = isUsers ? "Usuarios" : "Incidencias";
  if (isUsers) loadUsers();
}

async function loadCurrentUser() {
  state.user = await request("/auth/me");
  showApp();
  await loadIncidents();
}

async function loadIncidents() {
  showMessage("app-message", "");
  try {
    state.incidents = await request(`/incidencias/usuarios/${encodeURIComponent(state.user.id)}`) || [];
    renderIncidents();
  } catch (error) {
    showMessage("app-message", error.message);
  }
}

function renderIncidents() {
  const search = byId("incident-search").value.trim().toLocaleLowerCase("es");
  const visible = state.incidents.filter((incident) =>
    `${incident.titulo || ""} ${incident.descripcion || ""} ${incident.usuario?.email || ""}`
      .toLocaleLowerCase("es").includes(search)
  );
  byId("nav-incident-count").textContent = state.incidents.length;
  byId("stat-total").textContent = state.incidents.length;
  byId("stat-open").textContent = state.incidents.filter((item) => item.estado === "ABIERTA").length;
  byId("stat-progress").textContent = state.incidents.filter((item) => item.estado === "EN_PROCESO").length;
  byId("stat-resolved").textContent = state.incidents.filter((item) => item.estado === "RESUELTA").length;
  byId("incident-caption").textContent = isAdmin() || canManageIncidents()
    ? `${state.incidents.length} incidencias registradas`
    : `${state.incidents.length} incidencias asociadas a tu cuenta`;
  byId("incidents-empty").classList.toggle("hidden", visible.length > 0);

  byId("incidents-table").innerHTML = visible.map((incident) => {
    const author = incident.usuario?.email || state.user.email;
    const date = incident.fechaCreacion ? new Date(`${incident.fechaCreacion}T00:00:00`).toLocaleDateString("es-ES") : "—";
    const status = incident.estado || "ABIERTA";
    const statusControl = canManageIncidents()
      ? `<select class="state-select" data-action="state" data-id="${incident.id}" aria-label="Cambiar estado">${Object.entries(STATES).map(([value, label]) => `<option value="${value}" ${status === value ? "selected" : ""}>${label}</option>`).join("")}</select>`
      : `<span class="status status-${escapeHtml(status)}">${escapeHtml(STATES[status] || status)}</span>`;
    const adminActions = isAdmin()
      ? `<button class="action-button" data-action="edit-incident" data-id="${incident.id}" type="button">Editar</button><button class="action-button action-danger" data-action="delete-incident" data-id="${incident.id}" type="button">Eliminar</button>`
      : "";
    return `<tr>
      <td><div class="issue-name"><span class="issue-symbol">▤</span><span class="issue-copy"><strong>${escapeHtml(incident.titulo || "Sin título")}</strong><span>${escapeHtml(incident.descripcion || "")}</span></span></div></td>
      <td><div class="person-cell"><span class="mini-avatar">${escapeHtml(author.slice(0, 1).toUpperCase())}</span>${escapeHtml(author)}</div></td>
      <td class="date-cell">${escapeHtml(date)}</td>
      <td>${statusControl}</td>
      <td><div class="row-actions"><button class="action-button" data-action="detail-incident" data-id="${incident.id}" type="button">Ver</button>${adminActions}</div></td>
    </tr>`;
  }).join("");
}

async function loadUsers() {
  showMessage("users-message", "");
  try {
    state.users = await request("/usuarios") || [];
    renderUsers();
  } catch (error) {
    showMessage("users-message", error.message);
  }
}

function renderUsers() {
  byId("users-empty").classList.toggle("hidden", state.users.length > 0);
  byId("users-table").innerHTML = state.users.map((user) => {
    const roles = normalizeRoles(user.roles);
    const isCurrent = user.id === state.user.id;
    const roleOptions = ["ROLE_USER", "ROLE_TECNICO", "ROLE_ADMIN"]
      .map((role) => `<option value="${role}" ${roles.includes(role) ? "selected" : ""}>${role.replace("ROLE_", "")}</option>`)
      .join("");
    const count = state.incidents.filter((incident) => incident.usuario?.id === user.id).length;
    const deleteAction = isCurrent
      ? ""
      : `<button class="action-button action-danger" data-action="delete-user" data-id="${user.id}" type="button" ${count > 0 ? 'disabled title="No se puede eliminar un usuario con incidencias registradas"' : ""}>Eliminar</button>`;
    return `<tr>
      <td><div class="person-cell"><span class="mini-avatar">${escapeHtml((user.email || "?").slice(0, 1).toUpperCase())}</span><strong>${escapeHtml(user.email || "")}${isCurrent ? " (tú)" : ""}</strong></div></td>
      <td><select class="state-select" data-action="user-role" data-id="${user.id}" aria-label="Cambiar rol" ${isCurrent ? "disabled title=\"No puedes cambiar tu propio rol\"" : ""}>${roleOptions}</select></td>
      <td>${count}</td>
      <td><div class="row-actions"><button class="action-button" data-action="detail-user" data-id="${user.id}" type="button">Ver</button>${deleteAction}</div></td>
    </tr>`;
  }).join("");
}

function openDetail(title, rows) {
  byId("detail-title").textContent = title;
  byId("detail-content").innerHTML = rows.map(([label, value]) =>
    `<div class="detail-row"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value || "—")}</strong></div>`
  ).join("");
  byId("detail-dialog").showModal();
}

byId("login-tab").addEventListener("click", () => {
  byId("login-tab").classList.add("active");
  byId("register-tab").classList.remove("active");
  byId("login-form").classList.remove("hidden");
  byId("register-form").classList.add("hidden");
  byId("auth-title").textContent = "Inicia sesión";
  byId("auth-subtitle").textContent = "Accede para consultar y gestionar tus incidencias.";
  showMessage("auth-message", "");
});

byId("register-tab").addEventListener("click", () => {
  byId("register-tab").classList.add("active");
  byId("login-tab").classList.remove("active");
  byId("register-form").classList.remove("hidden");
  byId("login-form").classList.add("hidden");
  byId("auth-title").textContent = "Crea tu cuenta";
  byId("auth-subtitle").textContent = "Regístrate para empezar a comunicar incidencias.";
  showMessage("auth-message", "");
});

byId("login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const button = event.currentTarget.querySelector('button[type="submit"]');
  button.disabled = true;
  showMessage("auth-message", "Iniciando sesión...");
  try {
    const result = await request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: form.get("email"), password: form.get("password") })
    });
    state.token = result.token;
    localStorage.setItem(TOKEN_KEY, state.token);
    await loadCurrentUser();
  } catch (error) {
    state.token = null;
    localStorage.removeItem(TOKEN_KEY);
    showMessage("auth-message", error.message);
  } finally {
    button.disabled = false;
  }
});

byId("register-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const formElement = event.currentTarget;
  const form = new FormData(formElement);
  const button = formElement.querySelector('button[type="submit"]');
  button.disabled = true;
  showMessage("auth-message", "Creando cuenta...");
  try {
    const result = await request("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email: form.get("email"), password: form.get("password") })
    });
    formElement.reset();
    byId("login-tab").click();
    showMessage("auth-message", result.message || "Cuenta creada. Ya puedes iniciar sesión.", true);
  } catch (error) {
    showMessage("auth-message", error.message);
  } finally {
    button.disabled = false;
  }
});

byId("incident-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const formElement = event.currentTarget;
  const form = new FormData(formElement);
  const button = formElement.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    const incident = await request(`/incidencias/${encodeURIComponent(state.user.id)}`, {
      method: "POST",
      body: JSON.stringify({
        titulo: form.get("titulo"),
        descripcion: form.get("descripcion"),
        estado: "ABIERTA"
      })
    });
    state.incidents.push(incident);
    formElement.reset();
    renderIncidents();
    showMessage("app-message", "Incidencia registrada correctamente.", true);
  } catch (error) {
    showMessage("app-message", error.message);
  } finally {
    button.disabled = false;
  }
});

byId("refresh-button").addEventListener("click", loadIncidents);
byId("incident-search").addEventListener("input", renderIncidents);
byId("users-nav").addEventListener("click", () => showPage("users"));
document.querySelectorAll(".nav-link[data-view]").forEach((link) => {
  link.addEventListener("click", () => showPage(link.dataset.view));
});

byId("incidents-table").addEventListener("change", async (event) => {
  const select = event.target.closest('[data-action="state"]');
  if (!select) return;
  const previous = state.incidents.find((item) => String(item.id) === select.dataset.id)?.estado;
  select.disabled = true;
  try {
    await request(`/incidencias/${encodeURIComponent(select.dataset.id)}/estado`, {
      method: "PATCH",
      body: JSON.stringify(select.value)
    });
    showMessage("app-message", "Estado actualizado.", true);
    await loadIncidents();
  } catch (error) {
    select.value = previous || "ABIERTA";
    showMessage("app-message", error.message);
  } finally {
    select.disabled = false;
  }
});

byId("incidents-table").addEventListener("click", async (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const incident = state.incidents.find((item) => String(item.id) === button.dataset.id);
  if (!incident) return;
  try {
    switch (button.dataset.action) {
      case "detail-incident": {
        const detail = await request(`/incidencias/${encodeURIComponent(incident.id)}/usuarios/${encodeURIComponent(state.user.id)}`);
        openDetail(detail.titulo || "Incidencia", [
          ["Descripción", detail.descripcion],
          ["Estado", STATES[detail.estado] || detail.estado],
          ["Fecha de creación", detail.fechaCreacion],
          ["Reportada por", detail.usuario?.email || state.user.email]
        ]);
        break;
      }
      case "edit-incident": {
        const form = byId("issue-edit-form");
        form.elements.id.value = incident.id;
        form.elements.titulo.value = incident.titulo || "";
        form.elements.descripcion.value = incident.descripcion || "";
        form.elements.estado.value = incident.estado || "ABIERTA";
        byId("issue-dialog").showModal();
        break;
      }
      case "delete-incident":
        if (!confirm(`¿Eliminar la incidencia «${incident.titulo}»?`)) return;
        await request(`/incidencias/${encodeURIComponent(incident.id)}/usuarios/${encodeURIComponent(state.user.id)}`, { method: "DELETE" });
        showMessage("app-message", "Incidencia eliminada.", true);
        await loadIncidents();
        break;
    }
  } catch (error) {
    showMessage("app-message", error.message);
  }
});

byId("issue-edit-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  try {
    await request(`/incidencias/${encodeURIComponent(form.get("id"))}`, {
      method: "PUT",
      body: JSON.stringify({
        titulo: form.get("titulo"),
        descripcion: form.get("descripcion"),
        estado: form.get("estado")
      })
    });
    byId("issue-dialog").close();
    showMessage("app-message", "Incidencia actualizada.", true);
    await loadIncidents();
  } catch (error) {
    showMessage("app-message", error.message);
  }
});

byId("users-table").addEventListener("change", async (event) => {
  const select = event.target.closest('[data-action="user-role"]');
  if (!select) return;
  const user = state.users.find((item) => String(item.id) === select.dataset.id);
  const previousRoles = user?.roles;
  select.disabled = true;
  try {
    const updatedUser = await request(`/usuarios/${encodeURIComponent(select.dataset.id)}/roles`, {
      method: "PATCH",
      body: JSON.stringify({ roles: select.value })
    });
    state.users = state.users.map((item) => item.id === updatedUser.id ? updatedUser : item);
    renderUsers();
    showMessage("users-message", "Rol actualizado.", true);
  } catch (error) {
    select.value = normalizeRoles(previousRoles)[0] || "ROLE_USER";
    showMessage("users-message", error.message);
  } finally {
    if (select.isConnected) select.disabled = false;
  }
});

byId("users-table").addEventListener("click", async (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const user = state.users.find((item) => String(item.id) === button.dataset.id);
  if (!user) return;
  try {
    if (button.dataset.action === "detail-user") {
      const detail = await request(`/usuarios/${encodeURIComponent(user.id)}`);
      openDetail(detail.email || "Usuario", [
        ["ID", detail.id],
        ["Correo electrónico", detail.email],
        ["Roles", detail.roles],
        ["Estado de la cuenta", detail.enabled ? "Activa" : "Desactivada"],
        ["Incidencias", state.incidents.filter((incident) => incident.usuario?.id === detail.id).length]
      ]);
    } else if (button.dataset.action === "delete-user") {
      if (!confirm(`¿Eliminar la cuenta de ${user.email}?`)) return;
      await request(`/usuarios/${encodeURIComponent(user.id)}`, { method: "DELETE" });
      showMessage("users-message", "Usuario eliminado.", true);
      await loadUsers();
    }
  } catch (error) {
    showMessage("users-message", error.message);
  }
});

byId("new-user-button").addEventListener("click", () => byId("user-dialog").showModal());
byId("new-user-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const formElement = event.currentTarget;
  const form = new FormData(formElement);
  try {
    const result = await request("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email: form.get("email"), password: form.get("password") })
    });
    byId("user-dialog").close();
    formElement.reset();
    showMessage("users-message", result.message || "Usuario creado correctamente.", true);
    await loadUsers();
  } catch (error) {
    showMessage("users-message", error.message);
  }
});

document.querySelectorAll("[data-close-dialog]").forEach((button) => {
  button.addEventListener("click", () => byId(button.dataset.closeDialog).close());
});

byId("logout-button").addEventListener("click", () => {
  state.token = null;
  state.user = null;
  localStorage.removeItem(TOKEN_KEY);
  byId("login-form").reset();
  showAuth();
});

if (state.token) {
  loadCurrentUser().catch(() => {
    state.token = null;
    state.user = null;
    localStorage.removeItem(TOKEN_KEY);
    showAuth();
  });
} else {
  showAuth();
}
