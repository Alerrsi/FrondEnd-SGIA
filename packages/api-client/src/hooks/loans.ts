import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  DeliverLoanPayload,
  AprobarPrestamoPayload,
  CreatePrestamoPayload,
  LoanCheckinPayload,
  LoanCheckoutPayload,
  LoanExportParams,
  LoanRequestQueryParams,
  PendingLoanParams,
  LoanedUnit,
  Prestamo,
  PrestamoParams,
  RechazarPrestamoPayload,
  RemoteLoanRequestPayload,
} from '@sgia/types';
import {
  approveLoan,
  cancelLoanRequest,
  checkinLoan,
  checkoutLoan,
  createLoanRequest,
  deliverLoan,
  exportLoans,
  fetchLoan,
  fetchLoanReview,
  fetchLoans,
  fetchMyLoanRequests,
  fetchPendingLoans,
  rejectLoan,
} from '../services/loans';

export const loanKeys = {
  all: ['loans'] as const,
  list: (params?: PrestamoParams) => ['loans', 'list', params] as const,
  pending: (params?: PendingLoanParams) => ['loans', 'pending', params] as const,
  myRequests: (params?: LoanRequestQueryParams) => ['loans', 'my-requests', params] as const,
  detail: (id: number) => ['loans', 'detail', id] as const,
  review: (id: number) => ['loans', 'review', id] as const,
};

export function useLoans(params?: PrestamoParams) {
  return useQuery({
    queryKey: loanKeys.list(params),
    queryFn: () => fetchLoans(params),
  });
}

export function usePendingLoans(params?: PendingLoanParams, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: loanKeys.pending(params),
    queryFn: () => fetchPendingLoans(params),
    enabled: options?.enabled ?? true,
  });
}

export function useMyLoanRequests(params?: LoanRequestQueryParams) {
  return useQuery({
    queryKey: loanKeys.myRequests(params),
    queryFn: () => fetchMyLoanRequests(params),
  });
}

/** Unidades de los préstamos que aún no se devuelven, para elegir el equipo del informe de novedades. */
export function loanedUnitsOf(loans: Prestamo[]): LoanedUnit[] {
  return loans.flatMap((loan) =>
    loan.items.flatMap((item) =>
      (item.units ?? [])
        .filter((unit) => !unit.returned_at)
        .map((unit) => ({
          code: unit.code,
          name: item.nombre || item.productoNombre || 'Equipo',
          loanCode: loan.codigo ?? null,
        })),
    ),
  );
}

/** Unidades entregadas al docente y aún sin devolver (`GET /loans/requests?status=procesado`). */
export function useMyLoanedUnits(enabled = true) {
  const params = { status: 'procesado' };
  return useQuery({
    queryKey: loanKeys.myRequests(params),
    queryFn: () => fetchMyLoanRequests(params),
    enabled,
    select: loanedUnitsOf,
  });
}

export function useLoan(id: number | undefined) {
  return useQuery({
    queryKey: loanKeys.detail(id!),
    queryFn: () => fetchLoan(id!),
    enabled: id !== undefined,
  });
}

/**
 * Revisión de una solicitud pendiente. Siempre se pide de nuevo al abrirla, porque otra operación
 * pudo tomar las unidades, y no se refresca sola para no cambiarle la propuesta al pañol.
 */
export function useLoanReview(id: number | undefined) {
  return useQuery({
    queryKey: loanKeys.review(id!),
    queryFn: () => fetchLoanReview(id!),
    enabled: id !== undefined,
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

export function useCreatePrestamo() {
  const queryClient = useQueryClient();
  return useMutation<Prestamo, Error, CreatePrestamoPayload | RemoteLoanRequestPayload>({
    mutationFn: createLoanRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: loanKeys.all });
    },
  });
}

export const useCreateLoanRequest = useCreatePrestamo;

export function useCancelLoanRequest() {
  const queryClient = useQueryClient();
  return useMutation<void, Error, number>({
    mutationFn: cancelLoanRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: loanKeys.all });
    },
  });
}

export function useAprobarPrestamo() {
  const queryClient = useQueryClient();
  return useMutation<Prestamo, Error, { id: number; payload?: AprobarPrestamoPayload }>({
    mutationFn: ({ id, payload }) => approveLoan(id, payload),
    onSuccess: () => {
      // La revisión solo existe para préstamos pendientes: pedirla de nuevo respondería 422.
      queryClient.invalidateQueries({
        queryKey: loanKeys.all,
        predicate: (query) => query.queryKey[1] !== 'review',
      });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useRechazarPrestamo() {
  const queryClient = useQueryClient();
  return useMutation<Prestamo, Error, { id: number; payload: RechazarPrestamoPayload }>({
    mutationFn: ({ id, payload }) => rejectLoan(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: loanKeys.all });
    },
  });
}

export function useCheckoutLoan() {
  const queryClient = useQueryClient();
  return useMutation<Prestamo, Error, LoanCheckoutPayload>({
    mutationFn: checkoutLoan,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: loanKeys.all });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      // Un RUT nuevo crea al estudiante en el backend, y los préstamos suman al `loans_count`.
      queryClient.invalidateQueries({ queryKey: ['students'] });
      queryClient.invalidateQueries({ queryKey: ['equipment-units'] });
    },
  });
}

export function useDeliverLoan() {
  const queryClient = useQueryClient();
  return useMutation<Prestamo, Error, number | { id: number; payload?: DeliverLoanPayload }>({
    mutationFn: (arg) =>
      typeof arg === 'number' ? deliverLoan(arg) : deliverLoan(arg.id, arg.payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: loanKeys.all });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useCheckinLoan() {
  const queryClient = useQueryClient();
  return useMutation<Prestamo, Error, LoanCheckinPayload>({
    mutationFn: checkinLoan,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: loanKeys.all });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      // `send_to_maintenance` abre mantenciones y mueve unidades e informes de novedades.
      queryClient.invalidateQueries({ queryKey: ['maintenance'] });
      queryClient.invalidateQueries({ queryKey: ['equipment-units'] });
      queryClient.invalidateQueries({ queryKey: ['incident-reports'] });
    },
  });
}

export function useExportLoans() {
  return useMutation<Blob, Error, LoanExportParams | undefined>({
    mutationFn: exportLoans,
  });
}
