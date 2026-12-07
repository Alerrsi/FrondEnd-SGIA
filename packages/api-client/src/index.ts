export {
  configureApiClient,
  getApiClientOptions,
  ApiRequestError,
  apiErrorToMessage,
  del,
  get,
  getBlob,
  getBlobResponse,
  patch,
  post,
  put,
} from './http';
export type { ApiClientOptions, BlobResponse, TokenStorage } from './http';

// Reportes Excel por módulo (BackEnd-SGIA/docs/reportes-excel.md)
export {
  exportReport,
  fetchMyReportDownloads,
  fetchReportPreview,
  filenameFromDisposition,
  fallbackReportFilename,
  hasReportFilters,
  reportDownloadRequest,
  reportUrl,
} from './services/reports';
export type {
  ExportedReport,
  ExportReportOptions,
  ReportCell,
  ReportColumnType,
  ReportDownload,
  ReportParams,
  ReportParamValue,
  ReportPreview,
  ReportPreviewSheet,
} from './services/reports';
// Centro de reportes con vista previa (BackEnd-SGIA/docs/centro-reportes.md)
export { reportKeys, useExportReport, useMyReportDownloads, useReportPreview } from './hooks/reports';
export type { ExportReportVariables } from './hooks/reports';
// Suscripción de reportes por correo (BackEnd-SGIA/docs/suscripcion-reportes.md)
export {
  createReportSubscription,
  deleteReportSubscription,
  fetchReportSubscriptions,
  sendReportEmail,
  sendReportSubscription,
  updateReportSubscription,
} from './services/report-subscriptions';
export {
  reportSubscriptionKeys,
  useCreateReportSubscription,
  useDeleteReportSubscription,
  useReportSubscriptions,
  useSendReportEmail,
  useSendReportSubscription,
  useUpdateReportSubscription,
} from './hooks/report-subscriptions';

export {
  login,
  logout,
  logoutAll,
  fetchCurrentUser,
  changePassword,
  fetchTokens,
  revokeToken,
  revokeOtherTokens,
  revokeAllTokens,
  normalizeUser,
} from './services/auth';
export type { LoginPayload, ChangePasswordPayload, ApiTokenInfo } from './services/auth';
export {
  authKeys,
  useCurrentUser,
  useLogin,
  useLogout,
  useChangePassword,
  useTokens,
  useRevokeOtherTokens,
} from './hooks/auth';

export {
  fetchProducts,
  fetchProduct,
  createProducto,
  updateProducto,
  setProductoActivo,
  fetchProductLocation,
  updateProductLocation,
  fetchProductBarcode,
  extractFactura,
  fetchCriticalStockAlerts,
  resolveStockAlert,
  dismissStockAlert,
  normalizeProducto,
  normalizeUbicacion,
} from './services/products';
export {
  productKeys,
  useProducts,
  useProduct,
  useProductBarcode,
  useProductLocation,
  useUpdateProductLocation,
  useCreateProducto,
  useUpdateProducto,
  useToggleProductoActivo,
  useScanInvoice,
  alertKeys,
  useCriticalStockAlerts,
  useResolveStockAlert,
  useDismissStockAlert,
} from './hooks/products';

export {
  fetchLocations,
  fetchLocation,
  createLocation,
  updateLocation,
  deleteLocation,
  fetchCajones,
  fetchCajon,
  fetchCajonByCode,
  downloadCajonLabel,
  createCajon,
  updateCajon,
  deleteCajon,
} from './services/locations';
export {
  locationKeys,
  cajonKeys,
  useLocations,
  useLocation,
  useCreateLocation,
  useUpdateLocation,
  useDeleteLocation,
  useCajones,
  useCajon,
  useCajonByCode,
  useDownloadCajonLabel,
  useCreateCajon,
  useUpdateCajon,
  useDeleteCajon,
} from './hooks/locations';

export {
  fetchSalaMapa,
  fetchEstantes,
  createEstante,
  updateEstante,
  deleteEstante,
  fetchEstanteContenido,
  fetchZonas,
  createZona,
  updateZona,
  deleteZona,
  normalizeSalaMapa,
  normalizeEstante,
  normalizeZona,
  normalizeEstanteContenido,
} from './services/room-map';
export {
  salaMapaKeys,
  estanteKeys,
  useSalaMapa,
  useEstantes,
  useEstanteContenido,
  usePrefetchEstanteContenido,
  useCreateEstante,
  useUpdateEstante,
  useDeleteEstante,
  useCreateZona,
  useUpdateZona,
  useDeleteZona,
} from './hooks/room-map';
export type { UpdateEstanteVariables, UpdateZonaVariables } from './hooks/room-map';

export {
  fetchLoans,
  fetchLoan,
  fetchLoanReview,
  fetchPendingLoans,
  createLoanRequest,
  createPrestamo,
  fetchMyLoanRequests,
  cancelLoanRequest,
  approveLoan,
  approbarPrestamo,
  rejectLoan,
  rechazarPrestamo,
  checkoutLoan,
  deliverLoan,
  checkinLoan,
  exportLoans,
  loanExportFilters,
  normalizePrestamo,
} from './services/loans';
export { loanDisplayState, summarizeTeacherLoans } from './services/loan-state';
export type { LoanDisplayState, LoanStateFields, TeacherLoanSummary } from './services/loan-state';
export {
  loanKeys,
  useLoans,
  usePendingLoans,
  useMyLoanRequests,
  useMyLoanedUnits,
  loanedUnitsOf,
  useLoan,
  useLoanReview,
  useCreatePrestamo,
  useCreateLoanRequest,
  useCancelLoanRequest,
  useAprobarPrestamo,
  useRechazarPrestamo,
  useCheckoutLoan,
  useDeliverLoan,
  useCheckinLoan,
  useExportLoans,
} from './hooks/loans';

export {
  fetchQuotations,
  fetchQuotation,
  fetchSuppliers,
  fetchSupplier,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  setSupplierStatus,
  normalizeSupplier,
  normalizeSupplierAreas,
  fetchPurchases,
  fetchPurchase,
  updatePurchaseStatus,
  cancelPurchase,
  scanPurchaseArrival,
  downloadPurchaseArrivalDocument,
} from './services/quotations';
export {
  quotationKeys,
  supplierKeys,
  purchaseKeys,
  useCotizaciones,
  useCotizacion,
  useSuppliers,
  useSupplier,
  useCreateSupplier,
  useUpdateSupplier,
  useSetSupplierStatus,
  usePurchases,
  usePurchaseTrace,
  usePurchase,
  useUpdatePurchaseStatus,
  useCancelPurchase,
  useScanPurchaseArrival,
} from './hooks/quotations';

export {
  fetchPurchaseRequests,
  fetchPurchaseRequest,
  createPurchaseRequest,
  updatePurchaseRequest,
  approvePurchaseRequest,
  sendPurchaseRequest,
  resendPurchaseRequest,
  cancelPurchaseRequest,
  uploadPurchaseRequestQuotation,
  scanPurchaseRequestQuotation,
  scanPurchaseRequestOrder,
  deletePurchaseRequestQuotation,
  selectPurchaseRequestQuotation,
  uploadPurchaseRequestOrder,
  downloadPurchaseRequestQuotationFile,
  downloadPurchaseRequestOrderFile,
  fetchPurchaseRequestAreas,
  normalizePurchaseRequest,
} from './services/purchase-requests';
export {
  purchaseRequestKeys,
  usePurchaseRequests,
  usePurchaseRequest,
  usePurchaseRequestAreas,
  usePurchaseRequestOrderFile,
  useCreatePurchaseRequest,
  useUpdatePurchaseRequest,
  useApprovePurchaseRequest,
  useSendPurchaseRequest,
  useResendPurchaseRequest,
  useCancelPurchaseRequest,
  useUploadPurchaseRequestQuotation,
  useScanPurchaseRequestQuotation,
  useScanPurchaseRequestOrder,
  useDeletePurchaseRequestQuotation,
  useSelectPurchaseRequestQuotation,
  useUploadPurchaseRequestOrder,
} from './hooks/purchase-requests';

export {
  fetchBudgets,
  fetchBudgetSummary,
  fetchBudget,
  fetchBudgetMovements,
  fetchBudgetSpending,
  fetchBudgetMonthly,
  createBudget,
  updateBudget,
  deleteBudget,
  normalizeBudget,
} from './services/budgets';
export {
  budgetKeys,
  invalidateBudgets,
  useBudgets,
  useBudgetSummary,
  useBudget,
  useBudgetMovements,
  useBudgetSpending,
  useBudgetMonthly,
  useCreateBudget,
  useUpdateBudget,
  useDeleteBudget,
} from './hooks/budgets';

export {
  fetchInvoiceIntakes,
  fetchInvoiceIntake,
  uploadInvoiceIntake,
  confirmInvoiceIntake,
  cancelInvoiceIntake,
  downloadInvoiceIntakeFile,
  normalizeInvoiceIntake,
} from './services/invoice-intakes';
export {
  invoiceIntakeKeys,
  useInvoiceIntakes,
  useInvoiceIntake,
  useInvoiceIntakeFile,
  useUploadInvoiceIntake,
  useConfirmInvoiceIntake,
  useCancelInvoiceIntake,
} from './hooks/invoice-intakes';

export {
  fetchUsers,
  fetchUser,
  createUsuario,
  updateUsuario,
  deleteUsuario,
  setUsuarioActivo,
} from './services/users';
export {
  userKeys,
  useUsers,
  useUser,
  useCreateUsuario,
  useUpdateUsuario,
  useToggleUsuarioActivo,
  useDeleteUsuario,
} from './hooks/users';

export {
  createIncidentReport,
  fetchIncidentReports,
  fetchMyIncidentReports,
  fetchIncidentReport,
  updateIncidentReportStatus,
  downloadIncidentReportPdf,
  downloadIncidentReportSignature,
  downloadIncidentReportPhoto,
  normalizeIncidentReport,
} from './services/incident-reports';
export {
  incidentKeys,
  useIncidentReports,
  useMyIncidentReports,
  useIncidentReport,
  useCreateIncidentReport,
  useUpdateIncidentReportStatus,
} from './hooks/incident-reports';

export {
  fetchEquipmentSpecs,
  updateEquipmentSpecs,
  fetchEquipmentTechnicalSheet,
  fetchEquipmentReports,
  downloadEquipmentReports,
  fetchEquipos,
  fetchEquipo,
  productEstadoForEquipmentStatus,
} from './services/equipments';
export {
  equipmentKeys,
  useEquipos,
  useEquipo,
  useEquipmentSpecs,
  useUpdateEquipmentSpecs,
  useEquipmentTechnicalSheet,
  useEquipmentReports,
  useDownloadTechnicalSheet,
  useDownloadEquipmentReports,
} from './hooks/equipments';

export {
  executeGraphQL,
  graphQLErrorMessage,
  fetchExecutiveKpis,
  fetchCustomMetric,
  buildMetricInput,
} from './services/metrics';
export {
  metricKeys,
  useExecutiveKpis as useApiClientExecutiveKpis,
  useCustomMetric as useApiClientCustomMetric,
} from './hooks/metrics';

export { createSgiaQueryClient } from './query-client';

export * as authApi from './services/auth';
export * as devicesApi from './services/devices';
export * as productsApi from './services/products';
export * as loansApi from './services/loans';
export * as quotationsApi from './services/quotations';
export * as usersApi from './services/users';
export * as equipmentsApi from './services/equipments';
export * as metricsApi from './services/metrics';

export * from './services/units';
export * from './hooks/units';
export { useUpdateProductCondition } from './hooks/products';
export { updateProductCondition } from './services/products';
export * from './services/categories';
export * from './hooks/categories';
export * from './services/oracle-categories';
export * from './hooks/oracle-categories';

// Estudiantes (REQ-20)
export {
  fetchStudents,
  fetchStudentByRut,
  fetchStudent,
  createStudent,
  updateStudent,
  updateStudentStatus,
  fetchStudentLoans,
  normalizeStudent,
} from './services/students';
export {
  studentKeys,
  useStudents,
  useStudent,
  useStudentByRut,
  useStudentLoans,
  useCreateStudent,
  useUpdateStudent,
  useUpdateStudentStatus,
} from './hooks/students';

// Mantenciones (REQ-18) y documentos de mantenimiento (REQ-19)
export {
  fetchMaintenanceRecords,
  fetchMaintenanceSummary,
  fetchMaintenanceRecord,
  fetchUnitMaintenanceRecords,
  createMaintenanceRecord,
  createHistoricalMaintenanceRecord,
  updateMaintenanceRecord,
  finishMaintenanceRecord,
  cancelMaintenanceRecord,
  fetchUnitMaintenanceDocuments,
  uploadMaintenanceDocument,
  downloadMaintenanceDocumentFile,
  deleteMaintenanceDocument,
  normalizeMaintenanceRecord,
  normalizeMaintenanceDocument,
} from './services/maintenance';
export {
  maintenanceKeys,
  useMaintenanceRecords,
  useMaintenanceSummary,
  useMaintenanceRecord,
  useUnitMaintenanceRecords,
  useActiveMaintenance,
  useCreateMaintenanceRecord,
  useCreateHistoricalMaintenanceRecord,
  useUpdateMaintenanceRecord,
  useFinishMaintenanceRecord,
  useCancelMaintenanceRecord,
  useUnitMaintenanceDocuments,
  useUploadMaintenanceDocument,
  useDeleteMaintenanceDocument,
  useDownloadMaintenanceDocument,
} from './hooks/maintenance';

// Dashboard personalizado (REQ-15)
export {
  fetchChartTemplates,
  fetchMyCharts,
  fetchMyChart,
  createMyChart,
  updateMyChart,
  updateMyChartPositions,
  deleteMyChart,
  fetchMyDashboardTemplates,
  createMyDashboardTemplate,
  updateMyDashboardTemplate,
  deleteMyDashboardTemplate,
  normalizeDashboardTemplate,
  normalizeChartTemplate,
  normalizeUserChart,
  normalizeMetricInput,
} from './services/dashboard-charts';
export {
  chartKeys,
  useChartTemplates,
  useMyCharts,
  useCreateMyChart,
  useUpdateMyChart,
  useUpdateMyChartPositions,
  useDeleteMyChart,
  useMyDashboardTemplates,
  useCreateMyDashboardTemplate,
  useUpdateMyDashboardTemplate,
  useDeleteMyDashboardTemplate,
} from './hooks/dashboard-charts';

// Administración: pañoles, roles y auditoría (REQ-NF-01)
export {
  fetchStorerooms,
  fetchStoreroom,
  createStoreroom,
  updateStoreroom,
  deleteStoreroom,
  fetchRoles,
  fetchAuditLogs,
  normalizeStoreroom,
} from './services/storerooms';
export {
  storeroomKeys,
  roleKeys,
  auditKeys,
  useStorerooms,
  useStoreroom,
  useCreateStoreroom,
  useUpdateStoreroom,
  useDeleteStoreroom,
  useRoles,
  useAuditLogs,
} from './hooks/storerooms';

export {
  fetchLoginActivity,
  fetchFailedLogins,
  fetchActiveSessions,
  revokeSession,
  fetchSystemHealth,
} from './services/monitoring';
export {
  monitoringKeys,
  useLoginActivity,
  useFailedLogins,
  useActiveSessions,
  useRevokeSession,
  useSystemHealth,
} from './hooks/monitoring';

export { previewProductImport, importProducts } from './services/product-import';
export { usePreviewProductImport, useImportProducts } from './hooks/product-import';

export { useSaveCategory } from './hooks/categories';
export { useCreateCareer } from './hooks/units';
export { useUpdateCareer } from './hooks/units';

export { useSystemSettings, useSaveSystemSettings } from './hooks/settings';

export { useProductPhoto, useUploadProductPhoto, useLeastDemandedProducts } from './hooks/product-extras';
export type { DemandRow } from './hooks/product-extras';
