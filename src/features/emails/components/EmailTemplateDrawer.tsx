import React, { useEffect, useState } from 'react';
import { Drawer, Form, Input, Button, message, Space, Tabs, Switch, Tooltip, InputNumber } from 'antd';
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
    const nameValue = Form.useWatch('name', form);

    useEffect(() => {
        // Only auto-generate if it's a new template (doesn't have a code initially)
        if (template?.code) return; 
        
        if (!nameValue) {
            form.setFieldsValue({ code: '' });
            return;
        }

        const delayDebounceFn = setTimeout(async () => {
            try {
                // Translate using free API MyMemory
                const response = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(nameValue)}&langpair=es|en`);
                const data = await response.json();
                let translated = data.responseData?.translatedText || nameValue;
                
                // Slugify the translated text
                const generatedCode = translated
                    .toLowerCase()
                    .trim()
                    .replace(/[^a-z0-9\s-]/g, '')
                    .replace(/\s+/g, '-');
                    
                form.setFieldsValue({ code: generatedCode });
            } catch (error) {
                // Fallback to spanish slug if API fails
                const generatedCode = nameValue
                    .toLowerCase()
                    .trim()
                    .replace(/[^a-z0-9\s-]/g, '')
                    .replace(/\s+/g, '-');
                form.setFieldsValue({ code: generatedCode });
            }
        }, 1000);

        return () => clearTimeout(delayDebounceFn);
    }, [nameValue, template, form]);

    useEffect(() => {
        if (visible) {
            if (template) {
                form.setFieldsValue({
                    name: template.name,
                    subject: template.subject,
                    code: template.code,
                    isActive: template.isActive ?? true,
                    delayMinutes: template.delayMinutes ?? 0,
                });
                setHtmlContent(template.htmlContent || '');
            } else {
                form.resetFields();
                form.setFieldsValue({ isActive: true, delayMinutes: 0 });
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
                code: values.code || null,
                isActive: values.isActive,
                delayMinutes: values.delayMinutes || 0,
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
                    label="Título de la Plantilla (Editable)"
                    rules={[{ required: true, message: 'Ingrese un título' }]}
                >
                    <Input placeholder="Ej. Bienvenida al Proceso de Captación" />
                </Form.Item>

                <Form.Item
                    name="code"
                    label={
                        <span>
                            Código del Sistema <Tooltip title="Identificador usado por el sistema para enviar correos automáticos. No se debe cambiar si ya tiene uno asignado.">(?)</Tooltip>
                        </span>
                    }
                >
                    <Input placeholder="codigo de plantilla" disabled={true} />
                </Form.Item>

                <Form.Item
                    name="isActive"
                    label="Estado de la Plantilla"
                    valuePropName="checked"
                >
                    <Switch checkedChildren="Activa" unCheckedChildren="Inactiva" />
                </Form.Item>

                <Form.Item
                    name="delayMinutes"
                    label="Retraso de envío predeterminado (Minutos)"
                    rules={[{ required: true, message: 'Ingrese un valor (puede ser 0)' }]}
                >
                    <InputNumber min={0} style={{ width: '100%' }} />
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
