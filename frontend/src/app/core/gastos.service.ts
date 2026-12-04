import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Gasto } from './models';

@Injectable({ providedIn: 'root' })
export class GastosService {
  private readonly api = `${environment.apiUrl}/gastos`;

  constructor(private http: HttpClient) {}

  listar(): Observable<Gasto[]> {
    return this.http.get<Gasto[]>(this.api);
  }

  crear(formData: FormData): Observable<Gasto> {
    return this.http.post<Gasto>(this.api, formData);
  }

  eliminar(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.api}/${id}`);
  }
}
