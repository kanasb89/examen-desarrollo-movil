import { Component } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Router } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent, IonSelect,
  IonSelectOption, IonCard, IonChip, IonLabel, IonFab, IonFabButton, IonSpinner, IonItem,
  IonModal, AlertController, ToastController, ViewWillEnter,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { addOutline, logOutOutline, trashOutline, receiptOutline, calendarOutline, walletOutline, filterOutline, imageOutline, closeOutline } from 'ionicons/icons';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/auth.service';
import { GastosService } from '../../core/gastos.service';
import { CATEGORIAS, Gasto, Usuario } from '../../core/models';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    DatePipe, DecimalPipe, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon,
    IonContent, IonSelect, IonSelectOption, IonCard, IonChip, IonLabel, IonFab, IonFabButton,
    IonSpinner, IonItem, IonModal,
  ],
  template: `
    <ion-header class="ion-no-border">
      <ion-toolbar class="gs-toolbar">
        <ion-title>
          {{ usuario?.nombre || 'Usuario' }} <span class="carne">[{{ carne }}]</span>
        </ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="confirmarLogout()" aria-label="Cerrar sesión">
            <ion-icon slot="icon-only" name="log-out-outline"></ion-icon>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="gs-bg">
      <div class="gs-hero hero">
        <small>Total acumulado {{ filtro === 'Todas' ? '' : '· ' + filtro }}</small>
        <h1>Q {{ total | number: '1.2-2' }}</h1>
        <small>{{ visibles.length }} {{ visibles.length === 1 ? 'gasto' : 'gastos' }}</small>
      </div>

      <ion-item lines="none" class="filtro">
        <ion-icon slot="start" name="filter-outline" color="primary"></ion-icon>
        <ion-select label="Categoría" labelPlacement="stacked" interface="popover"
          [value]="filtro" (ionChange)="cambiarFiltro($event.detail.value)">
          <ion-select-option value="Todas">Todas</ion-select-option>
          @for (c of categorias; track c) {
            <ion-select-option [value]="c">{{ c }}</ion-select-option>
          }
        </ion-select>
      </ion-item>

      @if (cargando) {
        <div class="centro"><ion-spinner name="crescent" color="primary"></ion-spinner><p>Cargando gastos...</p></div>
      } @else if (visibles.length === 0) {
        <div class="centro vacio">
          <div class="vacio-icono"><ion-icon name="receipt-outline"></ion-icon></div>
          <h3>Aún no hay gastos</h3>
          <p>{{ filtro === 'Todas' ? 'Toca el botón + para registrar tu primer gasto.' : 'No hay gastos en esta categoría.' }}</p>
        </div>
      } @else {
        @for (g of visibles; track g.id) {
          <ion-card class="gs-card gasto">
            <div class="fila">
              @if (g.recibo_url) {
                <img class="thumb zoom" [src]="g.recibo_url" alt="Recibo" loading="lazy"
                  (click)="abrirFoto(g.recibo_url)" />
              } @else {
                <div class="thumb sin-foto"><ion-icon name="image-outline"></ion-icon></div>
              }
              <div class="info">
                <h3>{{ g.descripcion }}</h3>
                <div class="meta">
                  <ion-icon name="calendar-outline"></ion-icon>
                  {{ g.fecha | date: 'dd/MM/yyyy' : '+0000' }}
                </div>
                <ion-chip class="chip-verde"><ion-label>{{ g.categoria }}</ion-label></ion-chip>
              </div>
              <div class="der">
                <strong>Q {{ g.monto | number: '1.2-2' }}</strong>
                <ion-button fill="clear" color="danger" size="small" (click)="confirmarEliminar(g)" aria-label="Eliminar">
                  <ion-icon slot="icon-only" name="trash-outline"></ion-icon>
                </ion-button>
              </div>
            </div>
            @if (g.nota) { <p class="nota">{{ g.nota }}</p> }
          </ion-card>
        }
      }
      <div style="height: 90px"></div>

      <ion-modal [isOpen]="fotoAbierta !== null" (didDismiss)="cerrarFoto()" class="visor">
        <ng-template>
          <div class="visor-fondo" (click)="cerrarFoto()">
            <ion-button class="visor-cerrar" fill="solid" color="light" shape="round" size="small"
              (click)="cerrarFoto()" aria-label="Cerrar">
              <ion-icon slot="icon-only" name="close-outline"></ion-icon>
            </ion-button>
            <img class="visor-img" [src]="fotoAbierta" alt="Recibo ampliado" />
          </div>
        </ng-template>
      </ion-modal>

      <ion-fab slot="fixed" vertical="bottom" horizontal="end">
        <ion-fab-button color="primary" (click)="irAlFormulario()" aria-label="Nuevo gasto">
          <ion-icon name="add-outline"></ion-icon>
        </ion-fab-button>
      </ion-fab>
    </ion-content>
  `,
  styles: [`
    .carne { font-weight: 500; opacity: .9; font-size: 14px; }
    .hero { margin: 16px; padding: 22px 20px; text-align: center; }
    .hero h1 { margin: 4px 0; font-size: 38px; font-weight: 800; }
    .hero small { opacity: .9; }
    .filtro { --background: #fff; margin: 0 16px; border: 1px solid var(--gs-border); border-radius: 14px; box-shadow: var(--gs-shadow); }
    .centro { text-align: center; padding: 48px 24px; color: #64748b; }
    .vacio-icono { width: 96px; height: 96px; margin: 0 auto 12px; border-radius: 50%; background: rgba(16,185,129,.12);
      display: flex; align-items: center; justify-content: center; }
    .vacio-icono ion-icon { font-size: 48px; color: var(--ion-color-primary); }
    .gasto { padding: 12px; }
    .fila { display: flex; align-items: center; gap: 12px; }
    .thumb { width: 64px; height: 64px; border-radius: 14px; object-fit: cover; flex-shrink: 0; border: 1px solid var(--gs-border); }
    .zoom { cursor: zoom-in; }
    ion-modal.visor { --width: 100%; --height: 100%; --background: rgba(0,0,0,.92); }
    .visor-fondo { position: relative; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; padding: 16px; box-sizing: border-box; }
    .visor-img { max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 12px; }
    .visor-cerrar { position: absolute; top: calc(env(safe-area-inset-top, 0px) + 12px); right: 12px; z-index: 2; }
    .sin-foto { display: flex; align-items: center; justify-content: center; background: var(--gs-surface); color: #94a3b8; font-size: 26px; }
    .info { flex: 1; min-width: 0; }
    .info h3 { margin: 0 0 2px; font-size: 16px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .meta { font-size: 12px; color: #64748b; display: flex; align-items: center; gap: 4px; }
    .chip-verde { --background: rgba(16,185,129,.14); --color: var(--gs-green-dark); font-weight: 600; margin: 6px 0 0; height: 26px; }
    .der { text-align: right; display: flex; flex-direction: column; align-items: flex-end; }
    .der strong { color: var(--gs-green-dark); font-size: 17px; }
    .nota { margin: 8px 0 0; font-size: 13px; color: #475569; border-top: 1px dashed var(--gs-border); padding-top: 8px; }
  `],
})
export class HomePage implements ViewWillEnter {
  readonly carne = environment.carne;
  readonly categorias = CATEGORIAS;

  usuario: Usuario | null = null;
  gastos: Gasto[] = [];
  filtro = 'Todas';
  cargando = false;
  fotoAbierta: string | null = null;

  constructor(
    private auth: AuthService,
    private gastosSrv: GastosService,
    private router: Router,
    private alertCtrl: AlertController,
    private toastCtrl: ToastController,
  ) {
    addIcons({ addOutline, logOutOutline, trashOutline, receiptOutline, calendarOutline, walletOutline, filterOutline, imageOutline, closeOutline });
  }

  abrirFoto(url: string | null) {
    this.fotoAbierta = url;
  }

  cerrarFoto() {
    this.fotoAbierta = null;
  }

  async ionViewWillEnter() {
    this.usuario = await this.auth.getUsuario();
    this.cargar();
  }

  get visibles(): Gasto[] {
    return this.filtro === 'Todas' ? this.gastos : this.gastos.filter((g) => g.categoria === this.filtro);
  }

  get total(): number {
    return this.visibles.reduce((acc, g) => acc + Number(g.monto), 0);
  }

  cambiarFiltro(valor: string) {
    this.filtro = valor;
  }

  cargar() {
    this.cargando = true;
    this.gastosSrv.listar().subscribe({
      next: (data) => {
        this.gastos = data;
        this.cargando = false;
      },
      error: async (err) => {
        this.cargando = false;
        if (err.status === 401) {
          await this.auth.logout();
          this.router.navigateByUrl('/login', { replaceUrl: true });
          return;
        }
        this.toast('No se pudieron cargar los gastos', 'danger');
      },
    });
  }

  irAlFormulario() {
    this.router.navigateByUrl('/gasto-form');
  }

  async confirmarEliminar(g: Gasto) {
    const alert = await this.alertCtrl.create({
      header: 'Eliminar gasto',
      message: `¿Seguro que deseas eliminar "${g.descripcion}" (Q ${Number(g.monto).toFixed(2)})?`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Eliminar', role: 'destructive', handler: () => this.eliminar(g) },
      ],
    });
    await alert.present();
  }

  private eliminar(g: Gasto) {
    this.gastosSrv.eliminar(g.id).subscribe({
      next: () => {
        this.gastos = this.gastos.filter((x) => x.id !== g.id);
        this.toast('Gasto eliminado', 'success');
      },
      error: (err) => {
        const msg = err.status === 403 ? 'No tienes permiso para eliminar este gasto'
          : err.status === 404 ? 'El gasto ya no existe' : 'No se pudo eliminar el gasto';
        this.toast(msg, 'danger');
        if (err.status === 404) this.cargar();
      },
    });
  }

  async confirmarLogout() {
    const alert = await this.alertCtrl.create({
      header: 'Cerrar sesión',
      message: '¿Deseas salir de tu cuenta?',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Salir',
          handler: async () => {
            await this.auth.logout();
            this.router.navigateByUrl('/login', { replaceUrl: true });
          },
        },
      ],
    });
    await alert.present();
  }

  private async toast(message: string, color: 'success' | 'danger') {
    const t = await this.toastCtrl.create({ message, color, duration: 2200, position: 'top' });
    await t.present();
  }
}