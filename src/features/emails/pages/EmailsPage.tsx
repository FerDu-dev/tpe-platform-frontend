import React, { useState } from 'react';
import { Button, Typography } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { EmailTemplate } from '../../../services/emailsService';
import EmailTemplateDrawer from '../components/EmailTemplateDrawer';
import { EmailKanbanBoard } from '../components/EmailKanbanBoard';

const { Title, Text } = Typography;

const EmailsPage: React.FC = () => {
    const [drawerVisible, setDrawerVisible] = useState(false);
    const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null);

    const openDrawer = (record?: EmailTemplate) => {
        setEditingTemplate(record || null);
        setDrawerVisible(true);
    };

    return (
        <div style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                    <Title level={2} style={{ margin: 0, color: '#10255a' }}>Gestor de Correos</Title>
                    <Text type="secondary" style={{ fontSize: '16px' }}>
                        Arrastra las plantillas a las fases correspondientes para programar su envío.
                    </Text>
                </div>
                <Button 
                    type="primary" 
                    icon={<PlusOutlined />} 
                    onClick={() => openDrawer()}
                    size="large"
                >
                    Nueva Plantilla
                </Button>
            </div>

            <EmailKanbanBoard 
                onEditTemplate={(template) => openDrawer(template)}
            />

            <EmailTemplateDrawer
                visible={drawerVisible}
                onClose={() => setDrawerVisible(false)}
                template={editingTemplate}
                onSuccess={() => {
                    // Quick reload of the page to refresh Kanban data
                    window.location.reload();
                }}
            />
        </div>
    );
};

export default EmailsPage;
