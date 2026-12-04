import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonContent, IonInput, IonButton, IonIcon, IonItem, IonSpinner,
  LoadingController, ToastController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { walletOutline, mailOutline, lockClosedOutline, logInOutline } from 'ionicons/icons';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink, IonContent, IonInput, IonButton, IonIcon, IonItem, IonSpinner],
  template: `
    <ion-content class="gs-bg" [fullscreen]="true">
      <div class="hero">
        <div class="logo"><ion-icon name="wallet-outline"></ion-icon></div>
        <h1>GastoSnap</h1>
        <p>Controla tus gastos y fotografía tus recibos</p>
      </div>

      <div class="gs-card form-card">
        <h2>Iniciar sesión</h2>
        <form #f="ngForm" (ngSubmit)="enviar(f)" novalidate>
          <ion-item lines="none" class="field">
            <ion-icon slot="start" name="mail-outline" color="primary"></ion-icon>
            <ion-input
              name="correo" type="email" label="Correo" labelPlacement="floating"
              [(ngModel)]="correo" #correoCtrl="ngModel" required email
              autocomplete="email"></ion-input>
          </ion-item>
          @if (correoCtrl.invalid && (correoCtrl.touched || f.submitted)) {
            <small class="gs-error">
              @if (correoCtrl.errors?.['required']) { El correo es obligatorio }
              @else { Ingresa un correo con formato válido }
            </small>
          }

          <ion-item lines="none" class="field">
            <ion-icon slot="start" name="lock-closed-outline" color="primary"></ion-icon>
            <ion-input
              name="password" type="password" label="Contraseña" labelPlacement="floating"
              [(ngModel)]="password" #passCtrl="ngModel" required
              autocomplete="current-password"></ion-input>
          </ion-item>
          @if (passCtrl.invalid && (passCtrl.touched || f.submitted)) {
            <small class="gs-error">La contraseña es obligatoria</small>
          }

          <ion-button class="gs-btn" expand="block" type="submit" [disabled]="f.invalid || cargando">
            @if (cargando) { <ion-spinner name="crescent"></ion-spinner> }
            @else { <ion-icon slot="start" name="log-in-outline"></ion-icon> Entrar }
          </ion-button>
        </form>

        <p class="alt">¿No tienes cuenta? <a routerLink="/registro">Regístrate</a></p>
      </div>
    </ion-content>
  `,
  styles: [`
    .hero { background: var(--gs-gradient); color: #fff; text-align: center;
      padding: 56px 24px 72px; border-radius: 0 0 32px 32px; }
    .logo { width: 84px; height: 84px; margin: 0 auto 12px; border-radius: 24px; background: #fff;
      display: flex; align-items: center; justify-content: center; box-shadow: 0 8px 24px rgba(0,0,0,.2); }
    .logo ion-icon { font-size: 46px; color: var(--ion-color-primary); }
    h1 { margin: 0; font-size: 30px; font-weight: 800; }
    .hero p { margin: 6px 0 0; opacity: .9; }
    .form-card { margin-top: -40px; padding: 20px 16px 16px; }
    h2 { margin: 0 0 12px 4px; font-size: 20px; }
    .field { --background: var(--gs-surface); --border-radius: 12px; margin-top: 12px; border: 1px solid var(--gs-border); border-radius: 12px; }
    ion-button.gs-btn { margin-top: 20px; }
    .alt { text-align: center; margin: 16px 0 0; color: #475569; }
    .alt a { color: var(--ion-color-primary-shade); font-weight: 700; text-decoration: none; }
  `],
})
export class LoginPage {
  correo = '';
  password = '';
  cargando = false;

  constructor(
    private auth: AuthService,
    private router: Router,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController,
  ) {
    addIcons({ walletOutline, mailOutline, lockClosedOutline, logInOutline });
  }

  async enviar(f: { invalid: boolean | null }) {
    if (f.invalid) return;
    this.cargando = true;
    const loading = await this.loadingCtrl.create({ message: 'Iniciando sesión...' });
    await loading.present();

    this.auth.login({ correo: this.correo.trim(), password: this.password }).subscribe({
      next: async (res) => {
        await loading.dismiss();
        this.cargando = false;
        await this.toast(`¡Bienvenido, ${res.usuario.nombre}!`, 'success');
        this.router.navigateByUrl('/home', { replaceUrl: true });
      },
      error: async (err) => {
        await loading.dismiss();
        this.cargando = false;
        const msg = err.status === 401
          ? 'Correo o contraseña incorrectos'
          : err.error?.message || 'No se pudo conectar con el servidor';
        await this.toast(msg, 'danger');
      },
    });
  }

  private async toast(message: string, color: 'success' | 'danger') {
    const t = await this.toastCtrl.create({ message, color, duration: 2500, position: 'top' });
    await t.present();
  }
}
