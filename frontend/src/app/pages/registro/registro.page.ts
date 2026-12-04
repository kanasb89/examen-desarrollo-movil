import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonContent, IonInput, IonButton, IonIcon, IonItem, IonSpinner,
  LoadingController, ToastController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { walletOutline, mailOutline, lockClosedOutline, personOutline, personAddOutline, shieldCheckmarkOutline } from 'ionicons/icons';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-registro',
  standalone: true,
  imports: [FormsModule, RouterLink, IonContent, IonInput, IonButton, IonIcon, IonItem, IonSpinner],
  template: `
    <ion-content class="gs-bg" [fullscreen]="true">
      <div class="hero">
        <div class="logo"><ion-icon name="wallet-outline"></ion-icon></div>
        <h1>Crear cuenta</h1>
        <p>Empieza a controlar tus gastos con GastoSnap</p>
      </div>

      <div class="gs-card form-card">
        <form #f="ngForm" (ngSubmit)="enviar(f)" novalidate>
          <ion-item lines="none" class="field">
            <ion-icon slot="start" name="person-outline" color="primary"></ion-icon>
            <ion-input name="nombre" type="text" label="Nombre" labelPlacement="floating"
              [(ngModel)]="nombre" #nombreCtrl="ngModel" required maxlength="100"></ion-input>
          </ion-item>
          @if (nombreCtrl.invalid && (nombreCtrl.touched || f.submitted)) {
            <small class="gs-error">El nombre es obligatorio</small>
          }

          <ion-item lines="none" class="field">
            <ion-icon slot="start" name="mail-outline" color="primary"></ion-icon>
            <ion-input name="correo" type="email" label="Correo" labelPlacement="floating"
              [(ngModel)]="correo" #correoCtrl="ngModel" required email autocomplete="email"></ion-input>
          </ion-item>
          @if (correoCtrl.invalid && (correoCtrl.touched || f.submitted)) {
            <small class="gs-error">
              @if (correoCtrl.errors?.['required']) { El correo es obligatorio }
              @else { Ingresa un correo con formato válido }
            </small>
          }

          <ion-item lines="none" class="field">
            <ion-icon slot="start" name="lock-closed-outline" color="primary"></ion-icon>
            <ion-input name="password" type="password" label="Contraseña" labelPlacement="floating"
              [(ngModel)]="password" #passCtrl="ngModel" required minlength="6"
              autocomplete="new-password"></ion-input>
          </ion-item>
          @if (passCtrl.invalid && (passCtrl.touched || f.submitted)) {
            <small class="gs-error">
              @if (passCtrl.errors?.['required']) { La contraseña es obligatoria }
              @else { Debe tener al menos 6 caracteres }
            </small>
          }

          <ion-item lines="none" class="field">
            <ion-icon slot="start" name="shield-checkmark-outline" color="primary"></ion-icon>
            <ion-input name="confirmPassword" type="password" label="Confirmar contraseña"
              labelPlacement="floating" [(ngModel)]="confirmPassword" #confCtrl="ngModel" required
              autocomplete="new-password"></ion-input>
          </ion-item>
          @if ((confCtrl.touched || f.submitted) && (confCtrl.errors?.['required'] || noCoinciden)) {
            <small class="gs-error">
              @if (confCtrl.errors?.['required']) { Confirma tu contraseña }
              @else { Las contraseñas no coinciden }
            </small>
          }

          <ion-button class="gs-btn" expand="block" type="submit"
            [disabled]="f.invalid || noCoinciden || cargando">
            @if (cargando) { <ion-spinner name="crescent"></ion-spinner> }
            @else { <ion-icon slot="start" name="person-add-outline"></ion-icon> Crear cuenta }
          </ion-button>
        </form>

        <p class="alt">¿Ya tienes cuenta? <a routerLink="/login">Inicia sesión</a></p>
      </div>
    </ion-content>
  `,
  styles: [`
    .hero { background: var(--gs-gradient); color: #fff; text-align: center;
      padding: 44px 24px 72px; border-radius: 0 0 32px 32px; }
    .logo { width: 72px; height: 72px; margin: 0 auto 10px; border-radius: 22px; background: #fff;
      display: flex; align-items: center; justify-content: center; box-shadow: 0 8px 24px rgba(0,0,0,.2); }
    .logo ion-icon { font-size: 40px; color: var(--ion-color-primary); }
    h1 { margin: 0; font-size: 26px; font-weight: 800; }
    .hero p { margin: 6px 0 0; opacity: .9; }
    .form-card { margin-top: -40px; padding: 16px; }
    .field { --background: var(--gs-surface); margin-top: 12px; border: 1px solid var(--gs-border); border-radius: 12px; }
    ion-button.gs-btn { margin-top: 20px; }
    .alt { text-align: center; margin: 16px 0 0; color: #475569; }
    .alt a { color: var(--ion-color-primary-shade); font-weight: 700; text-decoration: none; }
  `],
})
export class RegistroPage {
  nombre = '';
  correo = '';
  password = '';
  confirmPassword = '';
  cargando = false;

  constructor(
    private auth: AuthService,
    private router: Router,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController,
  ) {
    addIcons({ walletOutline, mailOutline, lockClosedOutline, personOutline, personAddOutline, shieldCheckmarkOutline });
  }

  get noCoinciden(): boolean {
    return this.confirmPassword.length > 0 && this.password !== this.confirmPassword;
  }

  async enviar(f: { invalid: boolean | null }) {
    if (f.invalid || this.noCoinciden) return;
    this.cargando = true;
    const loading = await this.loadingCtrl.create({ message: 'Creando cuenta...' });
    await loading.present();

    this.auth
      .registro({ nombre: this.nombre.trim(), correo: this.correo.trim(), password: this.password })
      .subscribe({
        next: async () => {
          await loading.dismiss();
          this.cargando = false;
          await this.toast('¡Cuenta creada con éxito!', 'success');
          this.router.navigateByUrl('/home', { replaceUrl: true });
        },
        error: async (err) => {
          await loading.dismiss();
          this.cargando = false;
          const msg = err.status === 409 || err.status === 422
            ? err.error?.message || 'Datos inválidos'
            : 'No se pudo conectar con el servidor';
          await this.toast(msg, 'danger');
        },
      });
  }

  private async toast(message: string, color: 'success' | 'danger') {
    const t = await this.toastCtrl.create({ message, color, duration: 2500, position: 'top' });
    await t.present();
  }
}
