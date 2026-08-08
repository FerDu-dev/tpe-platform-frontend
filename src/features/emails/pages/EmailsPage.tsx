import React, { useEffect, useState } from 'react';
import { Table, Button, Space, Popconfirm, message, Typography, Card } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SettingOutlined } from '@ant-design/icons';
import { emailsService, EmailTemplate } from '../../../services/emailsService';
import EmailTemplateDrawer from '../components/EmailTemplateDrawer';
import StageMappingsModal from '../components/StageMappingsModal';

const { Title } = Typography;

const EmailsPage: React.FC = () => {
    const [templates, setTemplates] = useState<EmailTemplate[]>([]);
    const [loading, setLoading] = useState(false);
    
    const [drawerVisible, setDrawerVisible] = useState(false);
    const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null);

    const [mappingsModalVisible, setMappingsModalVisible] = useState(false);

    useEffect(() => {
        fetchTemplates();
    }, []);

    const fetchTemplates = async () => {
        setLoading(true);
        try {
            const data = await emailsService.getAllTemplates();
            setTemplates(data);
        } catch (error: any) {
            message.error(error.response?.data?.message || 'Error al cargar plantillas');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: number) => {
        try {
            await emailsService.deleteTemplate(id);
            message.success('Plantilla eliminada exitosamente');
            fetchTemplates();
        } catch (error: any) {
            message.error(error.response?.data?.message || 'Error al eliminar plantilla');
        }
    };

    const openDrawer = (record?: EmailTemplate) => {
        setEditingTemplate(record || null);
        setDrawerVisible(true);
    };

    const columns = [
        {
            title: 'Nombre Interno',
            dataIndex: 'name',
            key: 'name',
            render: (text: string) => <strong>{text}</strong>
        },
        {
            title: 'Asunto del Correo',
            dataIndex: 'subject',
            key: 'subject',
        },
        {
            title: 'Última Modificación',
            dataIndex: 'updatedAt',
            key: 'updatedAt',
            render: (date: string) => new Date(date).toLocaleString(),
        },
        {
            title: 'Acciones',
            key: 'actions',
            render: (_: any, record: EmailTemplate) => (
                <Space size="middle">
                    <Button 
                        icon={<EditOutlined />} 
                        onClick={() => openDrawer(record)}
                        type="default"
                    >
                        Editar
                    </Button>
                    <Popconfirm
                        title="¿Estás seguro de eliminar esta plantilla?"
                        onConfirm={() => handleDelete(record.id)}
                        okText="Sí"
                        cancelText="No"
                    >
                        <Button icon={<DeleteOutlined />} danger>
                            Eliminar
                        </Button>
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <div style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                <Title level={2} style={{ margin: 0 }}>Plantillas de Correo</Title>
                <Space>
                    <Button 
                        type="default" 
                        icon={<SettingOutlined />} 
                        onClick={() => setMappingsModalVisible(true)}
                    >
                        Configurar Fases (Stages)
                    </Button>
                    <Button 
                        type="primary" 
                        icon={<PlusOutlined />} 
                        onClick={() => openDrawer()}
                    >
                        Nueva Plantilla
                    </Button>
                </Space>
            </div>

            <Card>
                <Table 
                    columns={columns} 
                    dataSource={templates} 
                    rowKey="id" 
                    loading={loading}
                    pagination={{ pageSize: 10 }}
                />
            </Card>

            <EmailTemplateDrawer 
                visible={drawerVisible}
                onClose={() => setDrawerVisible(false)}
                onSuccess={() => {
                    setDrawerVisible(false);
                    fetchTemplates();
                }}
                template={editingTemplate}
            />

            <StageMappingsModal 
                visible={mappingsModalVisible}
                onClose={() => setMappingsModalVisible(false)}
                templates={templates}
            />
        </div>
    );
};

export default EmailsPage;
