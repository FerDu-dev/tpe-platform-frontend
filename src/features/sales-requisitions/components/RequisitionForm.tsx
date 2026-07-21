import React, { useState } from 'react';
import { Modal, Form, Select, Input, Button, Divider, message, Space, Card, Descriptions, Checkbox, DatePicker } from 'antd';
import { DeleteOutlined, PlusOutlined, WarningOutlined } from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '../../../app/store';
import {
    selectPositions, selectCompanies, selectAdminLevels,
    addPosition, removePosition, setCompanies, addAdminLevel, removeAdminLevel
} from '../../../store/masterDataSlice';
import { createRequisition, updateRequisition } from '../store/salesRequisitionsSlice';
import { VENEZUELA_STATES } from '../../../constants/venezuela';
import type { Priority, Zone, Requisition } from '../../../types';
import { zonesService } from '../../../services/zonesService';
import { companiesService } from '../../../services/companiesService';
import dayjs from 'dayjs';

const { Option } = Select;
const { TextArea } = Input;

interface RequisitionFormProps {
    open: boolean;
    onClose: () => void;
    requisition?: Requisition | null;
    loading?: boolean;
}

const RequisitionForm: React.FC<RequisitionFormProps> = ({ open, onClose, requisition, loading }) => {
    const [form] = Form.useForm();
    const [zoneForm] = Form.useForm();
    const [isDirty, setIsDirty] = useState(false);
    const [isValid, setIsValid] = useState(false);
    const dispatch = useAppDispatch();
    const selectedZoneId = Form.useWatch('zoneId', form);
    const selectedCompanyId = Form.useWatch('companyId', form);
    const isConfidential = Form.useWatch('isConfidential', form);

    const positions = useAppSelector(selectPositions);
    const adminLevels = useAppSelector(selectAdminLevels) || [];
    const companies = useAppSelector(selectCompanies);

    const [municipalities, setMunicipalities] = useState<{ id: number; name: string }[]>([]);
    const [zones, setZones] = useState<Zone[]>([]);
    const [loadingZones, setLoadingZones] = useState(false);
    const [zoneModalOpen, setZoneModalOpen] = useState(false);
    const [creatingZone, setCreatingZone] = useState(false);

    // Initial load for editing
    React.useEffect(() => {
        if (open) {
            companiesService.getAll().then(data => dispatch(setCompanies(data))).catch(console.error);

            if (requisition) {
                console.log('Populating form with requisition:', requisition);

                const currentStateId = requisition.stateId || requisition.state?.id;
                if (currentStateId) {
                    const found = VENEZUELA_STATES.find(s => s.id === currentStateId);
                    setMunicipalities(found ? found.municipalities : []);
                } else {
                    setMunicipalities([]);
                }

                // Populate zones if company exists
                const companyId = requisition.companyId;
                if (companyId) {
                    setLoadingZones(true);
                    zonesService.fetchZones(companyId)
                        .then(async (res) => {
                            const fetchedZones = [...res.data];
                            
                            // Check if the current zoneId is in the fetched results
                            let currentZoneExists = false;
                            const zoneIdToFind = requisition.zoneId || (requisition.zone && typeof requisition.zone === 'object' ? requisition.zone.id : undefined);
                            
                            if (zoneIdToFind) {
                                currentZoneExists = fetchedZones.some(z => z.id === zoneIdToFind);
                                
                                if (!currentZoneExists) {
                                    // If we already have the zone object in the requisition, use it
                                    if (requisition.zone && typeof requisition.zone === 'object') {
                                        fetchedZones.unshift(requisition.zone);
                                    } else {
                                        // Otherwise fetch it individually
                                        try {
                                            const missingZone = await zonesService.fetchZoneById(zoneIdToFind);
                                            if (missingZone) fetchedZones.unshift(missingZone);
                                        } catch (error) {
                                            console.error('Error fetching individual zone:', error);
                                        }
                                    }
                                }
                            }
                            
                            setZones(fetchedZones);
                        })
                        .catch(() => message.error('Error al cargar zonas'))
                        .finally(() => setLoadingZones(false));
                }

                // Resolve zoneId (it might be in zoneId or zone.id)
                const resolvedZoneId = requisition.zoneId || (requisition.zone && typeof requisition.zone === 'object' ? requisition.zone.id : undefined);

                // Initialize zones with the existing zone so Select can render the name immediately
                if (requisition.zone && typeof requisition.zone === 'object') {
                    setZones([requisition.zone]);
                }

                form.setFieldsValue({
                    companyId: requisition.companyId,
                    requestedBy: requisition.requestedBy,
                    priority: requisition.priority,
                    position: requisition.title,
                    levelAndStep: requisition.levelAndStep,
                    stateId: currentStateId,
                    municipalityId: requisition.municipalityId,
                    zoneId: resolvedZoneId,
                    comments: requisition.comments,
                    isConfidential: requisition.isConfidential || false,
                    createdAt: requisition.createdAt ? dayjs(requisition.createdAt) : (requisition.createdDate ? dayjs(requisition.createdDate) : dayjs()),
                });
            } else {
                form.resetFields();
                form.setFieldsValue({ createdAt: dayjs() });
                setMunicipalities([]);
                setZones([]);
            }
            
            setIsDirty(false);
            setTimeout(() => {
                form.validateFields({ validateOnly: true })
                    .then(() => setIsValid(true))
                    .catch(() => setIsValid(false));
            }, 100);
        }
    }, [open, requisition, form]);

    const handleValuesChange = () => {
        setIsDirty(true);
        setTimeout(() => {
            form.validateFields({ validateOnly: true })
                .then(() => setIsValid(true))
                .catch(() => setIsValid(false));
        }, 50);
    };

    const handleCancel = () => {
        if (isDirty) {
            Modal.confirm({
                title: '¿Estás seguro de descartar los cambios?',
                content: 'Tienes cambios sin guardar. Si cierras, perderás la información modificada.',
                okText: 'Sí, descartar',
                cancelText: 'Continuar editando',
                onOk: () => {
                    form.resetFields();
                    setIsDirty(false);
                    onClose();
                }
            });
        } else {
            form.resetFields();
            onClose();
        }
    };

    const handleSubmit = async (values: any) => {
        try {
            const requisitionData: any = {
                title: values.position,
                levelAndStep: values.levelAndStep,
                priority: values.priority as Priority,
                companyId: values.companyId,
                zoneId: values.zoneId,
                stateId: values.stateId,
                municipalityId: values.municipalityId,
                requestedBy: values.requestedBy,
                comments: values.comments,
                isConfidential: values.isConfidential,
            };

            // Send date if present
            if (values.createdAt) {
                requisitionData.createdAt = values.createdAt.toISOString();
            }

            if (requisition) {
                await dispatch(updateRequisition({ id: requisition.id, data: requisitionData })).unwrap();
                message.success('Requisición actualizada con éxito');
            } else {
                // Add defaults for new
                requisitionData.requiresVehicle = false;
                requisitionData.vacanciesCount = 1;
                await dispatch(createRequisition(requisitionData)).unwrap();
                message.success('Requisición creada con éxito');
            }

            form.resetFields();
            setIsDirty(false);
            onClose();
        } catch (error: any) {
            message.error(error || 'Error al procesar la requisición');
        }
    };


    const [newItemName, setNewItemName] = useState('');

    const handleStateChange = (stateId: number) => {
        const found = VENEZUELA_STATES.find(s => s.id === stateId);
        setMunicipalities(found ? found.municipalities : []);
        form.setFieldValue('municipalityId', undefined);
    };

    const handleCreateNew = (type: 'company' | 'position' | 'levelAndStep') => {
        if (!newItemName.trim()) return;
        if (type === 'position') dispatch(addPosition(newItemName));
        if (type === 'levelAndStep') dispatch(addAdminLevel(newItemName));
        message.success(`${newItemName} añadido correctamente`);
        setNewItemName('');
    };

    const handleDeleteLevelAndStep = (levelName: string, event: React.MouseEvent) => {
        event.stopPropagation();
        Modal.confirm({
            title: '¿Estás seguro de eliminar este nivel?',
            content: `Se eliminará "${levelName}" de la lista de opciones.`,
            okText: 'Eliminar',
            okType: 'danger',
            cancelText: 'Cancelar',
            onOk: () => {
                dispatch(removeAdminLevel(levelName));
                message.success(`Nivel "${levelName}" eliminado correctamente`);
                if (form.getFieldValue('levelAndStep') === levelName) {
                    form.setFieldValue('levelAndStep', undefined);
                }
            },
        });
    };

    const handleDeletePosition = (positionName: string, event: React.MouseEvent) => {
        event.stopPropagation();
        Modal.confirm({
            title: '¿Estás seguro de eliminar este cargo?',
            content: `Se eliminará el cargo "${positionName}" de la lista de opciones.`,
            okText: 'Eliminar',
            okType: 'danger',
            cancelText: 'Cancelar',
            onOk: () => {
                dispatch(removePosition(positionName));
                message.success(`Cargo "${positionName}" eliminado correctamente`);
                if (form.getFieldValue('position') === positionName) {
                    form.setFieldValue('position', undefined);
                }
            },
        });
    };

    const handleCompanyChange = (companyId: number) => {
        setLoadingZones(true);
        zonesService.fetchZones(companyId)
            .then((res) => setZones(res.data))
            .catch(() => message.error('Error al cargar zonas'))
            .finally(() => setLoadingZones(false));
        form.setFieldsValue({ zoneId: undefined });
    };

    const handleOpenZoneModal = () => {
        const companyId = form.getFieldValue('companyId');
        if (!companyId) {
            message.warning('Selecciona primero una empresa para crear una zona.');
            return;
        }
        zoneForm.resetFields();
        setZoneModalOpen(true);
    };

    const handleCreateZone = async (values: any) => {
        const companyId = form.getFieldValue('companyId');
        setCreatingZone(true);
        try {
            const selectedState = VENEZUELA_STATES.find(s => s.id === values.stateId);
            const newZone = await zonesService.createZone({
                name: values.name,
                companyId,
                region: values.region,
                coordinator: values.coordinator,
                coordinatorNum: values.coordinatorNum,
                geographicRoute: values.geographicRoute,
                stateId: values.stateId,
                stateName: selectedState?.name,
            });
            setZones(prev => [...prev, newZone]);
            form.setFieldsValue({ zoneId: newZone.id });
            message.success(`Zona "${newZone.name}" creada y seleccionada.`);
            setZoneModalOpen(false);
        } catch (e) {
            message.error('Error al crear la zona. Intenta nuevamente.');
        } finally {
            setCreatingZone(false);
        }
    };

    const handleZoneSearch = async (value: string) => {
        if (!selectedCompanyId) return;
        setLoadingZones(true);
        try {
            const res = await zonesService.fetchZones(selectedCompanyId, value);
            setZones(res.data);
        } catch {
            // Error handled globally or ignored for search
        } finally {
            setLoadingZones(false);
        }
    };

    const renderPositionDropdown = (menu: React.ReactElement) => (
        <>
            {menu}
            <Divider style={{ margin: '8px 0' }} />
            <Space style={{ padding: '0 8px 4px' }}>
                <Input
                    placeholder="Nuevo cargo"
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    onKeyDown={(e) => e.stopPropagation()}
                />
                <Button type="text" icon={<PlusOutlined />} onClick={() => handleCreateNew('position')}>
                    Añadir
                </Button>
            </Space>
        </>
    );

    const renderLevelDropdown = (menu: React.ReactElement) => (
        <>
            {menu}
            <Divider style={{ margin: '8px 0' }} />
            <Space style={{ padding: '0 8px 4px' }}>
                <Input
                    placeholder="Nuevo nivel..."
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    onKeyDown={(e) => e.stopPropagation()}
                />
                <Button type="text" icon={<PlusOutlined />} onClick={() => handleCreateNew('levelAndStep')}>
                    Añadir
                </Button>
            </Space>
        </>
    );

    return (
        <>
            <Modal
                title={requisition ? "Editar Requisición" : "Nueva Requisición"}
                open={open}
                onCancel={handleCancel}
                onOk={() => form.submit()}
                okText={requisition ? "Guardar Cambios" : "Crear Requisición"}
                cancelText="Cancelar"
                confirmLoading={loading}
                okButtonProps={{ disabled: requisition ? (!isDirty || !isValid) : !isValid }}
                width={700}
                style={{ top: 20 }}
                zIndex={1100}
                maskClosable={false}
                styles={{ body: { maxHeight: 'calc(100vh - 200px)', overflowY: 'auto', overflowX: 'hidden' } }}
            >
                <Form form={form} layout="vertical" onFinish={handleSubmit} onValuesChange={handleValuesChange}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <Form.Item name="companyId" label="Empresa" rules={[{ required: true, message: 'Requerido' }]}>
                            <Select onChange={handleCompanyChange}>
                                {companies.map(c => <Option key={c.id} value={c.id}>{c.name}</Option>)}
                            </Select>
                        </Form.Item>

                        <Form.Item name="requestedBy" label="Solicitado por" rules={[{ required: true, message: 'Requerido' }]}>
                            <Input placeholder="Nombre de la persona que solicita" />
                        </Form.Item>

                        <Form.Item name="priority" label="Prioridad" rules={[{ required: true, message: 'Requerido' }]}>
                            <Select>
                                <Option value="A">Prioridad A (Alta)</Option>
                                <Option value="B">Prioridad B (Media)</Option>
                                <Option value="C">Prioridad C (Baja)</Option>
                            </Select>
                        </Form.Item>

                        <Form.Item name="position" label="Cargo / Posición" rules={[{ required: true, message: 'Requerido' }]}>
                            <Select dropdownRender={renderPositionDropdown} placeholder="Seleccionar cargo" showSearch optionLabelProp="label">
                                {positions.map(p => (
                                    <Option key={p} value={p} label={p}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span>{p}</span>
                                            <Button
                                                type="text"
                                                size="small"
                                                icon={<DeleteOutlined style={{ color: '#ff4d4f' }} />}
                                                onClick={(e) => handleDeletePosition(p, e)}
                                                onMouseDown={(e) => e.stopPropagation()}
                                            />
                                        </div>
                                    </Option>
                                ))}
                            </Select>
                        </Form.Item>

                        <Form.Item name="levelAndStep" label="Nivel y Paso" rules={[{ required: true, message: 'Requerido' }]}>
                            <Select dropdownRender={renderLevelDropdown} placeholder="Seleccionar Nivel y Paso" showSearch optionLabelProp="label">
                                {adminLevels.map(p => (
                                    <Option key={p} value={p} label={p}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span>{p}</span>
                                            <Button
                                                type="text"
                                                size="small"
                                                icon={<DeleteOutlined style={{ color: '#ff4d4f' }} />}
                                                onClick={(e) => handleDeleteLevelAndStep(p, e)}
                                                onMouseDown={(e) => e.stopPropagation()}
                                            />
                                        </div>
                                    </Option>
                                ))}
                            </Select>
                        </Form.Item>

                        <Form.Item name="stateId" label="Estado" rules={[{ required: true, message: 'Requerido' }]}>
                            <Select showSearch onChange={handleStateChange} placeholder="Seleccionar estado">
                                {VENEZUELA_STATES.map(s => <Option key={s.id} value={s.id}>{s.name}</Option>)}
                            </Select>
                        </Form.Item>

                        <Form.Item name="municipalityId" label="Municipio">
                            <Select showSearch placeholder="Seleccionar municipio">
                                {municipalities.map(m => <Option key={m.id} value={m.id}>{m.name}</Option>)}
                            </Select>
                        </Form.Item>

                        <Form.Item
                            name="zoneId"
                            label="Zona"
                            rules={[{ required: true, message: 'Requerido' }]}
                            style={{ gridColumn: 'span 2' }}
                        >
                            <Select
                                loading={loadingZones}
                                disabled={!selectedCompanyId}
                                showSearch
                                onSearch={handleZoneSearch}
                                filterOption={false}
                                placeholder={!selectedCompanyId ? 'Selecciona primero una empresa' : 'Seleccionar zona'}
                                dropdownRender={(menu) => (
                                    <>
                                        {menu}
                                        <Divider style={{ margin: '8px 0' }} />
                                        <div style={{ padding: '4px 8px 8px' }}>
                                            <Button
                                                type="dashed"
                                                block
                                                icon={<PlusOutlined />}
                                                onClick={handleOpenZoneModal}
                                                disabled={!selectedCompanyId}
                                            >
                                                + Agregar Zona
                                            </Button>
                                        </div>
                                    </>
                                )}
                            >
                                {zones.map(z => <Option key={z.id} value={z.id}>{z.name}</Option>)}
                            </Select>
                        </Form.Item>

                        <Form.Item name="isConfidential" valuePropName="checked" style={{ gridColumn: 'span 2', marginBottom: 8 }}>
                            <Checkbox>
                                <span style={{ color: isConfidential ? '#ff4d4f' : 'inherit', fontWeight: isConfidential ? 600 : 400 }}>
                                    {isConfidential && <WarningOutlined style={{ marginRight: 8 }} />}
                                    ¿Esta vacante es Confidencial?
                                </span>
                            </Checkbox>
                        </Form.Item>

                        <Form.Item
                            name="createdAt"
                            label="Fecha de Solicitud"
                            style={{ gridColumn: 'span 2' }}
                            rules={[{ required: true, message: 'Requerido' }]}
                            extra="Si no se modifica, se asignará la fecha de hoy automáticamente."
                        >
                            <DatePicker showTime format="DD/MM/YYYY HH:mm" style={{ width: '100%' }} />
                        </Form.Item>

                        <Form.Item name="comments" label="Comentarios / Observaciones" style={{ gridColumn: 'span 2' }}>
                            <TextArea rows={3} placeholder="Agrega notas o comentarios adicionales..." />
                        </Form.Item>
                    </div>

                    {selectedZoneId && zones.find(z => z.id === selectedZoneId) && (
                        <Card size="small" style={{ marginTop: '16px', background: '#f0f5ff', borderRadius: '10px' }}>
                            <Descriptions title="Detalles de la Zona Seleccionada" column={2} size="small">
                                <Descriptions.Item label="Estado">
                                    {zones.find(z => z.id === selectedZoneId)?.state?.name || 'N/A'}
                                </Descriptions.Item>
                                <Descriptions.Item label="Región">
                                    {zones.find(z => z.id === selectedZoneId)?.region || 'N/A'}
                                </Descriptions.Item>
                                <Descriptions.Item label="Coordinación">
                                    {zones.find(z => z.id === selectedZoneId)?.coordinator || 'N/A'}
                                </Descriptions.Item>
                                <Descriptions.Item label="Nro. Coord">
                                    {zones.find(z => z.id === selectedZoneId)?.coordinatorNum || 'N/A'}
                                </Descriptions.Item>
                                <Descriptions.Item label="Ruta Geográfica" span={2}>
                                    {zones.find(z => z.id === selectedZoneId)?.geographicRoute || 'N/A'}
                                </Descriptions.Item>
                            </Descriptions>
                        </Card>
                    )}
                </Form>
            </Modal>

            <Modal
                title={
                    <Space>
                        <PlusOutlined style={{ color: '#1890ff' }} />
                        <span>Nueva Zona</span>
                    </Space>
                }
                open={zoneModalOpen}
                onCancel={() => setZoneModalOpen(false)}
                onOk={() => zoneForm.submit()}
                okText="Crear Zona"
                cancelText="Cancelar"
                confirmLoading={creatingZone}
                width={480}
                zIndex={1200}
            >
                <Form form={zoneForm} layout="vertical" onFinish={handleCreateZone} style={{ marginTop: '16px' }}>
                    <Form.Item name="name" label="Nombre de la zona" rules={[{ required: true, message: 'El nombre es requerido' }]}>
                        <Input placeholder="Ej: Zona Norte Caracas" />
                    </Form.Item>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        <Form.Item name="region" label="Región">
                            <Input placeholder="Ej: Región Capital" />
                        </Form.Item>

                        <Form.Item name="stateId" label="Estado (referencia)">
                            <Select showSearch placeholder="Seleccionar estado" allowClear>
                                {VENEZUELA_STATES.map(s => <Option key={s.id} value={s.id}>{s.name}</Option>)}
                            </Select>
                        </Form.Item>

                        <Form.Item name="coordinator" label="Coordinador">
                            <Input placeholder="Nombre del coordinador" />
                        </Form.Item>

                        <Form.Item name="coordinatorNum" label="Teléfono Coordinador">
                            <Input placeholder="Ej: 0412-1234567" />
                        </Form.Item>
                    </div>

                    <Form.Item name="geographicRoute" label="Ruta / Detalles Geográficos">
                        <Input.TextArea
                            rows={2}
                            placeholder="Describe la ruta o zona geográfica..."
                        />
                    </Form.Item>
                </Form>
            </Modal>
        </>
    );
};

export default RequisitionForm;
