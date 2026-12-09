import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { useAuth } from '@/features/auth/context/auth-context';
import { apiErrorToMessage } from '@/lib/api-error';
import { toast } from '@/lib/toast';
import { getRoleDefaultPath } from '../types/roles';
import { FORM_CONTROL_BASE_CLASS } from '@/components/ui/form-control';
import sedeTemuco from '@/assets/login/sede-temuco.jpg';
import inacapLogo from '@/assets/login/inacap-logo.png';

interface LoginFormValues {
  email: string;
  password: string;
}

// Campos más grandes que en el resto del sistema: el login es la única tarea de la pantalla.
const inputClasses = `h-10 ${FORM_CONTROL_BASE_CLASS} text-sm!`;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setAuthError(null);
    try {
      const usuario = await login({
        email: values.email.trim(),
        password: values.password,
        device_name: 'web',
      });
      toast.success(`Bienvenido/a, ${usuario.nombre}`);

      // Siempre a Inicio al entrar, sin volver a la página previa.
      navigate(getRoleDefaultPath(usuario.rol), { replace: true });
    } catch (error) {
      const message = apiErrorToMessage(error);
      setAuthError(message);
      toast.error(message);
    }
  });

  return (
    <div className="grid min-h-screen bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 lg:grid-cols-[1.15fr_1fr]">
      {/* Panel de marca: solo en pantallas grandes */}
      <aside className="relative hidden overflow-hidden lg:block">
        <img src={sedeTemuco} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/10" />
        <div className="relative flex h-full flex-col justify-between p-10 text-white">
          <img src={inacapLogo} alt="INACAP" className="h-12 w-12" />
          <div>
            <p className="font-display text-6xl font-semibold tracking-tight [text-shadow:0_2px_24px_rgb(0_0_0/0.7),0_1px_3px_rgb(0_0_0/0.5)]">
              SGIA
            </p>
            <p className="mt-2 max-w-md text-lg text-white/90 [text-shadow:0_1px_12px_rgb(0_0_0/0.7)]">
              Sistema de Gestión de Inventario y Activos
            </p>
          </div>
        </div>
      </aside>

      <main className="relative flex items-center justify-center px-6 py-16">
        <div className="absolute top-4 right-4">
          <ThemeToggle variant="segmented" />
        </div>

        <div className="w-full max-w-md">
          {/* Marca en pantallas chicas, donde no se ve el panel */}
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <img src={inacapLogo} alt="INACAP" className="h-10 w-10" />
            <div>
              <p className="font-display text-2xl font-semibold leading-none tracking-tight">SGIA</p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Sistema de Gestión de Inventario y Activos
              </p>
            </div>
          </div>

          <h1 className="font-display text-3xl font-semibold tracking-tight">Iniciar sesión</h1>
          <p className="mt-2 mb-8 text-base text-zinc-500 dark:text-zinc-400">
            Ingresa con tu correo institucional.
          </p>

          {authError && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-md border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/20 p-2.5 text-xs text-danger"
            >
              <AlertCircle aria-hidden="true" className="h-4 w-4 shrink-0 mt-0.5 text-danger" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
            {/* Email Field */}
            <div>
              <label
                htmlFor="email-input"
                className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-zinc-600 dark:text-zinc-300"
              >
                <Mail aria-hidden="true" className="h-3.5 w-3.5 text-zinc-400" />
                <span>Correo institucional</span>
              </label>
              <input
                id="email-input"
                type="email"
                autoComplete="email"
                disabled={isSubmitting}
                placeholder="admin@sgia.cl"
                className={inputClasses}
                {...register('email', {
                  required: 'El correo electrónico es obligatorio',
                  validate: (value) => {
                    const trimmed = (value ?? '').trim();
                    if (!trimmed) return 'El correo electrónico es obligatorio';
                    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
                      return 'Formato de correo inválido (ejemplo: admin@sgia.cl)';
                    }
                    return true;
                  },
                })}
              />
              {errors.email && (
                <span className="mt-1 block text-xs text-danger font-medium">
                  {errors.email.message}
                </span>
              )}
            </div>

            {/* Password Field */}
            <div>
              <label
                htmlFor="password-input"
                className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-zinc-600 dark:text-zinc-300"
              >
                <Lock aria-hidden="true" className="h-3.5 w-3.5 text-zinc-400" />
                <span>Contraseña</span>
              </label>
              <div className="relative">
                <input
                  id="password-input"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  disabled={isSubmitting}
                  placeholder="••••••••"
                  className={`${inputClasses} pr-9`}
                  {...register('password', {
                    required: 'La contraseña es obligatoria',
                  })}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors focus:outline-none"
                >
                  {showPassword ? (
                    <EyeOff aria-hidden="true" className="h-4 w-4" />
                  ) : (
                    <Eye aria-hidden="true" className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <span className="mt-1 block text-xs text-danger font-medium">
                  {errors.password.message}
                </span>
              )}
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={isSubmitting}
              className="mt-2 w-full font-semibold tracking-wide"
            >
              {isSubmitting ? (
                <>
                  <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                  <span>Iniciando sesión…</span>
                </>
              ) : (
                'Acceder'
              )}
            </Button>
          </form>

          <p className="mt-6 border-t border-zinc-100 dark:border-zinc-800 pt-4 text-sm text-zinc-500 dark:text-zinc-400">
            ¿Olvidaste tu contraseña? Contacta al administrador del sistema para restablecerla.
          </p>
        </div>
      </main>
    </div>
  );
}
