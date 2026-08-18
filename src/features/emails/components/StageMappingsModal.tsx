import React, { useEffect, useState } from 'react';
import { Modal, Table, Button, Select, InputNumber, Space, message, Typography } from 'antd';
import { emailsService, EmailTemplate, StageEmail } from '../../../services/emailsService';
import { DeleteOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;

interface StageMappingsModalProps {
    visible: boolean;
    onClose: () => void;
    templates: EmailTemplate[];
}

const STAGES = [
    { id: 2, name: 'Fase 2: Solicitar Video / Documentos' },
    { id: 3, name: 'Fase 3: Pruebas Psicotécnicas' },
    { id: 4, name: 'Fase 4: Entrevista' },
];

const StageMappingsModal: React.FC<StageMappingsModalProps> = ({ visible, onClose, templates }) => {
    const [selectedStage, setSelectedStage] = useState<number>(2);
    const [stageEmails, setStageEmails] = useState<StageEmail[]>([]);
    const [loading, setLoading] = useState(false);

    // Form fields for assigning new template
    const [newTemplateId, setNewTemplateId] = useState<number | null>(null);
    const [newDelay, setNewDelay] = useState<number>(0);

    useEffect(() => {
        if (visible) {
            fetchStageEmails(selectedStage);
        }
    }, [visible, selectedStage]);

    const fetchStageEmails = async (stageId: number) => {
        setLoading(true);
        try {
            const data = await emailsService.getEmailsForStage(stageId);
            setStageEmails(data);
        } catch (error) {
            message.error('Error al cargar la configuración de la fase');
        } finally {
            setLoading(false);
        }
    };

    const handleAssign = async () => {
        if (!newTemplateId) {
            message.warning('Por favor selecciona una plantilla');
            return;
        }

        setLoading(true);
        try {
            await emailsService.assignEmailToStage(selectedStage, {
                emailTemplateId: newTemplateId,
                delayMinutes: newDelay
            });
            message.success('Plantilla asignada a la fase exitosamente');
            setNewTemplateId(null);
            setNewDelay(0);
            fetchStageEmails(selectedStage);
        } catch (error: any) {
            message.error(error.response?.data?.message || 'Error al asignar la plantilla');
        } finally {
            setLoading(false);
        }
    };

    const handleRemove = async (id: number) => {
        try {
            await emailsService.removeEmailFromStage(id);
            message.success('Plantilla removida de la fase');
            fetchStageEmails(selectedStage);
        } catch (error) {
            message.error('Error al remover la plantilla');
        }
    };

    const handleUpdateDelay = async (id: number, delayMinutes: number) => {
        try {
            await emailsService.updateStageEmail(id, { delayMinutes });
            message.success('Retraso actualizado');
            fetchStageEmails(selectedStage);
        } catch (error) {
            message.error('Error al actualizar');
        }
    };

    const columns = [
        {
            title: 'Plantilla Asignada',
            dataIndex: ['emailTemplate', 'name'],
            key: 'name',
            render: (_: any, record: StageEmail) => (
                <div>
                    <strong>{record.emailTemplate?.name}</strong>
                    <br />
                    <Text type="secondary">{record.emailTemplate?.subject}</Text>
                </div>
            )
        },
        {
            title: 'Retraso (Horas)',
            dataIndex: 'delayMinutes',
            key: 'delayMinutes',
            render: (delay: number, record: StageEmail) => (
                <InputNumber 
                    min={0} 
                    value={delay} 
                    onChange={(val) => handleUpdateDelay(record.id, val || 0)} 
                />
            )
        },
        {
            title: 'Acción',
            key: 'action',
            render: (_: any, record: StageEmail) => (
                <Button 
                    type="text" 
                    danger 
                    icon={<DeleteOutlined />} 
                    onClick={() => handleRemove(record.id)}
                />
            )
        }
    ];

    return (
        <Modal
            title="Configurar Correos por Fase"
            open={visible}
            onCancel={onClose}
            footer={<Button onClick={onClose} type="primary">Cerrar</Button>}
            width={700}
        >
            <div style={{ marginBottom: 20 }}>
                <Text strong>Selecciona la Fase a configurar: </Text>
                <Select
                    value={selectedStage}
                    onChange={(val) => setSelectedStage(val)}
                    style={{ width: 300, marginLeft: 10 }}
                    options={STAGES.map(s => ({ label: s.name, value: s.id }))}
                />
            </div>

            <Table 
                dataSource={stageEmails} 
                columns={columns} 
                rowKey="id" 
                loading={loading}
                pagination={false}
                style={{ marginBottom: 20 }}
            />

            <div style={{ padding: '16px', background: '#f5f5f5', borderRadius: '8px' }}>
                <Title level={5} style={{ marginTop: 0 }}>Añadir nuevo correo a esta fase</Title>
                <Space align="end">
                    <div>
                        <Text>Plantilla</Text>
                        <br />
                        <Select
                            placeholder="Seleccionar plantilla..."
                            style={{ width: 250 }}
                            value={newTemplateId}
                            onChange={(val) => setNewTemplateId(val)}
                            options={templates.map(t => ({ label: t.name, value: t.id }))}
                        />
                    </div>
                    <div>
                        <Text>Retraso (Hrs)</Text>
                        <br />
                        <InputNumber min={0} value={newDelay} onChange={(val) => setNewDelay(val || 0)} />
                    </div>
                    <Button type="primary" onClick={handleAssign} loading={loading}>
                        Asignar
                    </Button>
                </Space>
            </div>
        </Modal>
    );
};

export default StageMappingsModal;
