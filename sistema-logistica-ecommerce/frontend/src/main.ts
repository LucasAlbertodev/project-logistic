import { io, Socket } from 'socket.io-client';

// Configuración de URLs del Backend
const API_URL = 'http://localhost:3000/orders';
const WS_URL = 'http://localhost:3000';

// Tipado del Pedido (Debe coincidir con la interfaz del Backend)
interface IOrder {
  id: string;
  customer: string;
  itemsCount: number;
  status: 'PREPARANDO' | 'LISTO_PARA_DESPACHO' | 'ENTREGADO' | 'INCIDENCIA';
  updatedAt: string;
}

// Nodos del DOM
const orderForm = document.getElementById('order-form') as HTMLFormElement;
const queueBody = document.getElementById('queue-body') as HTMLTableSectionElement;
const alertBanner = document.getElementById('alert-banner') as HTMLDivElement;
const scanIdInput = document.getElementById('scan-id') as HTMLInputElement;

// Botones de simulación QR
const btnCarga = document.getElementById('btn-carga') as HTMLButtonElement;
const btnDescarga = document.getElementById('btn-descarga') as HTMLButtonElement;
const btnIncidencia = document.getElementById('btn-incidencia') as HTMLButtonElement;

// 1. Inicializar conexión WebSockets con el Gateway de NestJS
const socket: Socket = io(WS_URL);

socket.on('connect', () => {
  console.log('⚡ Conectado al WebSocket de NestJS con ID:', socket.id);
  fetchInitialQueue(); // Carga inicial por REST al conectar
});

// Escuchar actualización de colas en tiempo real
socket.on('queue_updated', (updatedQueue: IOrder[]) => {
  console.log('🔄 Cola actualizada recibida por WebSocket:', updatedQueue);
  renderQueue(updatedQueue);
});

// Escuchar alertas críticas (Incidencias)
socket.on('order_alert', (data: { message: string; order: IOrder }) => {
  showAlertBanner(data.message);
});

// 2. Funciones de Renderizado de la UI
function renderQueue(queue: IOrder[]) {
  if (queue.length === 0) {
    queueBody.innerHTML = `<tr><td colspan="5" class="text-center">No hay pedidos activos en la cola.</td></tr>`;
    return;
  }

  queueBody.innerHTML = queue
    .map((order) => {
      const date = new Date(order.updatedAt).toLocaleTimeString();
      return `
        <tr class="status-${order.status.toLowerCase()}">
          <td class="font-mono"><strong>${order.id}</strong></td>
          <td>${order.customer}</td>
          <td>${order.itemsCount} u.</td>
          <td><span class="badge">${order.status}</span></td>
          <td>${date}</td>
        </tr>
      `;
    })
    .join('');
}

function showAlertBanner(message: string) {
  alertBanner.textContent = message;
  alertBanner.classList.remove('hidden');
  setTimeout(() => {
    alertBanner.classList.add('hidden');
  }, 5000); // Desaparece a los 5 segundos
}

// 3. Peticiones HTTP REST (Acciones del usuario/lector QR)

// Obtener cola inicial mediante GET
async function fetchInitialQueue() {
  try {
    const res = await fetch(`${API_URL}/queue`);
    const data: IOrder[] = await res.json();
    renderQueue(data);
  } catch (error) {
    console.error('Error cargando la cola inicial:', error);
  }
}

// Simular ingreso de pedido (POST)
orderForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const customerInput = document.getElementById('customer') as HTMLInputElement;
  const itemsCountInput = document.getElementById('itemsCount') as HTMLInputElement;

  try {
    await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer: customerInput.value,
        itemsCount: parseInt(itemsCountInput.value, 10),
      }),
    });
    orderForm.reset();
  } catch (error) {
    console.error('Error al crear pedido:', error);
  }
});

// Simular procesamiento de Escaneo QR (PATCH)
async function sendQrScan(action: 'CARGA' | 'DESCARGA' | 'INCIDENCIA') {
  const orderId = scanIdInput.value.trim();
  if (!orderId) {
    alert('Por favor, ingresa o copia un ID de pedido (QR-XXXX)');
    return;
  }

  try {
    const response = await fetch(`${API_URL}/scan/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });

    if (!response.ok) {
      const errData = await response.json();
      alert(`Error del Servidor: ${errData.message}`);
    } else {
      scanIdInput.value = ''; // Limpiar input si sale bien
    }
  } catch (error) {
    console.error('Error al enviar escaneo QR:', error);
  }
}

// Asociar eventos a los botones del celular artificial
btnCarga.addEventListener('click', () => sendQrScan('CARGA'));
btnDescarga.addEventListener('click', () => sendQrScan('DESCARGA'));
btnIncidencia.addEventListener('click', () => sendQrScan('INCIDENCIA'));