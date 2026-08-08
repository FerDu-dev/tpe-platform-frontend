import React, { useEffect, useState } from 'react';
import { Drawer, Form, Input, Button, message, Space, Tabs } from 'antd';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { emailsService, EmailTemplate } from '../../../services/emailsService';

interface EmailTemplateDrawerProps {
    visible: boolean;
    onClose: () => void;
    onSuccess: () => void;
    template: EmailTemplate | null;
}

const EmailTemplateDrawer: React.FC<EmailTemplateDrawerProps> = ({ visible, onClose, onSuccess, template }) => {
    const [form] = Form.useForm();
    const [loading, setLoading] = useState(false);
    const [htmlContent, setHtmlContent] = useState('');

    useEffect(() => {
        if (visible) {
            if (template) {
                form.setFieldsValue({
                    name: template.name,
                    subject: template.subject,
                });
                setHtmlContent(template.htmlContent || '');
            } else {
                form.resetFields();
                setHtmlContent('');
            }
        }
    }, [visible, template, form]);

    const handleSave = async () => {
        try {
            const values = await form.validateFields();
            if (!htmlContent.trim()) {
                message.error('El contenido HTML no puede estar vacío');
                return;
            }

            setLoading(true);
            const data = {
                name: values.name,
                subject: values.subject,
                htmlContent,
            };

            if (template) {
                await emailsService.updateTemplate(template.id, data);
                message.success('Plantilla actualizada exitosamente');
            } else {
                await emailsService.createTemplate(data);
                message.success('Plantilla creada exitosamente');
            }
            onSuccess();
        } catch (error: any) {
            if (error.errorFields) return; // Validation error
            message.error(error.response?.data?.message || 'Error al guardar la plantilla');
        } finally {
            setLoading(false);
        }
    };

    const modules = {
        toolbar: [
            [{ 'header': [1, 2, 3, false] }],
            ['bold', 'italic', 'underline', 'strike', 'blockquote'],
            [{'list': 'ordered'}, {'list': 'bullet'}, {'indent': '-1'}, {'indent': '+1'}],
            ['link', 'image'],
            ['clean'],
            [{ 'color': [] }, { 'background': [] }],
            [{ 'align': [] }]
        ],
    };

    return (
        <Drawer
            title={template ? 'Editar Plantilla' : 'Nueva Plantilla'}
            width={800}
            onClose={onClose}
            open={visible}
            extra={
                <Space>
                    <Button onClick={onClose}>Cancelar</Button>
                    <Button type="primary" onClick={handleSave} loading={loading}>
                        Guardar
                    </Button>
                </Space>
            }
        >
            <Form form={form} layout="vertical">
                <Form.Item
                    name="name"
                    label="Nombre Interno (ej. sendVideoRequestEmail)"
                    rules={[{ required: true, message: 'Ingrese un nombre interno' }]}
                >
                    <Input placeholder="Identificador único para el sistema" disabled={!!template} />
                </Form.Item>

                <Form.Item
                    name="subject"
                    label="Asunto del Correo"
                    rules={[{ required: true, message: 'Ingrese el asunto' }]}
                >
                    <Input placeholder="Ej. ¡Avanzaste a la siguiente fase!" />
                </Form.Item>

                <Tabs defaultActiveKey="visual" items={[
                    {
                        key: 'visual',
                        label: 'Editor Visual (WYSIWYG)',
                        children: (
                            <div style={{ height: '400px', marginBottom: '40px' }}>
                                <ReactQuill 
                                    theme="snow" 
                                    value={htmlContent} 
                                    onChange={setHtmlContent} 
                                    modules={modules}
                                    style={{ height: '350px' }}
                                />
                            </div>
                        )
                    },
                    {
                        key: 'html',
                        label: 'Código HTML Avanzado',
                        children: (
                            <Input.TextArea 
                                value={htmlContent}
                                onChange={(e) => setHtmlContent(e.target.value)}
                                rows={20}
                                style={{ fontFamily: 'monospace' }}
                            />
                        )
                    }
                ]} />
            </Form>
        </Drawer>
    );
};

export default EmailTemplateDrawer;
