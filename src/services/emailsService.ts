import { api } from './api';

export interface EmailTemplate {
    id: number;
    code: string | null;
    isActive: boolean;
    delayMinutes: number;
    name: string;
    subject: string;
    htmlContent: string;
    createdAt: string;
    updatedAt: string;
}

export interface StageEmail {
    id: number;
    stageId: number;
    emailTemplateId: number;
    order: number;
    delayMinutes: number;
    emailTemplate?: EmailTemplate;
}

export const emailsService = {
    // --- Email Templates ---
    getAllTemplates: async (): Promise<EmailTemplate[]> => {
        const response = await api.get('/emails/templates');
        return response.data;
    },

    getTemplateById: async (id: number): Promise<EmailTemplate> => {
        const response = await api.get(`/emails/templates/${id}`);
        return response.data;
    },

    createTemplate: async (data: Partial<EmailTemplate>): Promise<EmailTemplate> => {
        const response = await api.post('/emails/templates', data);
        return response.data;
    },

    updateTemplate: async (id: number, data: Partial<EmailTemplate>): Promise<EmailTemplate> => {
        const response = await api.put(`/emails/templates/${id}`, data);
        return response.data;
    },

    deleteTemplate: async (id: number): Promise<void> => {
        await api.delete(`/emails/templates/${id}`);
    },

    // --- Stage Emails ---
    getEmailsForStage: async (stageId: number): Promise<StageEmail[]> => {
        const response = await api.get(`/emails/stages/${stageId}`);
        return response.data;
    },

    assignEmailToStage: async (stageId: number, data: { emailTemplateId: number; delayMinutes?: number; order?: number }): Promise<StageEmail> => {
        const response = await api.post(`/emails/stages/${stageId}`, data);
        return response.data;
    },

    updateStageEmail: async (id: number, data: { delayMinutes?: number; order?: number }): Promise<StageEmail> => {
        const response = await api.put(`/emails/stage-mappings/${id}`, data);
        return response.data;
    },

    removeEmailFromStage: async (id: number): Promise<void> => {
        await api.delete(`/emails/stage-mappings/${id}`);
    }
};
