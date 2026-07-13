import { api } from './api';

export interface FunnelMetrics {
  stageId: number;
  name: string;
  count: number;
}

export interface RejectionMetrics {
  rejectionReason: string;
  count: number;
}

export interface ExecutiveKpis {
  totalVacancies: number;
  totalFilled: number;
  totalApplications: number;
  effectiveness: number;
  avgTimeToHireDays: number;
  funnel: {
    stageId: number;
    name: string;
    count: number;
  }[];
  rejections: RejectionMetrics[];
  totalActiveApps: number;
  totalHired: number;
  totalRejected: number;
  totalIneligible: number;
}

export interface ReportFilters {
  startDate?: string;
  endDate?: string;
  countryId?: string | number;
  companyId?: string | number;
  type?: 'sales' | 'administrative';
}

export const reportsService = {
  getExecutiveKpis: async (filters?: ReportFilters): Promise<ExecutiveKpis> => {
    const endpoint = filters?.type === 'administrative' ? '/administrative-reports/executive-kpis' : '/sales-reports/executive-kpis';
    const response = await api.get(endpoint, { params: filters });
    return response.data;
  },

  getRecruiterFunnel: async (filters?: ReportFilters): Promise<any[]> => {
    const endpoint = filters?.type === 'administrative' ? '/administrative-reports/recruiter-funnel' : '/sales-reports/recruiter-funnel';
    const response = await api.get(endpoint, { params: filters });
    return response.data;
  }
};
