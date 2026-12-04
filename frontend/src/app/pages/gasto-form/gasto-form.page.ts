import { Component, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonContent, IonItem, IonInput,
  IonSelect, IonSelectOption, IonDatetime, IonTextarea, IonButton, IonIcon, IonSpinner, IonLabel,
  AlertController, LoadingController, ToastController,
} from '@ionic/angular/standalone';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { addIcons } from 'ionicons';
import { cameraOutline, refreshOutline, saveOutline, calendarOutline, imageOutline } from 'ionicons/icons';
import { GastosService } from '../../core/gastos.service';
import { CATEGORIAS, MONTO_FOTO_OBLIGATORIA } from '../../core/models';

/** Validador personalizado: prohíbe fechas posteriores a hoy. */
export const fechaNoFutura: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const v = control.value as string | null;
  if (!v) return null;
  const hoy = new Date();
  const hoyStr = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
  return v.slice(0, 10) > hoyStr ? { fechaFutura: true } : null;
};

/** Validador: máximo 2 decimales. */
export const maxDosDecimales: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const v = control.value;
  if (v === null || v === undefined || v === '') return null;
  return /^\d+(\.\d{1,2})?$/.test(String(v)) ? null : { decimales: true };
};

@Component({
  selector: 'app-gasto-form',
  standalone: true,
  imports: [
    ReactiveFormsModule, IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonContent,
    IonItem, IonInput, IonSelect, IonSelectOption, IonDatetime, IonTextarea, IonButton, IonIcon,
    IonSpinner, IonLabel,
  ],
  template: `
    <ion-header class="ion-no-border">
      <ion-toolbar class="gs-toolbar">
        <ion-buttons slot="start"><ion-back-button defaultHref="/home" text=""></ion-back-button></ion-buttons>
        <ion-title>Nuevo gasto</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="gs-bg">
      <form [formGroup]="form" (ngSubmit)="guardar()" novalidate>
        <div class="gs-card seccion">
          <ion-item lines="none" class="field">
            <ion-input label="Descripción" labelPlacement="floating" formControlName="descripcion" maxlength="50"></ion-input>
          </ion-item>
          @if (mostrarError('descripcion')) {
            <small class="gs-error">
              @if (c('descripcion').errors?.['required']) { La descripción es obligatoria }
              @else if (c('descripcion').errors?.['minlength']) { Mínimo 3 caracteres }
              @else if (c('descripcion').errors?.['maxlength']) { Máximo 50 caracteres }
            </small>
          }

          <ion-item lines="none" class="field">
            <ion-input label="Monto (Q)" labelPlacement="floating" type="number" inputmode="decimal"
              step="0.01" formControlName="monto"></ion-input>
          </ion-item>
          @if (mostrarError('monto')) {
            <small class="gs-error">
              @if (c('monto').errors?.['required']) { El monto es obligatorio }
              @else if (c('monto').errors?.['min']) { El monto debe ser mayor que 0 }
              @else if (c('monto').errors?.['decimales']) { Máximo 2 decimales }
            </small>
          }

          <ion-item lines="none" class="field">
            <ion-select label="Categoría" labelPlacement="floating" interface="popover" formControlName="categoria">
              @for (cat of categorias; track cat) {
                <ion-select-option [value]="cat">{{ cat }}</ion-select-option>
              }
            </ion-select>
          </ion-item>
          @if (mostrarError('categoria')) { <small class="gs-error">Selecciona una categoría</small> }

          <ion-item lines="none" class="field">
            <ion-textarea
              [label]="esOtros ? 'Nota (obligatoria)' : 'Nota (opcional)'" labelPlacement="floating"
              formControlName="nota" maxlength="150" [counter]="true" rows="3" [autoGrow]="true"></ion-textarea>
          </ion-item>
          @if (mostrarError('nota')) {
            <small class="gs-error">
              @if (c('nota').errors?.['required']) { La nota es obligatoria para la categoría "Otros" }
              @else if (c('nota').errors?.['maxlength']) { Máximo 150 caracteres }
            </small>
          }
        </div>

        <div class="gs-card seccion">
          <ion-label class="titulo"><ion-icon name="calendar-outline"></ion-icon> Fecha del gasto</ion-label>
          <ion-datetime presentation="date" formControlName="fecha" [max]="hoyISO"
            (ionBlur)="c('fecha').markAsTouched()" (ionChange)="c('fecha').markAsTouched()"
            class="datetime"></ion-datetime>
          @if (mostrarError('fecha')) {
            <small class="gs-error">
              @if (c('fecha').errors?.['required']) { La fecha es obligatoria }
              @else if (c('fecha').errors?.['fechaFutura']) { La fecha no puede ser futura }
            </small>
          }
        </div>

        <div class="gs-card seccion foto">
          <ion-label class="titulo">
            <ion-icon name="camera-outline"></ion-icon> Fotografía del recibo
            @if (fotoObligatoria) { <span class="req">Obligatoria (≥ Q100.00)</span> }
            @else { <span class="opt">Opcional</span> }
          </ion-label>

          @if (previewUrl) {
            <img class="preview" [src]="previewUrl" alt="Vista previa del recibo" />
            <ion-button fill="outline" expand="block" class="gs-btn" (click)="tomarFoto()">
              <ion-icon slot="start" name="refresh-outline"></ion-icon> Volver a tomar
            </ion-button>
          } @else {
            <div class="placeholder"><ion-icon name="image-outline"></ion-icon><p>Aún no hay fotografía</p></div>
            <ion-button expand="block" class="gs-btn" (click)="tomarFoto()">
              <ion-icon slot="start" name="camera-outline"></ion-icon> Tomar fotografía
            </ion-button>
          }
          @if (fotoObligatoria && !foto) {
            <small class="gs-error">Debes adjuntar la fotografía del recibo para montos de Q100.00 o más</small>
          }
        </div>

        <div class="acciones">
          <ion-button type="submit" expand="block" class="gs-btn" [disabled]="!puedeGuardar">
            @if (guardando) { <ion-spinner name="crescent"></ion-spinner> }
            @else { <ion-icon slot="start" name="save-outline"></ion-icon> Guardar gasto }
          </ion-button>
        </div>
      </form>
    </ion-content>
  `,
  styles: [`
    .seccion { padding: 12px 12px 16px; }
    .field { --background: var(--gs-surface); margin-top: 10px; border: 1px solid var(--gs-border); border-radius: 12px; }
    .titulo { display: flex; align-items: center; gap: 6px; font-weight: 700; margin: 4px 4px 8px; }
    .titulo ion-icon { color: var(--ion-color-primary); font-size: 20px; }
    .req { margin-left: auto; font-size: 11px; background: #fee2e2; color: #b91c1c; padding: 2px 8px; border-radius: 99px; }
    .opt { margin-left: auto; font-size: 11px; background: rgba(16,185,129,.14); color: var(--gs-green-dark); padding: 2px 8px; border-radius: 99px; }
    .datetime { border-radius: 14px; width: 100%; --background: var(--gs-surface); }
    .preview { width: 100%; max-height: 320px; object-fit: cover; border-radius: 16px; border: 3px solid var(--ion-color-primary); box-shadow: var(--gs-shadow); margin-bottom: 12px; }
    .placeholder { text-align: center; padding: 24px; border: 2px dashed #a7f3d0; border-radius: 16px; color: #64748b; margin-bottom: 12px; background: rgba(16,185,129,.05); }
    .placeholder ion-icon { font-size: 40px; color: var(--ion-color-primary); }
    .placeholder p { margin: 4px 0 0; }
    .acciones { padding: 4px 16px 32px; }
  `],
})
export class GastoFormPage implements OnInit {
  readonly categorias = CATEGORIAS;
  readonly hoyISO = this.fechaLocalISO(new Date());

  form!: FormGroup;
  foto: Blob | null = null;
  previewUrl: string | null = null;
  guardando = false;

  constructor(
    private fb: FormBuilder,
    private gastosSrv: GastosService,
    private router: Router,
    private alertCtrl: AlertController,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController,
  ) {
    addIcons({ cameraOutline, refreshOutline, saveOutline, calendarOutline, imageOutline });
  }

  ngOnInit() {
    this.form = this.fb.group({
      descripcion: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50)]],
      monto: [null, [Validators.required, Validators.min(0.01), maxDosDecimales]],
      categoria: [null, [Validators.required]],
      fecha: [this.hoyISO, [Validators.required, fechaNoFutura]],
      nota: ['', [Validators.maxLength(150)]],
    });

    // Validación condicional dinámica: nota obligatoria solo si categoría = 'Otros'.
    this.c('categoria').valueChanges.subscribe((cat: string | null) => {
      const nota = this.c('nota');
      if (cat === 'Otros') {
        nota.setValidators([Validators.required, Validators.maxLength(150)]);
      } else {
        nota.setValidators([Validators.maxLength(150)]);
      }
      nota.updateValueAndValidity();
    });
  }

  c(nombre: string): AbstractControl {
    return this.form.get(nombre)!;
  }

  mostrarError(nombre: string): boolean {
    const ctrl = this.c(nombre);
    return ctrl.invalid && (ctrl.touched || ctrl.dirty);
  }

  get esOtros(): boolean {
    return this.c('categoria').value === 'Otros';
  }

  get fotoObligatoria(): boolean {
    const m = Number(this.c('monto').value);
    return isFinite(m) && m >= MONTO_FOTO_OBLIGATORIA;
  }

  get puedeGuardar(): boolean {
    return this.form.valid && !(this.fotoObligatoria && !this.foto) && !this.guardando;
  }

  async tomarFoto() {
    try {
      let perm = await Camera.checkPermissions();
      if (perm.camera !== 'granted') {
        perm = await Camera.requestPermissions({ permissions: ['camera'] });
      }
      if (perm.camera !== 'granted') {
        const alert = await this.alertCtrl.create({
          header: 'Permiso de cámara denegado',
          message: 'GastoSnap necesita acceso a la cámara para fotografiar tus recibos. Actívalo en Ajustes del dispositivo > Aplicaciones > GastoSnap > Permisos.',
          buttons: ['Entendido'],
        });
        await alert.present();
        return;
      }

      const photo = await Camera.getPhoto({
        quality: 70,
        width: 1024,
        height: 1024,
        allowEditing: false,
        correctOrientation: true,
        resultType: CameraResultType.Uri,
        source: CameraSource.Camera,
      });

      if (!photo.webPath) return;
      const resp = await fetch(photo.webPath);
      this.foto = await resp.blob();
      this.previewUrl = photo.webPath;
    } catch (err: unknown) {
      const msg = String((err as { message?: string })?.message ?? '');
      if (/cancel/i.test(msg)) return; // el usuario cerró la cámara
      await this.toast('No se pudo capturar la fotografía', 'danger');
    }
  }

  async guardar() {
    this.form.markAllAsTouched();
    if (!this.puedeGuardar) return;

    this.guardando = true;
    const loading = await this.loadingCtrl.create({ message: 'Guardando gasto...' });
    await loading.present();

    const v = this.form.value;
    const fd = new FormData();
    fd.append('descripcion', String(v.descripcion).trim());
    fd.append('monto', String(v.monto));
    fd.append('categoria', v.categoria);
    fd.append('fecha', String(v.fecha).slice(0, 10));
    fd.append('nota', String(v.nota ?? '').trim());
    if (this.foto) {
      const ext = this.foto.type === 'image/png' ? 'png' : 'jpg';
      fd.append('recibo', this.foto, `recibo.${ext}`);
    }

    this.gastosSrv.crear(fd).subscribe({
      next: async () => {
        await loading.dismiss();
        this.guardando = false;
        await this.toast('¡Gasto guardado correctamente!', 'success');
        this.router.navigateByUrl('/home', { replaceUrl: true });
      },
      error: async (err) => {
        await loading.dismiss();
        this.guardando = false;
        const msg = err.status === 422
          ? err.error?.message || 'Datos inválidos'
          : err.status === 401 ? 'Sesión expirada, inicia sesión de nuevo'
          : 'No se pudo guardar el gasto';
        await this.toast(msg, 'danger');
      },
    });
  }

  private fechaLocalISO(d: Date): string {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  private async toast(message: string, color: 'success' | 'danger') {
    const t = await this.toastCtrl.create({ message, color, duration: 2500, position: 'top' });
    await t.present();
  }
}
