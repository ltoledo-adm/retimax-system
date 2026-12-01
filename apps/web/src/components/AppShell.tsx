'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Rol } from '@retimax/shared-types';
import { getUser, logout } from '@/lib/api';

const adminNav = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/maquinas', label: 'Máquinas' },
  { href: '/herramientas', label: 'Herramientas' },
  { href: '/empleados', label: 'Empleados' },
  { href: '/pedidos', label: 'Pedidos' },
  { href: '/ventas', label: 'Ventas' },
  { href: '/reportes', label: 'Reportería' },
  { href: '/clientes', label: 'Clientes' },
  { href: '/proveedores', label: 'Proveedores' },
];

const empleadoNav = [
  { href: '/mis-trabajos/nuevos', label: 'Por empezar' },
  { href: '/mis-trabajos/pendientes', label: 'En curso' },
  { href: '/mis-trabajos/finalizados', label: 'Finalizados' },
  { href: '/mis-maquinas', label: 'Máquinas' },
];

type AppUser = { nombre: string; email: string; rol: Rol };

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<AppUser | null>(null);

  useEffect(() => {
    setUser(getUser<AppUser>());
  }, []);

  const navItems = user?.rol === Rol.EMPLEADO ? empleadoNav : adminNav;

  async function handleLogout() {
    await logout();
    router.push('/login');
  }

  return (
    <div className="min-h-screen flex bg-[#f8f9fa] overflow-x-hidden">
      <aside
        className={`w-64 shrink-0 flex-col bg-[#1a1a1a] text-white ${
          open ? 'fixed inset-y-0 left-0 z-40 flex h-dvh' : 'hidden'
        } lg:sticky lg:top-0 lg:flex lg:h-screen lg:inset-auto lg:z-auto`}
      >
        <div className="shrink-0 p-3 border-b border-white/10">
          <img src="/logo-importa.png" alt="IMPORTA & S" className="w-full h-auto bg-white rounded-lg" />
          <p className="text-xs text-[#6c757d] mt-2 px-1">
            {user?.rol === Rol.EMPLEADO ? 'Portal de trabajador' : 'Gestión de maquinaria'}
          </p>
        </div>
        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          {navItems.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`block rounded-lg px-4 py-2.5 text-sm transition ${
                  active
                    ? 'bg-[#f5c842] text-[#1a1a1a] font-semibold'
                    : 'text-white/80 hover:bg-white/10'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="shrink-0 p-4 border-t border-white/10">
          <p className="text-sm font-medium truncate">{user?.nombre ?? '—'}</p>
          <p className="text-xs text-[#6c757d] truncate">{user?.email ?? ''}</p>
          <button
            onClick={handleLogout}
            className="mt-3 w-full rounded-lg border border-white/20 px-3 py-2 text-sm hover:bg-white/10"
          >
            Cerrar sesión
          </button>
        </div>
      </aside>

      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <div className="flex-1 flex flex-col min-w-0 w-full">
        <header className="lg:hidden sticky top-0 z-20 bg-[#1a1a1a] text-white px-3 py-2 flex items-center gap-3">
          <button onClick={() => setOpen(true)} aria-label="Menú" className="shrink-0 p-1">
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <img
            src="/logo-importa.png"
            alt="IMPORTA & S"
            className="h-12 w-auto max-w-[220px] bg-white rounded-md object-contain"
          />
        </header>
        <main className="flex-1 w-full min-w-0 p-3 sm:p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
