import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Preferences } from '@capacitor/preferences';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthResponse, Usuario } from './models';

const KEY_TOKEN = 'gs_token';
const KEY_USUARIO = 'gs_usuario';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = environment.apiUrl;

  constructor(private http: HttpClient) {}

  registro(data: { nombre: string; correo: string; password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.api}/auth/registro`, data).pipe(
      tap((res) => this.guardarSesion(res))
    );
  }

  login(data: { correo: string; password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.api}/auth/login`, data).pipe(
      tap((res) => this.guardarSesion(res))
    );
  }

  private async guardarSesion(res: AuthResponse): Promise<void> {
    await Preferences.set({ key: KEY_TOKEN, value: res.token });
    await Preferences.set({ key: KEY_USUARIO, value: JSON.stringify(res.usuario) });
  }

  async getToken(): Promise<string | null> {
    const { value } = await Preferences.get({ key: KEY_TOKEN });
    return value;
  }

  async getUsuario(): Promise<Usuario | null> {
    const { value } = await Preferences.get({ key: KEY_USUARIO });
    if (!value) return null;
    try {
      return JSON.parse(value) as Usuario;
    } catch {
      return null;
    }
  }

  async isLoggedIn(): Promise<boolean> {
    return !!(await this.getToken());
  }

  async logout(): Promise<void> {
    await Preferences.remove({ key: KEY_TOKEN });
    await Preferences.remove({ key: KEY_USUARIO });
  }
}
