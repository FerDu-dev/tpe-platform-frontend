import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Typography, Spin, Button, Modal, Tag, message } from 'antd';
import { EyeOutlined } from '@ant-design/icons';
import { api } from '../../../services/api';

const { Title, Text } = Typography;

interface EmailCatalogItem {
    id: number;
    name: string;
    stage: number;
    html: string;
}

const EmailsCatalogPage: React.FC = () => {
    const [emails, setEmails] = useState<EmailCatalogItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [previewEmail, setPreviewEmail] = useState<EmailCatalogItem | null>(null);

    useEffect(() => {
        fetchCatalog();
    }, []);

    const fetchCatalog = async () => {
        try {
            const response = await api.get('/mail/catalog');
            setEmails(response.data);
        } catch (error) {
            message.error('Error al cargar las plantillas de correos');
        } finally {
            setLoading(false);
        }
    };

    // Group emails by stage
    const groupedEmails = emails.reduce((acc, email) => {
        const stageName = email.stage === 0 ? 'Otros Correos (Generales)' : `Fase ${email.stage}`;
        if (!acc[stageName]) acc[stageName] = [];
        acc[stageName].push(email);
        return acc;
    }, {} as Record<string, EmailCatalogItem[]>);

    return (
        <div style={{ padding: '24px' }}>
            <Title level={2} style={{ marginBottom: '8px', color: '#10255a' }}>Plantillas de Correos</Title>
            <Text type="secondary" style={{ display: 'block', marginBottom: '32px', fontSize: '16px' }}>
                Vista previa de todas las plantillas de correo electrónico que se envían actualmente a los candidatos.
            </Text>

            {loading ? (
                <div style={{ textAlign: 'center', padding: '50px' }}>
                    <Spin size="large" />
                </div>
            ) : (
                Object.entries(groupedEmails).map(([stageName, stageEmails]) => (
                    <div key={stageName} style={{ marginBottom: '40px' }}>
                        <Title level={4} style={{ borderBottom: '2px solid #eef1f7', paddingBottom: '8px' }}>
                            <Tag color={stageName.includes('Generales') ? 'default' : 'blue'}>
                                {stageName}
                            </Tag>
                        </Title>

                        <Row gutter={[16, 16]} style={{ marginTop: '16px' }}>
                            {stageEmails.map(email => (
                                <Col xs={24} sm={12} md={8} lg={6} key={email.id}>
                                    <Card
                                        hoverable
                                        style={{ height: '100%', borderRadius: '12px', borderColor: '#eef1f7' }}
                                        actions={[
                                            <Button
                                                type="link"
                                                icon={<EyeOutlined />}
                                                onClick={() => setPreviewEmail(email)}
                                            >
                                                Vista Previa
                                            </Button>
                                        ]}
                                    >
                                        <Card.Meta
                                            title={email.name}
                                            description={`Plantilla para: ${stageName}`}
                                        />
                                    </Card>
                                </Col>
                            ))}
                        </Row>
                    </div>
                ))
            )}

            <Modal
                title={`Vista Previa: ${previewEmail?.name}`}
                open={!!previewEmail}
                onCancel={() => setPreviewEmail(null)}
                footer={[
                    <Button key="close" type="primary" onClick={() => setPreviewEmail(null)}>
                        Cerrar
                    </Button>
                ]}
                width={800}
                bodyStyle={{ padding: 0 }}
                centered
            >
                <div style={{ height: '70vh', backgroundColor: '#f0f2f5', padding: '20px', overflow: 'hidden' }}>
                    {/* The iframe isolates the HTML/CSS so it renders exactly as in an email client */}
                    <iframe
                        title="Email Preview"
                        srcDoc={previewEmail?.html}
                        style={{
                            width: '100%',
                            height: '100%',
                            border: 'none',
                            backgroundColor: 'white',
                            borderRadius: '8px',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                        }}
                    />
                </div>
            </Modal>
        </div>
    );
};

export default EmailsCatalogPage;
