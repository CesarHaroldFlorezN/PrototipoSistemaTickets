// ===================== DASHBOARD LOGIC =====================

// Servicios (expuestos globalmente para el sistema de notificaciones)
const ticketService = new TicketService();
window.ticketService = ticketService;

let barChart = null;
let doughnutChart = null;
let filteredTickets = ticketService.getAllTickets();

// ===================== FUNCIONES DE NAVEGACIÓN =====================

function resizeCharts() {
  const barCanvas = document.getElementById('barChart');
  const doughnutCanvas = document.getElementById('doughnutChart');
  
  if (barCanvas && barChart) {
    barCanvas.style.width = '100%';
    barCanvas.style.height = 'auto';
    barChart.resize();
    barChart.update('none');
  }
  
  if (doughnutCanvas && doughnutChart) {
    doughnutCanvas.style.width = '100%';
    doughnutCanvas.style.height = 'auto';
    doughnutChart.resize();
    doughnutChart.update('none');
  }
}

function initMobileMenuDashboard() {
  const btnMenu = document.getElementById('btnMenu');
  const sidebar = document.querySelector('#view-tickets .sidebar');
  const topbar = document.querySelector('#view-tickets .topbar');
  const content = document.querySelector('#view-tickets .content');
  
  if (btnMenu && sidebar) {
    btnMenu.addEventListener('click', (e) => {
      e.stopPropagation();
      
      if (window.innerWidth > 1024) {
        sidebar.classList.toggle('collapsed');
        if (topbar) topbar.classList.toggle('sidebar-collapsed');
        if (content) content.classList.toggle('sidebar-collapsed');
      } else {
        sidebar.classList.toggle('mobile-visible');
      }
    });
    
    // Escuchar cuando termina la transición del sidebar para redimensionar gráficos
    sidebar.addEventListener('transitionend', (e) => {
      if (e.propertyName === 'width') {
        resizeCharts();
      }
    });
    
    // Cerrar menú móvil al hacer clic fuera
    document.addEventListener('click', (e) => {
      if (window.innerWidth <= 1024 && 
          sidebar.classList.contains('mobile-visible') &&
          !sidebar.contains(e.target) && 
          !btnMenu.contains(e.target)) {
        sidebar.classList.remove('mobile-visible');
      }
    });
    
    // Limpiar clases y redimensionar al cambiar tamaño de ventana
    let resizeTimeout;
    window.addEventListener('resize', () => {
      if (window.innerWidth > 1024) {
        sidebar.classList.remove('mobile-visible');
      } else {
        sidebar.classList.remove('collapsed');
        if (topbar) topbar.classList.remove('sidebar-collapsed');
        if (content) content.classList.remove('sidebar-collapsed');
      }
      
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(() => {
        resizeCharts();
      }, 100);
    });
  }
}

// ===================== FUNCIONES DE FILTROS =====================

function applyFilters() {
  const estado = document.getElementById('filter-estado')?.value;
  const usuario = document.getElementById('filter-usuario')?.value;
  const fechaDesde = document.getElementById('filter-fecha-desde')?.value;
  const fechaHasta = document.getElementById('filter-fecha-hasta')?.value;
  
  // Usar el servicio para filtrar
  filteredTickets = ticketService.filterTickets({
    status: estado || undefined,
    usuario: usuario || undefined,
    fechaDesde: fechaDesde || undefined,
    fechaHasta: fechaHasta || undefined
  });
  
  updateDashboardStats();
  initCharts();
}

function setupFilters() {
  // Poblar select de usuarios
  const usuarios = ticketService.getUniqueUsers();
  const filterUsuario = document.getElementById('filter-usuario');
  if (filterUsuario) {
    filterUsuario.innerHTML = '<option value="">Seleccione</option>' + 
      usuarios.map(u => `<option value="${u}">${u}</option>`).join('');
  }
  
  // Event listeners para filtros
  document.getElementById('filter-estado')?.addEventListener('change', applyFilters);
  document.getElementById('filter-usuario')?.addEventListener('change', applyFilters);
  document.getElementById('filter-fecha-desde')?.addEventListener('change', applyFilters);
  document.getElementById('filter-fecha-hasta')?.addEventListener('change', applyFilters);
}

// ===================== FUNCIONES DE ESTADÍSTICAS =====================

function updateDashboardStats() {
  // Obtener estadísticas de los tickets filtrados
  const stats = filteredTickets.reduce((acc, t) => {
    acc[t.status] = (acc[t.status] || 0) + 1;
    return acc;
  }, {
    'por-cerrar': 0,
    'rechazados': 0,
    'cerrados': 0,
    'eliminados': 0
  });
  
  // Actualizar cards
  document.getElementById('card-por-cerrar').textContent = stats['por-cerrar'];
  document.getElementById('card-rechazados').textContent = stats['rechazados'];
  document.getElementById('card-cerrados').textContent = stats['cerrados'];
  document.getElementById('card-eliminados').textContent = stats['eliminados'];
  
  return stats;
}

// ===================== FUNCIONES DE GRÁFICOS =====================

function initCharts() {
  const stats = updateDashboardStats();
  
  // Destruir gráficos existentes si los hay
  if (barChart) barChart.destroy();
  if (doughnutChart) doughnutChart.destroy();
  
  // Calcular totales
  const resueltos = stats['cerrados'];
  const pendientes = stats['por-cerrar'] + stats['rechazados'] + stats['eliminados'];
  const total = resueltos + pendientes;
  
  // Gráfico de barras - Resueltos vs Pendientes
  const barCtx = document.getElementById('barChart');
  if (barCtx) {
    barChart = new Chart(barCtx, {
      type: 'bar',
      data: {
        labels: [''],
        datasets: [
          {
            label: 'Tickets resueltos',
            data: [resueltos],
            backgroundColor: '#3F88EF',
            borderRadius: 8,
            barThickness: 80
          },
          {
            label: 'Tikets pendientes',
            data: [pendientes],
            backgroundColor: '#FAAF2F',
            borderRadius: 8,
            barThickness: 80
          }
        ]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
            labels: {
              padding: window.innerWidth <= 768 ? 12 : 20,
              font: {
                size: window.innerWidth <= 480 ? 11 : 14,
                family: 'Roboto'
              },
              usePointStyle: false,
              boxWidth: window.innerWidth <= 480 ? 15 : 20,
              boxHeight: window.innerWidth <= 480 ? 15 : 20
            }
          },
          tooltip: {
            callbacks: {
              label: function(context) {
                const value = context.parsed.x;
                const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
                return `${context.dataset.label}: ${value} (${percentage}%)`;
              }
            }
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            ticks: {
              stepSize: 1,
              font: {
                size: window.innerWidth <= 480 ? 10 : 12
              }
            },
            grid: {
              display: true
            }
          },
          y: {
            grid: {
              display: false
            }
          }
        }
      }
    });
  }
  
  // Gráfico circular - Estados de los tickets
  const doughnutCtx = document.getElementById('doughnutChart');
  if (doughnutCtx) {
    doughnutChart = new Chart(doughnutCtx, {
      type: 'doughnut',
      data: {
        labels: ['Por cerrar', 'Rechazados', 'Cerrados', 'Eliminados'],
        datasets: [{
          data: [
            stats['por-cerrar'],
            stats['rechazados'],
            stats['cerrados'],
            stats['eliminados']
          ],
          backgroundColor: [
            '#FAAF2F',
            '#8F55C9',
            '#3F88EF',
            '#E03838'
          ],
          borderWidth: 0,
          cutout: '70%'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true,
            position: window.innerWidth <= 768 ? 'bottom' : 'right',
            labels: {
              padding: window.innerWidth <= 480 ? 10 : 15,
              font: {
                size: window.innerWidth <= 480 ? 11 : 14,
                family: 'Roboto'
              },
              usePointStyle: true,
              pointStyle: 'circle',
              generateLabels: function(chart) {
                const data = chart.data;
                return data.labels.map((label, i) => {
                  return {
                    text: `${label}`,
                    fillStyle: data.datasets[0].backgroundColor[i],
                    hidden: false,
                    index: i
                  };
                });
              }
            }
          },
          tooltip: {
            callbacks: {
              label: function(context) {
                const value = context.parsed;
                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
                return `${context.label}: ${value} (${percentage}%)`;
              }
            }
          }
        }
      },
      plugins: [{
        id: 'centerText',
        beforeDraw: function(chart) {
          if (!chart.chartArea) return;
          
          const { chartArea, ctx } = chart;
          const total = chart.data.datasets[0].data.reduce((a, b) => a + b, 0);
          
          const isMobile = window.innerWidth <= 480;
          const numberSize = isMobile ? 24 : 32;
          const labelSize = isMobile ? 12 : 15;
          
          // Calcular el centro del área del gráfico
          const centerX = (chartArea.left + chartArea.right) / 2;
          const centerY = (chartArea.top + chartArea.bottom) / 2;
          
          ctx.save();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          
          // Dibujar el número total
          ctx.font = `bold ${numberSize}px Roboto`;
          ctx.fillStyle = '#0F172A';
          const textY = centerY - (isMobile ? 8 : 10);
          ctx.fillText(total.toString(), centerX, textY);
          
          // Dibujar el label "Total"
          ctx.font = `${labelSize}px Roboto`;
          ctx.fillStyle = '#64748B';
          ctx.fillText('Total', centerX, textY + (isMobile ? 20 : 28));
          
          ctx.restore();
        }
      }]
    });
  }
}

// ===================== EVENT LISTENERS =====================

// Logout
document.getElementById('btnLogout')?.addEventListener('click', () => {
  if (confirm('¿Estás seguro de que quieres cerrar sesión?')) {
    localStorage.removeItem('isAuthenticated');
    localStorage.removeItem('savedEmail');
    localStorage.removeItem('rememberMe');
    window.location.href = '../pages/login.html';
  }
});

// Navegación a Monitor
document.querySelector('[data-nav="monitor"]')?.addEventListener('click', (e) => {
  e.preventDefault();
  window.location.href = 'tickets.html';
});

// ===================== INICIALIZACIÓN =====================

document.addEventListener('DOMContentLoaded', () => {
  initMobileMenuDashboard();
  setupFilters();
  updateDashboardStats();
  initCharts();
});
