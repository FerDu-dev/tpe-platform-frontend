import React, { useState, useEffect } from 'react';
import { Card, Typography, Spin, message, Button, Modal, Tag, Popconfirm } from 'antd';
import { api } from '../../../services/api';
import { EyeOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent,
    DragStartEvent,
    DragOverlay
} from '@dnd-kit/core';
import {
    SortableContext,
    verticalListSortingStrategy,
    useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import { emailsService, EmailTemplate, StageEmail } from '../../../services/emailsService';

const { Title } = Typography;

const formatDelay = (minutes: number) => {
    if (minutes === 0) return 'Inmediato';
    if (minutes % (24 * 60) === 0) return `${minutes / (24 * 60)}d`;
    if (minutes % 60 === 0) return `${minutes / 60}h`;
    return `${minutes}m`;
};

// --- Sortable Item Component ---
interface SortableEmailCardProps {
    id: string; // The dnd-kit id (can be templateId or stageEmailId)
    emailTemplate: EmailTemplate;
    stageEmail?: StageEmail; // If it's assigned to a stage
    onPreview: (template: EmailTemplate) => void;
    onEdit: (template: EmailTemplate) => void;
    onDelete: (template: EmailTemplate) => void;
}

const SortableEmailCard = ({ id, emailTemplate, stageEmail, onPreview, onEdit, onDelete }: SortableEmailCardProps) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
    } = useSortable({ id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        marginBottom: '12px',
        zIndex: transform ? 10 : 1, // Elevate when dragging
    };

    return (
        <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
            <Card
                hoverable
                size="small"
                style={{ cursor: 'grab', borderRadius: '8px', border: '1px solid #eef1f7' }}
                actions={[
                    <Button key="preview" type="text" icon={<EyeOutlined />} onClick={() => onPreview(emailTemplate)} />,
                    <Button key="edit" type="text" icon={<EditOutlined />} onClick={() => onEdit(emailTemplate)} />,
                    <Popconfirm
                        title="¿Eliminar plantilla?"
                        description="Esta acción no se puede deshacer."
                        onConfirm={() => onDelete(emailTemplate)}
                        okText="Sí, eliminar"
                        cancelText="Cancelar"
                        key="delete"
                    >
                        <Button type="text" danger icon={<DeleteOutlined />} />
                    </Popconfirm>
                ]}
            >
                <Card.Meta
                    title={
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <span style={{ fontSize: '14px' }}>{emailTemplate.name}</span>
                            {emailTemplate.isActive ? (
                                <Tag color="success" style={{ margin: 0, fontSize: '10px' }}>Activa</Tag>
                            ) : (
                                <Tag color="error" style={{ margin: 0, fontSize: '10px' }}>Inactiva</Tag>
                            )}
                        </div>
                    }
                    description={
                        <div>
                            <div style={{ fontSize: '12px', color: '#888', marginBottom: '4px' }}>
                                {emailTemplate.subject}
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                                {emailTemplate.code && (
                                    <Tag color="blue" style={{ margin: 0, fontSize: '10px' }}>
                                        {emailTemplate.code}
                                    </Tag>
                                )}
                                <Tag color={(emailTemplate.delayMinutes || 0) > 0 ? 'warning' : 'success'} style={{ margin: 0, fontSize: '10px' }}>
                                    {(emailTemplate.delayMinutes || 0) > 0 ? `Retraso: ${formatDelay(emailTemplate.delayMinutes || 0)}` : 'Inmediato'}
                                </Tag>
                            </div>
                        </div>
                    }
                />
            </Card>
        </div>
    );
};


// --- Droppable Column Component ---
import { useDroppable } from '@dnd-kit/core';

interface DroppableColumnProps {
    id: string;
    title: string;
    items: { id: string; template: EmailTemplate; stageEmail?: StageEmail }[];
    onPreview: (template: EmailTemplate) => void;
    onEdit: (template: EmailTemplate) => void;
    onDelete: (template: EmailTemplate) => void;
}

const DroppableColumn = ({ id, title, items, onPreview, onEdit, onDelete }: DroppableColumnProps) => {
    const { setNodeRef, isOver } = useDroppable({ id });

    return (
        <div style={{
            background: isOver ? '#e6f7ff' : '#f5f7fa',
            padding: '16px',
            borderRadius: '12px',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            border: isOver ? '2px dashed #1890ff' : '2px solid transparent',
            transition: 'all 0.3s'
        }}>
            <Title level={5} style={{ marginBottom: '16px', color: '#10255a', flexShrink: 0 }}>{title}</Title>

            <SortableContext
                id={id}
                items={items.map(item => item.id)}
                strategy={verticalListSortingStrategy}
            >
                <div ref={setNodeRef} style={{ flexGrow: 1, overflowY: 'auto', minHeight: '300px' }}>
                    {items.map(item => (
                        <SortableEmailCard
                            key={item.id}
                            id={item.id}
                            emailTemplate={item.template}
                            stageEmail={item.stageEmail}
                            onPreview={onPreview}
                            onEdit={onEdit}
                            onDelete={onDelete}
                        />
                    ))}
                    {items.length === 0 && (
                        <div style={{ textAlign: 'center', padding: '20px', color: '#bfbfbf', border: '1px dashed #d9d9d9', borderRadius: '8px' }}>
                            Arrastra aquí
                        </div>
                    )}
                </div>
            </SortableContext>
        </div>
    );
};

// --- Main Kanban Board ---
export const EmailKanbanBoard: React.FC<{ onEditTemplate: (t: EmailTemplate) => void }> = ({ onEditTemplate }) => {
    const [templates, setTemplates] = useState<EmailTemplate[]>([]);
    const [stages, setStages] = useState<{ id: number, name: string }[]>([]);
    const [stageEmails, setStageEmails] = useState<StageEmail[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeId, setActiveId] = useState<string | null>(null);
    const [activeItem, setActiveItem] = useState<{ id: string; template: EmailTemplate; stageEmail?: StageEmail } | null>(null);

    const [previewTemplate, setPreviewTemplate] = useState<EmailTemplate | null>(null);
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor)
    );

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const templatesData = await emailsService.getAllTemplates();
            const stagesResponse = await api.get('/workflows/1/stages');
            const dynamicStages = Array.isArray(stagesResponse.data) ? stagesResponse.data : [];
            setStages(dynamicStages);

            const stagesData = await Promise.all(
                dynamicStages.map((s: any) => emailsService.getEmailsForStage(s.id))
            );

            setTemplates(templatesData);
            setStageEmails(stagesData.flat());
        } catch (error) {
            message.error('Error al cargar datos del tablero');
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteTemplate = async (template: EmailTemplate) => {
        try {
            await emailsService.deleteTemplate(template.id);
            message.success('Plantilla eliminada exitosamente');
            fetchData();
        } catch (error: any) {
            message.error(error.response?.data?.message || 'Error al eliminar la plantilla');
        }
    };

    const handleDragStart = (event: DragStartEvent) => {
        const { active } = event;
        setActiveId(String(active.id));

        const allItems = [
            ...unassignedItems,
            ...stages.flatMap(stage => getStageItems(stage.id))
        ];
        const found = allItems.find(item => item.id === String(active.id));
        if (found) {
            setActiveItem(found);
        }
    };

    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event;
        setActiveId(null);
        setActiveItem(null);

        if (!over) return;

        const activeId = String(active.id);
        const overId = String(over.id);

        const sourceStage = active.data.current?.sortable?.containerId || 'unassigned';
        const destStage = over.data.current?.sortable?.containerId || (overId.startsWith('stage-') ? overId : 'unassigned');

        const isDestStageValid = destStage !== 'unassigned' && destStage.startsWith('stage-');
        const destStageId = isDestStageValid ? parseInt(destStage.replace('stage-', '')) : null;

        const templateId = parseInt(activeId.replace('tpl-', '').replace('stg-', ''));
        const existingStageEmail = stageEmails.find(se => se.id === parseInt(activeId.replace('stg-', '')));

        try {
            if (sourceStage === destStage) {
                if (!isDestStageValid) return;
                const oldIndex = active.data.current?.sortable?.index;
                const newIndex = over.data.current?.sortable?.index;

                if (oldIndex !== undefined && newIndex !== undefined && oldIndex !== newIndex) {
                    let currentItemsInStage = [...stageEmails].filter(se => se.stageId === destStageId).sort((a, b) => a.order - b.order);
                    const [movedItem] = currentItemsInStage.splice(oldIndex, 1);
                    currentItemsInStage.splice(newIndex, 0, movedItem);

                    await Promise.all(currentItemsInStage.map((item, index) => {
                        return emailsService.updateStageEmail(item.id, { order: index + 1 });
                    }));
                    fetchData();
                }
            } else {
                if (existingStageEmail) {
                    await emailsService.removeEmailFromStage(existingStageEmail.id);
                }

                if (isDestStageValid && destStageId !== null) {
                    const newIndex = over.data.current?.sortable?.index;
                    let currentItemsInStage = [...stageEmails].filter(se => se.stageId === destStageId).sort((a, b) => a.order - b.order);

                    let insertIndex = newIndex !== undefined ? newIndex : currentItemsInStage.length;

                    await emailsService.assignEmailToStage(destStageId, {
                        emailTemplateId: existingStageEmail?.emailTemplateId || templateId,
                        order: insertIndex + 1
                    });

                    const itemsToShift = currentItemsInStage.slice(insertIndex);
                    if (itemsToShift.length > 0) {
                        await Promise.all(itemsToShift.map((item, i) => {
                            return emailsService.updateStageEmail(item.id, { order: insertIndex + 2 + i });
                        }));
                    }
                    message.success('Correo asignado a la fase');
                } else {
                    message.success('Correo removido de la fase');
                }
                fetchData();
            }
        } catch (error) {
            message.error('Error al mover o reordenar el correo');
        }
    };

    const assignedTemplateIds = stageEmails.map(se => se.emailTemplateId);
    const unassignedItems = templates
        .filter(t => !assignedTemplateIds.includes(t.id))
        .map(t => ({ id: `tpl-${t.id}`, template: t }));

    const getStageItems = (stageId: number) => {
        return stageEmails
            .filter(se => se.stageId === stageId)
            .sort((a, b) => a.order - b.order)
            .map(se => ({
                id: `stg-${se.id}`,
                template: templates.find(t => t.id === se.emailTemplateId) as EmailTemplate,
                stageEmail: se
            }))
            .filter(item => item.template);
    };

    if (loading) {
        return <div style={{ textAlign: 'center', padding: '50px' }}><Spin size="large" /></div>;
    }

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
        >
            <div style={{ display: 'flex', flexWrap: 'nowrap', overflowX: 'auto', paddingBottom: '20px', gap: '24px', height: 'calc(100vh - 180px)' }}>

                <div style={{ minWidth: '320px', maxWidth: '320px' }}>
                    <DroppableColumn
                        id="unassigned"
                        title="Plantillas Disponibles"
                        items={unassignedItems}
                        onPreview={setPreviewTemplate}
                        onEdit={onEditTemplate}
                        onDelete={handleDeleteTemplate}
                    />
                </div>

                {stages.map((stage: any) => (
                    <div key={stage.id} style={{ minWidth: '320px', maxWidth: '320px' }}>
                        <DroppableColumn
                            id={`stage-${stage.id}`}
                            title={stage.name}
                            items={getStageItems(stage.id)}
                            onPreview={setPreviewTemplate}
                            onEdit={onEditTemplate}
                            onDelete={handleDeleteTemplate}
                        />
                    </div>
                ))}
            </div>
            <DragOverlay>
                {activeId && activeItem ? (
                    <SortableEmailCard
                        id={activeId}
                        emailTemplate={activeItem.template}
                        stageEmail={activeItem.stageEmail}
                        onPreview={() => { }}
                        onEdit={() => { }}
                        onDelete={() => { }}
                    />
                ) : null}
            </DragOverlay>

            {/* Preview Modal */}
            <Modal
                title={`Vista Previa: ${previewTemplate?.name}`}
                open={!!previewTemplate}
                onCancel={() => setPreviewTemplate(null)}
                footer={[<Button key="close" type="primary" onClick={() => setPreviewTemplate(null)}>Cerrar</Button>]}
                width={800}
                bodyStyle={{ padding: 0 }}
                centered
            >
                <div style={{ height: '70vh', backgroundColor: '#f0f2f5', padding: '20px', overflow: 'hidden' }}>
                    <iframe
                        title="Email Preview"
                        srcDoc={previewTemplate?.htmlContent}
                        style={{ width: '100%', height: '100%', border: 'none', backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                    />
                </div>
            </Modal>
        </DndContext>
    );
};
