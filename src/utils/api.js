import { ofetch } from 'ofetch'

function parseJwt(token) {
  try {
   // Aquí separamos la segunda parte (el payload) que contiene los datos como la fecha de expiración
    const base64Url = token.split('.')[1]; // Obtenemos el payload que está en formato base64Url
    
    // El formato base64Url usa '-' y '_' en lugar de '+' y '/' respectivamente
    // Necesitamos reemplazarlos para que sea decodificable en base64
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    
    // Decodificamos la cadena base64
    // atob() convierte la cadena base64 a texto legible
    // Luego usamos decodeURIComponent para manejar correctamente los caracteres especiales
    const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
      return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2); // Convertimos a formato URI
    }).join(''));
    
    // Finalmente convertimos el payload decodificado a un objeto JSON y lo retornamos
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

function isTokenExpired(token) {
  const decodedToken = parseJwt(token);
  if (!decodedToken || !decodedToken.exp) {
    return true; // Token inválido o sin fecha de expiración
  }
  const currentTime = Math.floor(Date.now() / 1000); // Tiempo actual en segundos
  return decodedToken.exp < currentTime; // Retorna true si el token ha expirado
}

// Tenant forzado (p. ej. VITE_TENANT=demo al compartir con cloudflared)
function getCurrentSubdomain() {
  const forced = import.meta.env.VITE_TENANT
  if (forced)
    return forced

  const hostname = window.location.hostname
  const parts = hostname.split('.')

  // En túnel rápido no hay subdominio de tenant usable
  if (hostname.endsWith('.trycloudflare.com'))
    return 'demo'

  if (hostname.includes('localhost'))
    return parts[0]

  return parts[0]
}

function resolveApiBaseURL() {
  const hostname = window.location.hostname
  // Mismo origen vía proxy de Vite (un solo túnel sirve front + API)
  if (
    hostname.endsWith('.trycloudflare.com')
    || import.meta.env.VITE_API_PROXY === 'true'
  ) {
    return '/api'
  }

  return `http://${getCurrentSubdomain()}.${import.meta.env.VITE_API_BASE}`
}

export const $api = ofetch.create({
  baseURL: resolveApiBaseURL(),
  async onRequest({ request, options }) {
    const accessToken = localStorage.getItem("token")
    const isLoginRequest = String(request).includes("auth/login")
    const tenant = getCurrentSubdomain()

    // Solo validar expiración si hay token; sin token no hay sesión que caducar
    if (accessToken && isTokenExpired(accessToken) && !isLoginRequest) {
      localStorage.removeItem("token")
      localStorage.removeItem("user")
      alert("EL TOKEN A EXPIRADO , INGRESE NUEVAMENTE")
      setTimeout(() => {
        window.location.href = "/login"
      }, 50)

      return
    }

    options.headers = {
      ...options.headers,
      'X-Tenant': tenant,
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    }
  },
})
