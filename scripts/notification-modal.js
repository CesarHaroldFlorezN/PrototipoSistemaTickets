// ===================== SISTEMA DE NOTIFICACIONES =====================

document.addEventListener("DOMContentLoaded", () => {
    // No mostrar notificaciones en la página de login
    if (window.location.pathname.includes("login.html")) return;

    // HTML del modal de notificación
    const modalHTML = `
        <div id="notification-modal" style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0, 0, 0, 0.5); z-index: 1000; justify-content: center; align-items: center;">
            <div style="background: white; padding: 40px 30px; border-radius: 8px; text-align: center; width: 300px;">
                <div style="display: flex; justify-content: center; align-items: center; font-size: 50px; color: #1B368C; margin-bottom: 10px; width: 100%; max-width: 100%">
                    <span class="material-icons" style="font-size: 50px; width: 100%; padding-left: calc(50% - 25px)">notifications_none_outlined</span>
                </div>
                <p style="padding-block: 10px">El supervisor Luis Rivera te ha asignado un nuevo ticket</p>
                <div style="margin-top: 20px;">
                    <button id="view-detail-btn" style="margin-right: 10px; background: #1B368C; color: white; padding: 10px 20px; border: none; border-radius: 8px; cursor: pointer;">Ver detalle</button>
                    <button id="confirm-btn" style="background: #7D8BB7; color: white; padding: 10px 20px; border: none; border-radius: 8px; cursor: pointer;">Cerrar</button>
                </div>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML("beforeend", modalHTML);

    const modal = document.getElementById("notification-modal");
    const viewDetailBtn = document.getElementById("view-detail-btn");
    const confirmBtn = document.getElementById("confirm-btn");
    const btnNotificacion = document.getElementById("btnNotificacion")

    let selectedTicket = null;

    // Obtener tickets elegibles (por-cerrar o rechazados)
    const getEligibleTickets = () => {
        // Si existe el servicio, usarlo
        if (typeof TicketService !== 'undefined' && window.ticketService) {
            const allTickets = window.ticketService.getAllTickets();
            return allTickets.filter(t => t.status === 'por-cerrar' || t.status === 'rechazados');
        }
        
        // Fallback: leer directamente del localStorage
        const tickets = JSON.parse(localStorage.getItem("tickets")) || [];
        return tickets.filter(t => t.status === 'por-cerrar' || t.status === 'rechazados');
    };

    // Seleccionar un ticket al azar
    const selectRandomTicket = () => {
        const eligibleTickets = getEligibleTickets();
        
        if (eligibleTickets.length === 0) {
            return null;
        }
        
        const randomIndex = Math.floor(Math.random() * eligibleTickets.length);
        return eligibleTickets[randomIndex];
    };

    // Mostrar modal de notificación
    const showModal = (ticket) => {
        if (!ticket) return;
        
        selectedTicket = ticket;
        modal.style.display = "flex";
    };

    // Verificar si hay tickets nuevos para notificar
    const checkForNewTickets = () => {
        const eligibleTickets = getEligibleTickets();
        
        // Si no hay tickets elegibles, no hacer nada
        if (eligibleTickets.length === 0) {
            return;
        }
        
        const lastNotified = localStorage.getItem("lastNotifiedTicket");
        const lastTicket = eligibleTickets[eligibleTickets.length - 1];

        // Si hay un ticket nuevo diferente al último notificado
        if (lastTicket && lastTicket.id !== lastNotified) {
            localStorage.setItem("lastNotifiedTicket", lastTicket.id);
            showModal(lastTicket);
        }
    };

    // Manejar clic en "Ver detalle"
    viewDetailBtn.addEventListener("click", () => {
        if (!selectedTicket) {
            selectedTicket = selectRandomTicket();
        }
        
        if (!selectedTicket) {
            alert("No hay tickets disponibles para mostrar");
            modal.style.display = "none";
            return;
        }
        
        // Cerrar el modal de notificación
        modal.style.display = "none";
        
        // Si estamos en una página con TicketModalManager disponible
        if (typeof TicketModalManager !== 'undefined' && window.modalManager) {
            // Abrir el modal de detalle directamente usando el manager
            window.modalManager.openTicketDetail(selectedTicket, true);
        } 
        // Si estamos en tickets.html pero aún no está listo el modalManager
        else if (window.location.pathname.includes("tickets.html")) {
            // Guardar el ticket y disparar evento personalizado
            localStorage.setItem("ticketToShow", selectedTicket.id);
            window.dispatchEvent(new CustomEvent("showTicketDetail", { detail: selectedTicket }));
        }
        // Si estamos en dashboard o monitoreo
        else if (window.location.pathname.includes("dashboard.html") || window.location.pathname.includes("monitoreo.html")) {
            // Guardar y redirigir a tickets
            localStorage.setItem("ticketToShow", selectedTicket.id);
            window.location.href = "tickets.html";
        }
        // Desde cualquier otra página
        else {
            localStorage.setItem("ticketToShow", selectedTicket.id);
            window.location.href = "./pages/tickets.html";
        }
        
        selectedTicket = null;
    });

    // Manejar clic en "Cerrar"
    confirmBtn.addEventListener("click", () => {
        modal.style.display = "none";
        selectedTicket = null;
    });

    // Cerrar al hacer clic fuera del modal
    modal.addEventListener("click", (e) => {
        if (e.target === modal) {
            modal.style.display = "none";
            selectedTicket = null;
        }
    });

    // Evento del botón de notificaciones
    btnNotificacion.addEventListener('click', () => {
        checkForNewTickets()
    })

    // Verificar tickets cada 3 minutos
    setInterval(checkForNewTickets, 60000);
});
