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

// Función para obtener el subdominio actual
function getCurrentSubdomain() {
  const hostname = window.location.hostname;
  const parts = hostname.split('.');
  // Si estamos en localhost, el subdominio será la primera parte
  if (hostname.includes('localhost')) {
    return parts[0];
  }
  // En producción, el subdominio será la primera parte
  return parts[0];
}

const API_BASE = import.meta.env.VITE_API_BASE;

export const $api = ofetch.create({
  baseURL: `http://${getCurrentSubdomain()}.${API_BASE}`,
  async onRequest({ request, options }) {
    const accessToken = localStorage.getItem("token")
    const isLoginRequest = String(request).includes("auth/login")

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

    if (accessToken) {
      options.headers = {
        ...options.headers,
        Authorization: `Bearer ${accessToken}`,
      }
    }
  },
})
