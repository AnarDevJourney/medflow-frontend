import { api } from "@lib/api/client";

export type LabPriority = "ROUTINE" | "URGENT";
export type LabOrderStatus = "ORDERED" | "SAMPLE_COLLECTED" | "COMPLETED" | "CANCELLED";

export interface LabParameter {
  code: string;
  nameEn: string;
  nameAz: string | null;
  nameRu: string | null;
  unit: string | null;
  // null = no limit on that side
  refLow: number | null;
  refHigh: number | null;
  decimals: number;
}

// A test the clinic runs; no parameters = reported as text (urinalysis)
export interface LabTest {
  code: string;
  name: string;
  nameAz: string | null;
  nameRu: string | null;
  category: string;
  sampleType: string;
  turnaroundHours: number;
  parameters: LabParameter[];
}

// A measured value, with the range it was judged against
export interface LabResult {
  parameterCode: string;
  nameEn: string;
  nameAz: string | null;
  nameRu: string | null;
  value: number;
  unit: string | null;
  refLow: number | null;
  refHigh: number | null;
  decimals: number;
  flag: "LOW" | "HIGH" | null;
}

export interface LabOrder {
  id: string;
  encounterId: string;
  patientId: string;
  patientName: string;
  patientMrn: string;
  departmentId: string;
  orderedBy: string;
  orderedByName: string;
  testCode: string;
  testName: string;
  testNameAz: string | null;
  testNameRu: string | null;
  sampleType: string | null;
  priority: LabPriority;
  status: LabOrderStatus;
  clinicalNotes: string | null;
  sampleCollectedAt: string | null;
  sampleCollectedByName: string | null;
  resultSummary: string | null;
  // file-service id of the analyser report (PDF / image)
  resultFileId: string | null;
  isAbnormal: boolean | null;
  completedAt: string | null;
  completedByName: string | null;
  cancelledAt: string | null;
  cancelledByName: string | null;
  createdAt: string;
  results: LabResult[];
}

export interface LabQueue {
  ordered: LabOrder[];
  collected: LabOrder[];
  completedToday: LabOrder[];
}

export interface LabResultInput {
  values?: { parameterCode: string; value: number }[];
  resultSummary?: string | null;
  isAbnormal?: boolean;
  resultFileId?: string;
}

export async function listLabTests(): Promise<LabTest[]> {
  const { data } = await api.get<LabTest[]>("/lab-tests");
  return data;
}

// Waiting for a sample / for a result (URGENT first, oldest first) and
// finished today; without a department: all of them
export async function getLabQueue(departmentId?: string): Promise<LabQueue> {
  const { data } = await api.get<LabQueue>("/lab-orders/queue", {
    params: departmentId ? { departmentId } : {},
  });
  return data;
}

export async function collectSample(id: string): Promise<LabOrder> {
  const { data } = await api.patch<LabOrder>(`/lab-orders/${id}/collect`);
  return data;
}

export async function enterResult(id: string, body: LabResultInput): Promise<LabOrder> {
  const { data } = await api.patch<LabOrder>(`/lab-orders/${id}/result`, body);
  return data;
}

// Attach / replace / remove (null) the report of a COMPLETED order
export async function setResultFile(
  id: string,
  resultFileId: string | null,
): Promise<LabOrder> {
  const { data } = await api.patch<LabOrder>(`/lab-orders/${id}/result-file`, {
    resultFileId,
  });
  return data;
}

// The ordering doctor, while ORDERED and the visit is open
export async function cancelLabOrder(id: string): Promise<LabOrder> {
  const { data } = await api.patch<LabOrder>(`/lab-orders/${id}/cancel`);
  return data;
}
