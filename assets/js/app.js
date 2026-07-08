(function ($) {
    "use strict";

    const STORAGE_KEY = "alkeWalletState";
    const AUTH_KEY = "alkeWalletAuth";
    let selectedContactId = null;

    const credentials = {
        email: "demo@alkewallet.cl",
        password: "123456"
    };

    function money(value) {
        return new Intl.NumberFormat("es-CL", {
            style: "currency",
            currency: "CLP",
            maximumFractionDigits: 0
        }).format(Number(value) || 0);
    }

    function dateText(isoDate) {
        return new Intl.DateTimeFormat("es-CL", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        }).format(new Date(isoDate));
    }

    function createId(prefix) {
        return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    }

    function todayMinus(days) {
        const date = new Date();
        date.setDate(date.getDate() - days);
        return date.toISOString();
    }

    function defaultState() {
        return {
            user: {
                name: "Usuario Demo",
                email: credentials.email,
                account: "ALKE-2026-0001"
            },
            balance: 420000,
            contacts: [
                { id: "ct-1", name: "Camila Rojas", bank: "Banco Estado", alias: "camila.rojas", account: "123456789" },
                { id: "ct-2", name: "Matías Soto", bank: "Banco de Chile", alias: "matias.soto", account: "987654321" },
                { id: "ct-3", name: "Fernanda Pérez", bank: "Santander", alias: "fernanda.perez", account: "112233445" },
                { id: "ct-4", name: "Alonso Vega", bank: "BCI", alias: "alonso.vega", account: "556677889" }
            ],
            transactions: [
                {
                    id: "tx-1",
                    type: "deposit",
                    title: "Depósito inicial",
                    amount: 300000,
                    date: todayMinus(8),
                    description: "Carga inicial de fondos"
                },
                {
                    id: "tx-2",
                    type: "transfer",
                    title: "Transferencia a Camila Rojas",
                    amount: 35000,
                    date: todayMinus(5),
                    description: "Pago compartido",
                    contactName: "Camila Rojas"
                },
                {
                    id: "tx-3",
                    type: "deposit",
                    title: "Recepción de fondos",
                    amount: 180000,
                    date: todayMinus(3),
                    description: "Abono personal"
                },
                {
                    id: "tx-4",
                    type: "withdraw",
                    title: "Retiro de fondos",
                    amount: 25000,
                    date: todayMinus(1),
                    description: "Retiro simulado"
                }
            ]
        };
    }

    function getState() {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (!saved) {
            const initialState = defaultState();
            saveState(initialState);
            return initialState;
        }

        try {
            return JSON.parse(saved);
        } catch (error) {
            const initialState = defaultState();
            saveState(initialState);
            return initialState;
        }
    }

    function saveState(state) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }

    function isAuthenticated() {
        return localStorage.getItem(AUTH_KEY) === "true";
    }

    function currentPage() {
        const filename = window.location.pathname.split("/").pop();
        return filename || "index.html";
    }

    function requireSession() {
        const page = currentPage();
        const publicPages = ["index.html", "login.html"];
        if (!publicPages.includes(page) && !isAuthenticated()) {
            window.location.href = "login.html";
        }
    }

    function setActiveNav() {
        const page = currentPage();
        $(`.navbar-nav a[href='${page}']`).addClass("active fw-bold");
    }

    function refreshNavbarBalance() {
        const state = getState();
        $(".js-current-balance").text(money(state.balance));
        $(".js-user-name").text(state.user.name);
    }

    function toast(message, variant) {
        const safeVariant = variant || "primary";
        const id = createId("toast");
        const html = `
            <div id="${id}" class="toast align-items-center text-bg-${safeVariant} border-0" role="alert" aria-live="assertive" aria-atomic="true">
                <div class="d-flex">
                    <div class="toast-body">${message}</div>
                    <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Cerrar"></button>
                </div>
            </div>`;

        if ($(".toast-container").length === 0) {
            $("body").append('<div class="toast-container position-fixed top-0 end-0 p-3"></div>');
        }

        $(".toast-container").append(html);
        const element = document.getElementById(id);

        if (window.bootstrap && bootstrap.Toast) {
            const instance = new bootstrap.Toast(element, { delay: 3400 });
            instance.show();
            element.addEventListener("hidden.bs.toast", function () {
                element.remove();
            });
        } else {
            alert(message);
            element.remove();
        }
    }

    function signedAmount(type, amount) {
        return type === "deposit" ? Number(amount) : -Math.abs(Number(amount));
    }

    function transactionBadge(type) {
        const labels = {
            deposit: ["Depósito", "badge-deposit"],
            transfer: ["Transferencia", "badge-transfer"],
            withdraw: ["Retiro", "badge-withdraw"]
        };
        const config = labels[type] || ["Movimiento", "badge-deposit"];
        return `<span class="badge-soft ${config[1]}">${config[0]}</span>`;
    }

    function addTransaction(type, title, amount, description, contactName) {
        const state = getState();
        const numericAmount = Math.round(Number(amount));

        if (type === "deposit") {
            state.balance += numericAmount;
        } else {
            state.balance -= numericAmount;
        }

        state.transactions.unshift({
            id: createId("tx"),
            type,
            title,
            amount: numericAmount,
            date: new Date().toISOString(),
            description: description || "Sin descripción",
            contactName: contactName || ""
        });

        saveState(state);
        refreshNavbarBalance();
        return state;
    }

    function totalsByType(state) {
        return state.transactions.reduce((acc, item) => {
            if (item.type === "deposit") acc.deposits += item.amount;
            if (item.type === "transfer" || item.type === "withdraw") acc.expenses += item.amount;
            return acc;
        }, { deposits: 0, expenses: 0 });
    }

    function renderRecentTransactions(targetSelector, limit) {
        const state = getState();
        const rows = state.transactions.slice(0, limit || 5).map(item => {
            const amountClass = item.type === "deposit" ? "amount-positive" : "amount-negative";
            const sign = item.type === "deposit" ? "+" : "-";
            return `
                <div class="d-flex align-items-center justify-content-between py-3 border-bottom transaction-row">
                    <div>
                        <div class="fw-bold">${item.title}</div>
                        <small class="text-muted-custom">${dateText(item.date)} · ${item.description}</small>
                    </div>
                    <div class="text-end">
                        ${transactionBadge(item.type)}
                        <div class="${amountClass} mt-1">${sign}${money(item.amount)}</div>
                    </div>
                </div>`;
        }).join("");

        $(targetSelector).html(rows || '<div class="empty-state">Aún no existen movimientos registrados.</div>');
    }

    function initLogin() {
        if (currentPage() !== "login.html" && currentPage() !== "index.html") return;

        if (currentPage() === "index.html") {
            window.location.href = isAuthenticated() ? "menu.html" : "login.html";
            return;
        }

        if (isAuthenticated()) {
            window.location.href = "menu.html";
            return;
        }

        $("#loginForm").on("submit", function (event) {
            event.preventDefault();
            const email = $("#email").val().trim().toLowerCase();
            const password = $("#password").val().trim();
            const message = $("#loginMessage");

            if (!email || !password) {
                message.removeClass("d-none alert-success").addClass("alert alert-danger").text("Completa tu correo y contraseña.");
                return;
            }

            if (email === credentials.email && password === credentials.password) {
                localStorage.setItem(AUTH_KEY, "true");
                getState();
                message.removeClass("d-none alert-danger").addClass("alert alert-success").text("Inicio de sesión correcto. Redirigiendo...");
                setTimeout(function () {
                    window.location.href = "menu.html";
                }, 700);
            } else {
                message.removeClass("d-none alert-success").addClass("alert alert-danger").text("Credenciales inválidas. Usa demo@alkewallet.cl / 123456.");
            }
        });
    }

    function initDashboard() {
        if (currentPage() !== "menu.html") return;

        const state = getState();
        const totals = totalsByType(state);
        $("#mainBalance").text(money(state.balance));
        $("#totalDeposits").text(money(totals.deposits));
        $("#totalExpenses").text(money(totals.expenses));
        $("#contactsCount").text(state.contacts.length);
        $("#accountNumber").text(state.user.account);
        renderRecentTransactions("#recentTransactions", 5);
        $(".action-card").hide().fadeIn(450);
    }

    function initDeposit() {
        if (currentPage() !== "deposit.html") return;

        const state = getState();
        $("#depositBalance").text(money(state.balance));

        $("#depositForm").on("submit", function (event) {
            event.preventDefault();
            const amount = Number($("#depositAmount").val());
            const description = $("#depositDescription").val().trim() || "Depósito realizado";

            if (!amount || amount <= 0) {
                toast("Ingresa un monto de depósito válido.", "danger");
                return;
            }

            const updated = addTransaction("deposit", "Depósito recibido", amount, description);
            $("#depositBalance").text(money(updated.balance)).hide().fadeIn(300);
            this.reset();
            toast(`Depósito realizado por ${money(amount)}.`, "success");
        });

        $("#withdrawForm").on("submit", function (event) {
            event.preventDefault();
            const amount = Number($("#withdrawAmount").val());
            const description = $("#withdrawDescription").val().trim() || "Retiro realizado";
            const current = getState();

            if (!amount || amount <= 0) {
                toast("Ingresa un monto de retiro válido.", "danger");
                return;
            }

            if (amount > current.balance) {
                toast("No tienes saldo suficiente para realizar este retiro.", "danger");
                return;
            }

            const updated = addTransaction("withdraw", "Retiro de fondos", amount, description);
            $("#depositBalance").text(money(updated.balance)).hide().fadeIn(300);
            this.reset();
            toast(`Retiro simulado por ${money(amount)}.`, "warning");
        });
    }

    function contactTemplate(contact) {
        return `
            <div class="contact-item mb-3" data-contact-id="${contact.id}">
                <div class="d-flex align-items-start gap-3">
                    <div class="icon-bubble success">👤</div>
                    <div class="flex-grow-1">
                        <div class="fw-bold">${contact.name}</div>
                        <small class="text-muted-custom">${contact.bank} · Alias: ${contact.alias}</small><br>
                        <small class="text-muted-custom">Cuenta: ${contact.account}</small>
                    </div>
                </div>
            </div>`;
    }

    function renderContacts(filter) {
        const state = getState();
        const query = (filter || "").toLowerCase().trim();
        const contacts = state.contacts.filter(contact => {
            return !query || [contact.name, contact.bank, contact.alias, contact.account].join(" ").toLowerCase().includes(query);
        });

        $("#contactList").html(contacts.map(contactTemplate).join("") || '<div class="empty-state">No se encontraron contactos.</div>');
        if (selectedContactId) {
            $(`[data-contact-id='${selectedContactId}']`).addClass("active");
        }
    }

    function selectContact(contactId) {
        const state = getState();
        const contact = state.contacts.find(item => item.id === contactId);
        if (!contact) return;
        selectedContactId = contact.id;
        $(".contact-item").removeClass("active");
        $(`[data-contact-id='${contact.id}']`).addClass("active");
        $("#selectedContactName").text(contact.name);
        $("#selectedContactBank").text(`${contact.bank} · ${contact.alias}`);
        $("#selectedContactBox").removeClass("d-none").hide().fadeIn(220);
        $("#searchContact").val(contact.name);
        $("#suggestionsBox").hide();
    }

    function renderSuggestions(query) {
        const state = getState();
        const normalized = query.toLowerCase().trim();
        const suggestions = state.contacts
            .filter(contact => normalized && [contact.name, contact.alias, contact.bank].join(" ").toLowerCase().includes(normalized))
            .slice(0, 5);

        if (!suggestions.length) {
            $("#suggestionsBox").hide().empty();
            return;
        }

        const html = suggestions.map(contact => `
            <div class="suggestion-option" data-contact-id="${contact.id}">
                <strong>${contact.name}</strong><br>
                <small class="text-muted-custom">${contact.bank} · ${contact.alias}</small>
            </div>`).join("");
        $("#suggestionsBox").html(html).show();
    }

    function initSendMoney() {
        if (currentPage() !== "sendmoney.html") return;

        renderContacts();
        $("#sendBalance").text(money(getState().balance));

        $("#searchContact").on("input", function () {
            const query = $(this).val();
            renderContacts(query);
            renderSuggestions(query);
        });

        $(document).on("click", ".contact-item, .suggestion-option", function () {
            selectContact($(this).data("contact-id"));
        });

        $(document).on("click", function (event) {
            if (!$(event.target).closest("#searchContact, #suggestionsBox").length) {
                $("#suggestionsBox").hide();
            }
        });

        $("#addContactForm").on("submit", function (event) {
            event.preventDefault();
            const name = $("#newContactName").val().trim();
            const bank = $("#newContactBank").val().trim();
            const alias = $("#newContactAlias").val().trim();
            const account = $("#newContactAccount").val().trim();

            if (!name || !bank || !alias || !account) {
                toast("Completa todos los datos del nuevo contacto.", "danger");
                return;
            }

            const state = getState();
            const newContact = {
                id: createId("ct"),
                name,
                bank,
                alias,
                account
            };
            state.contacts.unshift(newContact);
            saveState(state);
            renderContacts();
            selectContact(newContact.id);
            this.reset();

            const modalElement = document.getElementById("addContactModal");
            if (window.bootstrap && modalElement) {
                bootstrap.Modal.getInstance(modalElement).hide();
            }
            toast("Contacto agregado correctamente.", "success");
        });

        $("#sendMoneyForm").on("submit", function (event) {
            event.preventDefault();
            const amount = Number($("#sendAmount").val());
            const reason = $("#sendReason").val().trim() || "Transferencia enviada";
            const state = getState();
            const contact = state.contacts.find(item => item.id === selectedContactId);

            if (!contact) {
                toast("Selecciona un contacto antes de transferir.", "danger");
                return;
            }

            if (!amount || amount <= 0) {
                toast("Ingresa un monto válido para enviar.", "danger");
                return;
            }

            if (amount > state.balance) {
                toast("No tienes saldo suficiente para realizar esta transferencia.", "danger");
                return;
            }

            const updated = addTransaction("transfer", `Transferencia a ${contact.name}`, amount, reason, contact.name);
            $("#sendBalance").text(money(updated.balance)).hide().fadeIn(300);
            $("#sendAmount").val("");
            $("#sendReason").val("");
            toast(`Transferencia enviada a ${contact.name} por ${money(amount)}.`, "success");
        });
    }

    function renderTransactions(filter) {
        const state = getState();
        const selectedType = filter || "all";
        const list = state.transactions.filter(item => selectedType === "all" || item.type === selectedType);

        if (!list.length) {
            $("#transactionsTableBody").html("");
            $("#transactionsEmpty").removeClass("d-none");
            return;
        }

        $("#transactionsEmpty").addClass("d-none");
        const html = list.map(item => {
            const sign = item.type === "deposit" ? "+" : "-";
            const amountClass = item.type === "deposit" ? "amount-positive" : "amount-negative";
            return `
                <tr class="transaction-row">
                    <td>${dateText(item.date)}</td>
                    <td>
                        <div class="fw-bold">${item.title}</div>
                        <small class="text-muted-custom">${item.description}</small>
                    </td>
                    <td>${transactionBadge(item.type)}</td>
                    <td class="text-end ${amountClass}">${sign}${money(item.amount)}</td>
                </tr>`;
        }).join("");
        $("#transactionsTableBody").hide().html(html).fadeIn(180);
    }

    function initTransactions() {
        if (currentPage() !== "transactions.html") return;

        const state = getState();
        const totals = totalsByType(state);
        $("#transactionsBalance").text(money(state.balance));
        $("#transactionsTotalIn").text(money(totals.deposits));
        $("#transactionsTotalOut").text(money(totals.expenses));
        renderTransactions("all");

        $("#transactionFilter").on("change", function () {
            renderTransactions($(this).val());
        });
    }

    function initGlobalEvents() {
        requireSession();
        setActiveNav();
        refreshNavbarBalance();

        $(document).on("click", ".js-logout", function () {
            localStorage.removeItem(AUTH_KEY);
            toast("Sesión cerrada correctamente.", "primary");
            setTimeout(function () {
                window.location.href = "login.html";
            }, 500);
        });

        $(document).on("click", ".js-reset-demo", function () {
            localStorage.removeItem(STORAGE_KEY);
            getState();
            toast("Datos demo restaurados.", "primary");
            setTimeout(function () {
                window.location.reload();
            }, 550);
        });
    }

    $(function () {
        initLogin();
        initGlobalEvents();
        initDashboard();
        initDeposit();
        initSendMoney();
        initTransactions();
    });
})(jQuery);
