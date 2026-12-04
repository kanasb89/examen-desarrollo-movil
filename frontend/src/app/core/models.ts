export interface Usuario {
  id: number;
  nombre: string;
  correo: string;
}

export interface AuthResponse {
  token: string;
  usuario: Usuario;
}

export interface Gasto {
  id: number;
  usuario_id: number;
  descripcion: string;
  monto: number;
  categoria: string;
  fecha: string; // YYYY-MM-DD
  nota: string | null;
  recibo_url: string | null;
  created_at: string;
}

export const CATEGORIAS = ['Alimentación', 'Transporte', 'Servicios', 'Entretenimiento', 'Otros'] as const;
export const MONTO_FOTO_OBLIGATORIA = 100;
